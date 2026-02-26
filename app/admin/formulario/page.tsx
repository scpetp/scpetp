'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { Calendar, Clock, AlertCircle, CheckCircle, XCircle, Search } from 'lucide-react';
import { buscarExpediente, crearPrestamo } from '@/actions/prestamos';
import Combobox from '@/components/ui/ComboBox';

interface PrestamoForm {
  solicitante: string;
  puesto: string;
  autorizacion: string;
  expediente: string;
  motivo: string;
  fecha_salida: string;
  fecha_entrega: string;
  dias_requeridos: number;
}

interface AutorizacionOption {
  autorizacion: string;
  expediente: string | null;
}

export default function NuevoPrestamoPage() {
  const [loading, setLoading] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [autorizaciones, setAutorizaciones] = useState<AutorizacionOption[]>([]);
  const [cargandoAutorizaciones, setCargandoAutorizaciones] = useState(false);
  const [expedienteInfo, setExpedienteInfo] = useState<{
    id?: number;
    autorizacion: string;
    expediente?: string;
    tienePrestamoActivo?: boolean;
    prestamoActivo?: any;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const router = useRouter();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    getValues,
    formState: { errors }
  } = useForm<PrestamoForm>({
    defaultValues: {
      fecha_salida: new Date().toISOString().slice(0, 16),
      fecha_entrega: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    }
  });

  // Watch campos para cálculos
  const fechaSalida = watch('fecha_salida');
  const fechaEntrega = watch('fecha_entrega');
  const autorizacion = watch('autorizacion');

  // Cargar autorizaciones al montar el componente
  useEffect(() => {
    const cargarAutorizaciones = async () => {
      setCargandoAutorizaciones(true);
      try {
        const response = await fetch('/api/expedientes/autorizaciones');
        const data = await response.json();
        if (data.success) {
          setAutorizaciones(data.data);
        }
      } catch (error) {
        console.error('Error al cargar autorizaciones:', error);
      } finally {
        setCargandoAutorizaciones(false);
      }
    };
    
    cargarAutorizaciones();
  }, []);

  // Calcular días requeridos automáticamente
  useEffect(() => {
    if (fechaSalida && fechaEntrega) {
      const salida = new Date(fechaSalida);
      const entrega = new Date(fechaEntrega);
      
      if (entrega > salida) {
        const diffTime = entrega.getTime() - salida.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        setValue('dias_requeridos', diffDays);
      }
    }
  }, [fechaSalida, fechaEntrega, setValue]);

  // Función para verificar expediente después de seleccionar
  const verificarExpediente = async (auth: string) => {
    if (!auth || auth.length < 3) return;

    setBuscando(true);
    setErrorMessage(null);
    
    try {
      const result = await buscarExpediente(auth);
      
      if (result.success) {
        if (result.data) {
          setExpedienteInfo({
            autorizacion: result.data.autorizacion,
            expediente: result.data.expediente,
            tienePrestamoActivo: result.data.tienePrestamoActivo,
            prestamoActivo: result.data.prestamoActivo
          });
          
          // Si tiene expediente, auto-completar el campo
          if (result.data.expediente) {
            setValue('expediente', result.data.expediente);
          }

          // Si tiene préstamo activo, mostrar advertencia
          if (result.data.tienePrestamoActivo) {
            setErrorMessage(`⚠️ Este expediente ya tiene un préstamo activo (Folio: ${result.data.prestamoActivo.folio})`);
          }
        } else {
          setExpedienteInfo({
            autorizacion: auth,
            expediente: '',
            tienePrestamoActivo: false
          });
          setValue('expediente', '');
        }
      }
    } catch (error) {
      console.error('Error al buscar:', error);
    } finally {
      setBuscando(false);
    }
  };

  // Manejador para selección en combobox
  const handleSelectAutorizacion = async (option: AutorizacionOption) => {
    setValue('autorizacion', option.autorizacion);
    setValue('expediente', option.expediente || '');
    
    // Verificar si tiene préstamo activo
    await verificarExpediente(option.autorizacion);
  };

  const onSubmit = async (data: PrestamoForm) => {
    setLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      // Validar que no tenga préstamo activo
      if (expedienteInfo?.tienePrestamoActivo) {
        setErrorMessage('No se puede crear el préstamo porque el expediente ya está prestado');
        setLoading(false);
        return;
      }

      const result = await crearPrestamo(data);
      
      if (result.success) {
        const message = result.data && 'message' in result.data 
          ? result.data.message 
          : 'Préstamo registrado correctamente';
        setSuccessMessage(message);
      } else {
        // Type guard para asegurar que error existe
        if ('error' in result) {
          setErrorMessage(result.error || 'Error al crear el préstamo');
        } else {
          setErrorMessage('Error al crear el préstamo');
        }
      }
    } catch (error) {
      setErrorMessage('Error inesperado al crear el préstamo');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#691831]">Nuevo Préstamo</h1>
        <p className="text-gray-600 mt-2">Registra un nuevo préstamo de expediente</p>
      </div>

      {/* Mensajes de éxito/error */}
      {successMessage && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <span className="text-green-700">{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
          <XCircle className="w-5 h-5 text-red-600" />
          <span className="text-red-700">{errorMessage}</span>
        </div>
      )}

      {/* Formulario */}
      <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-lg shadow-lg p-8">
        
        {/* Solicitante y Puesto */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Solicitante <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              {...register('solicitante', { required: 'El solicitante es requerido' })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#A02142] focus:border-[#A02142] text-black"
              placeholder="Nombre completo"
            />
            {errors.solicitante && (
              <p className="mt-1 text-sm text-red-600">{errors.solicitante.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Puesto
            </label>
            <input
              type="text"
              {...register('puesto')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#A02142] focus:border-[#A02142] text-black"
              placeholder="Puesto del solicitante"
            />
          </div>
        </div>

        {/* Autorización y Expediente */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Número de Autorización <span className="text-red-500">*</span>
            </label>
            <Combobox
              value={autorizacion || ''}
              onChange={(value) => setValue('autorizacion', value)}
              onSelect={handleSelectAutorizacion}
              onBlur={() => verificarExpediente(getValues('autorizacion'))}
              options={autorizaciones}
              placeholder="Busque o ingrese autorización"
              error={errors.autorizacion?.message}
              loading={cargandoAutorizaciones || buscando}
              required
            />
            
            {/* Info del expediente */}
            {expedienteInfo && (
              <div className={`mt-2 text-sm p-2 rounded-lg ${
                expedienteInfo.tienePrestamoActivo 
                  ? 'bg-red-50 text-red-700' 
                  : expedienteInfo.expediente 
                    ? 'bg-green-50 text-green-700'
                    : 'bg-yellow-50 text-yellow-700'
              }`}>
                {expedienteInfo.tienePrestamoActivo ? (
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    <span>Préstamo activo detectado (Folio: {expedienteInfo.prestamoActivo?.folio})</span>
                  </div>
                ) : expedienteInfo.expediente ? (
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    <span>Expediente: {expedienteInfo.expediente}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Search className="w-4 h-4" />
                    <span>Nueva autorización - se creará el expediente</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Número de Expediente
            </label>
            <input
              type="text"
              {...register('expediente')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#A02142] focus:border-[#A02142] text-black bg-gray-50"
              placeholder="Se autocompletará al seleccionar"
              readOnly={!!expedienteInfo?.expediente}
            />
            <p className="mt-1 text-xs text-gray-500">
              Se autocompleta al seleccionar una autorización
            </p>
          </div>
        </div>

        {/* Motivo */}
        <div className="mb-8">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Motivo de Solicitud <span className="text-red-500">*</span>
          </label>
          <textarea
            {...register('motivo', { required: 'El motivo es requerido' })}
            rows={4}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#A02142] focus:border-[#A02142] text-black"
            placeholder="Describa el motivo del préstamo..."
          />
          {errors.motivo && (
            <p className="mt-1 text-sm text-red-600">{errors.motivo.message}</p>
          )}
        </div>

        {/* Fechas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                <span>Fecha y Hora de Salida <span className="text-red-500">*</span></span>
              </div>
            </label>
            <input
              type="datetime-local"
              {...register('fecha_salida', { required: 'La fecha de salida es requerida' })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#A02142] focus:border-[#A02142] text-black"
            />
            {errors.fecha_salida && (
              <p className="mt-1 text-sm text-red-600">{errors.fecha_salida.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                <span>Fecha y Hora de Entrega <span className="text-red-500">*</span></span>
              </div>
            </label>
            <input
              type="datetime-local"
              {...register('fecha_entrega', { 
                required: 'La fecha de entrega es requerida',
                validate: value => 
                  new Date(value) > new Date(getValues('fecha_salida')) || 
                  'La fecha de entrega debe ser posterior a la salida'
              })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#A02142] focus:border-[#A02142] text-black"
            />
            {errors.fecha_entrega && (
              <p className="mt-1 text-sm text-red-600">{errors.fecha_entrega.message}</p>
            )}
          </div>
        </div>

        {/* Días Requeridos (solo lectura) */}
        <div className="mb-8">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              <span>Días Requeridos</span>
            </div>
          </label>
          <input
            type="number"
            {...register('dias_requeridos')}
            readOnly
            className="w-30 px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-black font-bold"
          />
          <p className="mt-1 text-xs text-gray-500">
            Calculado automáticamente según las fechas seleccionadas
          </p>
        </div>

        {/* Botones */}
        <div className="flex items-center justify-end gap-4 pt-6 border-t">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading || expedienteInfo?.tienePrestamoActivo}
            className="px-6 py-2 bg-[#691831] text-white rounded-lg hover:bg-[#A02142] transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Guardando...</span>
              </>
            ) : (
              <span>Registrar Préstamo</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}