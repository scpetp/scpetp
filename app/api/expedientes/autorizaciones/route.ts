import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

export async function GET() {
  try {
    // Verificar autenticación
    const cookieStore = await cookies();
    const token = cookieStore.get('auth-token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    try {
      jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    } catch {
      return NextResponse.json({ error: 'Token inválido' }, { status: 401 });
    }

    // Obtener todas las autorizaciones
    const result = await pool.query(
      'SELECT autorizacion, expediente FROM expedientes ORDER BY autorizacion'
    );

    return NextResponse.json({
      success: true,
      data: result.rows
    });

  } catch (error) {
    console.error('Error al obtener autorizaciones:', error);
    return NextResponse.json(
      { success: false, error: 'Error al cargar autorizaciones' },
      { status: 500 }
    );
  }
}