'use server';

import pool from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

interface PrestamoData {
  solicitante: string;
  puesto: string;
  autorizacion: string;
  expediente?: string;
  motivo: string;
  fecha_salida: string;
  fecha_entrega: string;
  dias_requeridos: number;
}

// Verificar si el usuario está autenticado
async function verifyAuth() {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth-token')?.value;

  if (!token) {
    throw new Error('No autorizado');
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as {
      userId: number;
      username: string;
    };
    return decoded;
  } catch {
    throw new Error('Token inválido');
  }
}

// Buscar expediente por autorización
export async function buscarExpediente(autorizacion: string) {
  try {
    await verifyAuth();

    const result = await pool.query(
      'SELECT id, autorizacion, expediente FROM expedientes WHERE autorizacion = $1',
      [autorizacion]
    );

    if (result.rows.length === 0) {
      return { success: true, data: null };
    }

    // Verificar si tiene préstamo activo
    const prestamoActivo = await pool.query(
      `SELECT p.id, p.folio, p.fecha_salida 
       FROM prestamos p
       JOIN prestamos_expedientes pe ON p.id = pe.prestamo_id
       WHERE pe.expediente_id = $1 AND p.devuelto = FALSE`,
      [result.rows[0].id]
    );

    return {
      success: true,
      data: {
        ...result.rows[0],
        tienePrestamoActivo: prestamoActivo.rows.length > 0,
        prestamoActivo: prestamoActivo.rows[0] || null
      }
    };
  } catch (error) {
    console.error('Error al buscar expediente:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al buscar expediente'
    };
  }
}

// Crear o actualizar expediente
export async function crearOActualizarExpediente(autorizacion: string, expediente?: string) {
  try {
    await verifyAuth();

    // Buscar si existe
    const existe = await pool.query(
      'SELECT id, expediente FROM expedientes WHERE autorizacion = $1',
      [autorizacion]
    );

    if (existe.rows.length > 0) {
      // Si ya existe y se proporcionó expediente, actualizarlo
      if (expediente && existe.rows[0].expediente !== expediente) {
        const result = await pool.query(
          'UPDATE expedientes SET expediente = $1, updated_at = CURRENT_TIMESTAMP WHERE autorizacion = $2 RETURNING id',
          [expediente, autorizacion]
        );
        return { success: true, data: { id: result.rows[0].id, isNew: false } };
      }
      return { success: true, data: { id: existe.rows[0].id, isNew: false } };
    } else {
      // Crear nuevo expediente
      const result = await pool.query(
        'INSERT INTO expedientes (autorizacion, expediente) VALUES ($1, $2) RETURNING id',
        [autorizacion, expediente || null]
      );
      return { success: true, data: { id: result.rows[0].id, isNew: true } };
    }
  } catch (error) {
    console.error('Error al crear/actualizar expediente:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al guardar expediente'
    };
  }
}

// Crear nuevo préstamo
export async function crearPrestamo(data: PrestamoData) {
  const client = await pool.connect();
  
  try {
    await verifyAuth();
    await client.query('BEGIN');

    // 1. Verificar que la autorización no tenga préstamo activo
    const expedienteResult = await client.query(
      'SELECT id FROM expedientes WHERE autorizacion = $1',
      [data.autorizacion]
    );

    if (expedienteResult.rows.length > 0) {
      const expedienteId = expedienteResult.rows[0].id;
      
      const prestamoActivo = await client.query(
        `SELECT id, folio FROM prestamos 
         WHERE id IN (
           SELECT prestamo_id FROM prestamos_expedientes WHERE expediente_id = $1
         ) AND devuelto = FALSE`,
        [expedienteId]
      );

      if (prestamoActivo.rows.length > 0) {
        await client.query('ROLLBACK');
        return {
          success: false,
          error: `Este expediente ya tiene un préstamo activo (Folio: ${prestamoActivo.rows[0].folio})`
        };
      }
    }

    // 2. Crear o actualizar expediente
    const expediente = await crearOActualizarExpediente(data.autorizacion, data.expediente);
    if (!expediente.success) {
      await client.query('ROLLBACK');
      return expediente;
    }

    // 3. Calcular días requeridos (por si acaso)
    const fechaSalida = new Date(data.fecha_salida);
    const fechaEntrega = new Date(data.fecha_entrega);
    const diffTime = Math.abs(fechaEntrega.getTime() - fechaSalida.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    // 4. Crear el préstamo
    const prestamoResult = await client.query(
      `INSERT INTO prestamos (
        solicitante, puesto, motivo, fecha_salida, fecha_entrega, 
        dias_requeridos, dias_prestados, prestado, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING id, folio`,
      [
        data.solicitante,
        data.puesto || null,
        data.motivo,
        data.fecha_salida,
        data.fecha_entrega,
        data.dias_requeridos || diffDays,
        0, // dias_prestados inicial
        true // prestado = true al crear
      ]
    );

    const prestamoId = prestamoResult.rows[0].id;
    const folio = prestamoResult.rows[0].folio;

    // 5. Relacionar préstamo con expediente
    await client.query(
      'INSERT INTO prestamos_expedientes (expediente_id, prestamo_id) VALUES ($1, $2)',
      [expediente.data!.id, prestamoId]
    );

    await client.query('COMMIT');

    revalidatePath('/admin/prestamos');
    revalidatePath('/admin');

    return {
      success: true,
      data: {
        id: prestamoId,
        folio: folio,
        message: `Préstamo creado exitosamente con folio: ${folio}`
      }
    };

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al crear préstamo:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al crear el préstamo'
    };
  } finally {
    client.release();
  }
}

// Obtener todos los préstamos (para la lista)
export async function obtenerPrestamos() {
  try {
    await verifyAuth();

    const result = await pool.query(`
      SELECT 
        p.*,
        STRING_AGG(e.autorizacion || COALESCE(' (' || e.expediente || ')', ''), ', ') as expedientes
      FROM prestamos p
      LEFT JOIN prestamos_expedientes pe ON p.id = pe.prestamo_id
      LEFT JOIN expedientes e ON pe.expediente_id = e.id
      GROUP BY p.id
      ORDER BY p.fecha DESC, p.folio DESC
    `);

    return {
      success: true,
      data: result.rows
    };
  } catch (error) {
    console.error('Error al obtener préstamos:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al obtener préstamos'
    };
  }
}

// Marcar como devuelto
export async function marcarDevuelto2(prestamoId: number) {
  try {
    await verifyAuth();

    await pool.query(
      `UPDATE prestamos 
       SET devuelto = TRUE, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $1`,
      [prestamoId]
    );

    revalidatePath('/admin/prestamos');
    revalidatePath('/admin');

    return { success: true };
  } catch (error) {
    console.error('Error al marcar como devuelto:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al actualizar'
    };
  }
}

// Obtener préstamos con filtros
export async function obtenerPrestamosFiltrados(
  search?: string,
  estado?: string,
  page: number = 1,
  limit: number = 10
) {
  try {
    await verifyAuth();

    let query = `
      SELECT 
        p.*,
        STRING_AGG(e.autorizacion || COALESCE(' (' || e.expediente || ')', ''), ', ') as expedientes,
        STRING_AGG(e.autorizacion, ', ') as autorizaciones,
        COUNT(*) OVER() as total_count
      FROM prestamos p
      LEFT JOIN prestamos_expedientes pe ON p.id = pe.prestamo_id
      LEFT JOIN expedientes e ON pe.expediente_id = e.id
      WHERE 1=1
    `;

    const values: any[] = [];
    let paramIndex = 1;

    // Filtro por búsqueda (autorización)
    if (search) {
      query += ` AND e.autorizacion ILIKE $${paramIndex}`;
      values.push(`%${search}%`);
      paramIndex++;
    }

    // Filtro por estado
    if (estado && estado !== 'todos') {
      switch (estado) {
        case 'activos':
          query += ` AND p.devuelto = FALSE`;
          break;
        case 'prestado':
          query += ` AND p.prestado = TRUE AND p.devuelto = FALSE`;
          break;
        case 'devuelto':
          query += ` AND p.devuelto = TRUE`;
          break;
        case 'ampliacion':
          query += ` AND p.ampliacion = TRUE AND p.devuelto = FALSE`;
          break;
      }
    } else {
      // Por defecto, solo activos (no devueltos)
      query += ` AND p.devuelto = FALSE`;
    }

    // Paginación
    const offset = (page - 1) * limit;
    query += ` 
      GROUP BY p.id
      ORDER BY 
        CASE WHEN p.devuelto = TRUE THEN 1 ELSE 0 END,
        p.fecha_entrega ASC,
        p.folio DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    values.push(limit, offset);

    const result = await pool.query(query, values);

    const totalCount = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;

    // Calcular días restantes y estado de color con ajuste de zona horaria
    const prestamosConEstado = result.rows.map(prestamo => {
      const ahora = new Date();
      
      // Ajustar fecha_entrega: restar 6 horas (UTC -> México)
      const fechaEntregaUTC = new Date(prestamo.fecha_entrega);
      const fechaEntregaMexico = new Date(fechaEntregaUTC.getTime() - (6 * 60 * 60 * 1000));
      
      // Calcular diferencia en días
      const diffTime = fechaEntregaMexico.getTime() - ahora.getTime();
      // Usar Math.ceil para redondear hacia arriba (si quedan horas, cuenta como 1 día)
      // Pero sin el +1 extra
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      // díasRestantes es directamente la diferencia calculada (sin +1)
      const diasRestantes = diffDays;

      let colorEstado = 'gray';
      let estadoTexto = 'Devuelto';
      
      if (!prestamo.devuelto) {
        if (prestamo.ampliacion) {
          colorEstado = 'yellow';
          estadoTexto = 'Ampliado';
        } else if (diasRestantes < 0) {
          colorEstado = 'red';
          estadoTexto = 'Vencido';
        } else if (diasRestantes <= 2) {
          colorEstado = 'orange';
          estadoTexto = 'Por vencer';
        } else {
          colorEstado = 'green';
          estadoTexto = 'Activo';
        }
      }

      return {
        ...prestamo,
        fecha_salida_original: prestamo.fecha_salida,
        fecha_entrega_original: prestamo.fecha_entrega,
        fecha_salida: new Date(new Date(prestamo.fecha_salida).getTime() - (6 * 60 * 60 * 1000)).toISOString(),
        fecha_entrega: fechaEntregaMexico.toISOString(),
        diasRestantes,
        colorEstado,
        estadoTexto
      };
    });

    return {
      success: true,
      data: prestamosConEstado,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    };

  } catch (error) {
    console.error('Error al obtener préstamos:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al obtener préstamos'
    };
  }
}

// También actualizar obtenerPrestamoDetalle
export async function obtenerPrestamoDetalle(prestamoId: number) {
  try {
    await verifyAuth();

    const result = await pool.query(`
      SELECT 
        p.*,
        json_agg(
          json_build_object(
            'id', e.id,
            'autorizacion', e.autorizacion,
            'expediente', e.expediente
          )
        ) as expedientes
      FROM prestamos p
      LEFT JOIN prestamos_expedientes pe ON p.id = pe.prestamo_id
      LEFT JOIN expedientes e ON pe.expediente_id = e.id
      WHERE p.id = $1
      GROUP BY p.id
    `, [prestamoId]);

    if (result.rows.length === 0) {
      return { success: false, error: 'Préstamo no encontrado' };
    }

    const prestamo = result.rows[0];
    
    // Ajustar fechas a zona horaria de México
    const fechaSalidaUTC = new Date(prestamo.fecha_salida);
    const fechaEntregaUTC = new Date(prestamo.fecha_entrega);
    
    const fechaSalidaMexico = new Date(fechaSalidaUTC.getTime() - (6 * 60 * 60 * 1000));
    const fechaEntregaMexico = new Date(fechaEntregaUTC.getTime() - (6 * 60 * 60 * 1000));

    return {
      success: true,
      data: {
        ...prestamo,
        fecha_salida: fechaSalidaMexico.toISOString(),
        fecha_entrega: fechaEntregaMexico.toISOString()
      }
    };

  } catch (error) {
    console.error('Error al obtener detalle:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al obtener detalle'
    };
  }
}

// Ampliar días de préstamo
export async function ampliarPrestamo(prestamoId: number, nuevosDias: number, nuevaFechaEntrega: string) {
  const client = await pool.connect();
  
  try {
    await verifyAuth();
    await client.query('BEGIN');

    // Obtener préstamo actual
    const prestamo = await client.query(
      'SELECT dias_requeridos, dias_prestados FROM prestamos WHERE id = $1',
      [prestamoId]
    );

    if (prestamo.rows.length === 0) {
      await client.query('ROLLBACK');
      return { success: false, error: 'Préstamo no encontrado' };
    }

    // Actualizar préstamo
    await client.query(
      `UPDATE prestamos 
       SET 
        fecha_entrega = $1,
        dias_requeridos = dias_requeridos + $2,
        dias_prestados = dias_prestados + $2,
        ampliacion = TRUE,
        ampliacion_dias = $2,
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $3`,
      [nuevaFechaEntrega, nuevosDias, prestamoId]
    );

    await client.query('COMMIT');
    revalidatePath('/admin/prestamos');

    return { success: true };

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error al ampliar préstamo:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al ampliar préstamo'
    };
  } finally {
    client.release();
  }
}

// Marcar como devuelto
export async function marcarDevuelto(prestamoId: number) {
  try {
    await verifyAuth();

    await pool.query(
      `UPDATE prestamos 
       SET 
        devuelto = TRUE,
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [prestamoId]
    );

    revalidatePath('/admin/prestamos');
    revalidatePath('/admin');

    return { success: true };

  } catch (error) {
    console.error('Error al marcar como devuelto:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al actualizar'
    };
  }
}