'use client';

import { useState } from 'react';
import { X, Calendar, User, FileText, Clock, AlertCircle, CheckCircle } from 'lucide-react';

interface DetallePrestamoModalProps {
  prestamo: any;
  onClose: () => void;
  onAmpliar: (dias: number, nuevaFecha: string) => void;
  onMarcarDevuelto: () => void;
}

export default function DetallePrestamoModal({
  prestamo,
  onClose,
  onAmpliar,
  onMarcarDevuelto
}: DetallePrestamoModalProps) {
  const [ampliando, setAmpliando] = useState(false);
  const [diasAmpliacion, setDiasAmpliacion] = useState(1);
  const [nuevaFecha, setNuevaFecha] = useState('');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  // Calcular fecha sugerida de ampliación
  const sugerirFechaAmpliacion = (dias: number) => {
    const fecha = new Date(prestamo.fecha_entrega);
    fecha.setDate(fecha.getDate() + dias);
    return fecha.toISOString().slice(0, 16);
  };

  const handleDiasChange = (dias: number) => {
    setDiasAmpliacion(dias);
    setNuevaFecha(sugerirFechaAmpliacion(dias));
  };

    const formatDate = (date: string) => {
    return new Date(date).toLocaleString('es-MX', {
        dateStyle: 'long',
        timeStyle: 'short'
    });
    };

  const getColorClass = (color: string) => {
    switch (color) {
      case 'green': return 'bg-green-100 text-green-800 border-green-200';
      case 'orange': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'red': return 'bg-red-100 text-red-800 border-red-200';
      case 'yellow': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const handleAmpliarSubmit = () => {
    onAmpliar(diasAmpliacion, nuevaFecha);
    setAmpliando(false);
  };

  const handleMarcarDevueltoClick = () => {
    setShowConfirmDialog(true);
  };

  const confirmarDevuelto = () => {
    onMarcarDevuelto();
    setShowConfirmDialog(false);
  };

  return (
    <>
      {/* Modal principal */}
      <div className="fixed inset-0 z-[100] overflow-y-auto">
        {/* Overlay con opacidad suave - gris claro en lugar de negro */}
        <div 
          className="fixed inset-0 backdrop-blur-sm transition-opacity" 
          onClick={onClose} 
        />

        {/* Contenedor centrado */}
        <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
          {/* Espaciador para centrado vertical */}
          <span className="hidden sm:inline-block sm:align-middle sm:h-screen">&#8203;</span>

          {/* Modal */}
          <div className="inline-block w-full max-w-2xl my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-2xl sm:align-middle z-[101] relative">
            
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-white">
              <h3 className="text-lg font-semibold text-gray-900">
                Detalle del Préstamo - Folio {prestamo.folio}
              </h3>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            <div className="px-6 py-4 max-h-[calc(100vh-200px)] overflow-y-auto bg-white">
              {/* Estado */}
              <div className="mb-6">
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getColorClass(prestamo.colorEstado)}`}>
                  {prestamo.estadoTexto}
                </span>
              </div>

              {/* Información principal */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                  <p className="text-xs text-gray-500 mb-1">Solicitante</p>
                  <p className="font-medium text-gray-900">{prestamo.solicitante}</p>
                  {prestamo.puesto && (
                    <p className="text-sm text-gray-600 mt-1">{prestamo.puesto}</p>
                  )}
                </div>

                <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                  <p className="text-xs text-gray-500 mb-1">Motivo</p>
                  <p className="text-sm text-gray-900">{prestamo.motivo}</p>
                </div>
              </div>

              {/* Expedientes */}
              <div className="mb-6">
                <p className="text-sm font-medium text-gray-700 mb-3">Expedientes:</p>
                <div className="space-y-2">
                  {prestamo.expedientes?.map((exp: any, index: number) => (
                    <div key={index} className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                      <p className="text-sm">
                        <span className="font-medium text-gray-700">Autorización:</span>{' '}
                        <span className="text-gray-900">{exp.autorizacion}</span>
                      </p>
                      {exp.expediente && (
                        <p className="text-sm mt-1">
                          <span className="font-medium text-gray-700">Expediente:</span>{' '}
                          <span className="text-gray-900">{exp.expediente}</span>
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Fechas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-500">Fecha de Salida</p>
                  <p className="font-medium text-gray-900">{formatDate(prestamo.fecha_salida)}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-500">Fecha de Entrega</p>
                  <p className="font-medium text-gray-900">{formatDate(prestamo.fecha_entrega)}</p>
                </div>
              </div>

              {/* Días */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-500">Días Requeridos</p>
                  <p className="font-medium text-gray-900">{prestamo.dias_requeridos}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-500">Días Restantes</p>
                  <p className={`font-medium ${
                    prestamo.diasRestantes < 0 ? 'text-red-600' : 
                    prestamo.diasRestantes <= 2 ? 'text-orange-600' : 'text-green-600'
                  }`}>
                    {prestamo.diasRestantes}
                  </p>
                </div>
              </div>

              {/* Ampliación */}
              {prestamo.ampliacion && (
                <div className="mb-6 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                  <p className="text-sm text-yellow-800">
                    <span className="font-medium">Ampliación:</span> {prestamo.ampliacion_dias} días
                  </p>
                </div>
              )}

              {/* Formulario de ampliación */}
              {ampliando && (
                <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <h4 className="font-medium text-gray-900 mb-3">Ampliar préstamo</h4>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Días adicionales
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={diasAmpliacion}
                        onChange={(e) => handleDiasChange(parseInt(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#A02142] focus:border-[#A02142] text-black"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Nueva fecha de entrega
                      </label>
                      <input
                        type="datetime-local"
                        value={nuevaFecha || sugerirFechaAmpliacion(diasAmpliacion)}
                        onChange={(e) => setNuevaFecha(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#A02142] focus:border-[#A02142] text-black"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-3 px-6 py-4 bg-gray-50 border-t border-gray-200">
              {!prestamo.devuelto && (
                <>
                  {!ampliando ? (
                    <button
                      onClick={() => setAmpliando(true)}
                      className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition font-medium"
                    >
                      Ampliar días
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={() => setAmpliando(false)}
                        className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 transition text-gray-700 font-medium"
                      >
                        Cancelar
                      </button>
                      <button
                        onClick={handleAmpliarSubmit}
                        className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition font-medium"
                      >
                        Confirmar ampliación
                      </button>
                    </>
                  )}
                  
                  <button
                    onClick={handleMarcarDevueltoClick}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium"
                  >
                    Marcar devuelto
                  </button>
                </>
              )}
              
              <button
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 transition text-gray-700 font-medium"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de confirmación para marcar devuelto */}
      {showConfirmDialog && (
        <div className="fixed inset-0 z-[200] overflow-y-auto">
          {/* Overlay */}
          <div 
            className="fixed inset-0 backdrop-blur-sm transition-opacity" 
            onClick={() => setShowConfirmDialog(false)} 
          />

          {/* Modal de confirmación */}
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="bg-white rounded-xl shadow-2xl p-6 max-w-md w-full z-[201] relative">
              <div className="text-center">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  ¿Marcar como devuelto?
                </h3>
                <p className="text-sm text-gray-500 mb-6">
                  Esta acción confirmará que el expediente ha sido devuelto. 
                  El préstamo dejará de estar activo.
                </p>
                <div className="flex gap-3 justify-center">
                  <button
                    onClick={() => setShowConfirmDialog(false)}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-gray-700 font-medium"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={confirmarDevuelto}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium"
                  >
                    Sí, marcar devuelto
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}