'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Search, 
  Plus, 
  Eye, 
  Clock, 
  Calendar,
  ChevronLeft,
  ChevronRight,
  Filter,
  RefreshCw
} from 'lucide-react';
import { 
  obtenerPrestamosFiltrados, 
  obtenerPrestamoDetalle,
  ampliarPrestamo,
  marcarDevuelto 
} from '@/actions/prestamos';
import DetallePrestamoModal from '@/components/prestamos/DetallePrestamoModal';

interface Prestamo {
  id: number;
  folio: number;
  solicitante: string;
  puesto: string | null;
  motivo: string;
  fecha_salida: string;
  fecha_entrega: string;
  dias_requeridos: number;
  dias_prestados: number;
  prestado: boolean;
  devuelto: boolean;
  ampliacion: boolean;
  ampliacion_dias: number | null;
  expedientes: string;
  autorizaciones: string;
  diasRestantes: number;
  colorEstado: string;
  estadoTexto: string;
}

export default function PrestamosPage() {
  const [prestamos, setPrestamos] = useState<Prestamo[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('activos');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedPrestamo, setSelectedPrestamo] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  
  const router = useRouter();
  const itemsPerPage = 7;

  // Cargar préstamos
  const cargarPrestamos = async () => {
    setLoading(true);
    try {
      const result = await obtenerPrestamosFiltrados(
        searchTerm,
        estadoFiltro,
        currentPage,
        itemsPerPage
      );
      
      if (result.success) {
        setPrestamos(result.data || []);
        setTotalPages(result.pagination?.totalPages || 1);
        setTotalItems(result.pagination?.total || 0);
      }
    } catch (error) {
      console.error('Error al cargar préstamos:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      cargarPrestamos();
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm, estadoFiltro, currentPage]);

  // Ver detalles
  const verDetalle = async (prestamoId: number) => {
    setModalLoading(true);
    try {
      const result = await obtenerPrestamoDetalle(prestamoId);
      if (result.success) {
        // Combinar con datos de la tabla
        const prestamoBase = prestamos.find(p => p.id === prestamoId);
        setSelectedPrestamo({
          ...result.data,
          colorEstado: prestamoBase?.colorEstado,
          estadoTexto: prestamoBase?.estadoTexto,
          diasRestantes: prestamoBase?.diasRestantes
        });
        setShowModal(true);
      }
    } catch (error) {
      console.error('Error al cargar detalle:', error);
    } finally {
      setModalLoading(false);
    }
  };

  // Ampliar préstamo
  const handleAmpliar = async (dias: number, nuevaFecha: string) => {
    if (!selectedPrestamo) return;
    
    setModalLoading(true);
    try {
      const result = await ampliarPrestamo(selectedPrestamo.id, dias, nuevaFecha);
      if (result.success) {
        await cargarPrestamos();
        setShowModal(false);
      }
    } catch (error) {
      console.error('Error al ampliar:', error);
    } finally {
      setModalLoading(false);
    }
  };

  // Marcar como devuelto
  const handleMarcarDevuelto = async (prestamoId: number) => {
    setModalLoading(true);
    try {
      const result = await marcarDevuelto(prestamoId);
      if (result.success) {
        await cargarPrestamos();
        setShowModal(false);
      }
    } catch (error) {
      console.error('Error al marcar devuelto:', error);
    } finally {
      setModalLoading(false);
    }
  };

  // Obtener clase de color para el badge
  const getBadgeClass = (color: string) => {
    switch (color) {
      case 'green': return 'bg-green-100 text-green-800 border-green-200';
      case 'orange': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'red': return 'bg-red-100 text-red-800 border-red-200';
      case 'yellow': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Obtener clase de color para días restantes
  const getDiasRestantesClass = (dias: number) => {
    if (dias < 0) return 'text-red-600 font-bold';
    if (dias <= 2) return 'text-orange-600 font-bold';
    return 'text-green-600';
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-[#691831]">Préstamos</h1>
          <p className="text-gray-600 mt-2">
            {totalItems} préstamos encontrados
          </p>
        </div>
        <button
          onClick={() => router.push('/admin/formulario')}
          className="flex items-center gap-2 px-4 py-2 bg-[#691831] text-white rounded-lg hover:bg-[#A02142] transition"
        >
          <Plus size={20} />
          <span>Nuevo Préstamo</span>
        </button>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Búsqueda */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-2.5 text-gray-500" size={20} />
            <input
              type="text"
              placeholder="Buscar por número de autorización..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#A02142] focus:border-[#A02142] text-gray-900 placeholder-gray-500 bg-white"
            />
          </div>

          {/* Filtro por estado */}
          <div className="w-full md:w-64">
            <select
              value={estadoFiltro}
              onChange={(e) => {
                setEstadoFiltro(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#A02142] focus:border-[#A02142] text-gray-900 bg-white"
            >
              <option value="activos" className="text-gray-900">Préstamos Activos</option>
              <option value="ampliacion" className="text-gray-900">Ampliados</option>
              <option value="devuelto" className="text-gray-900">Devueltos</option>
            </select>
          </div>

          {/* Botón recargar */}
          <button
            onClick={cargarPrestamos}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition flex items-center gap-2 text-gray-700 font-medium bg-white"
          >
            <RefreshCw size={20} className={loading ? 'animate-spin text-gray-700' : 'text-gray-700'} />
            <span>Recargar</span>
          </button>
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Folio</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Solicitante</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Autorizacion</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha Salida</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha Entrega</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Días Rest.</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#691831]"></div>
                    </div>
                  </td>
                </tr>
              ) : prestamos.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-gray-500">
                    No se encontraron préstamos
                  </td>
                </tr>
              ) : (
                prestamos.map((prestamo) => (
                  <tr key={prestamo.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">
                      {prestamo.folio}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getBadgeClass(prestamo.colorEstado)}`}>
                        {prestamo.estadoTexto}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{prestamo.solicitante}</div>
                        {prestamo.puesto && (
                          <div className="text-xs text-gray-500">{prestamo.puesto}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 max-w-xs truncate">
                        {prestamo.autorizaciones}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(prestamo.fecha_salida).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(prestamo.fecha_entrega).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={getDiasRestantesClass(prestamo.diasRestantes)}>
                        {prestamo.diasRestantes} días
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <button
                        onClick={() => verDetalle(prestamo.id)}
                        className="text-[#691831] hover:text-[#A02142] flex items-center gap-1"
                        disabled={modalLoading}
                      >
                        <Eye size={16} />
                        <span>Ver detalles</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        {totalPages > 1 && (
          <div className="px-6 py-4 bg-white border-t flex items-center justify-between">
            <div className="text-sm text-gray-800 font-medium">
              Mostrando <span className="text-[#691831] font-bold">{((currentPage - 1) * itemsPerPage) + 1}</span> a <span className="text-[#691831] font-bold">{Math.min(currentPage * itemsPerPage, totalItems)}</span> de <span className="text-[#691831] font-bold">{totalItems}</span> resultados
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="p-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-gray-700"
              >
                <ChevronLeft size={20} className="text-gray-700" />
              </button>
              <span className="px-4 py-2 text-gray-800 font-medium">
                Página <span className="text-[#691831] font-bold">{currentPage}</span> de <span className="text-[#691831] font-bold">{totalPages}</span>
              </span>
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="p-2 border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-gray-700"
              >
                <ChevronRight size={20} className="text-gray-700" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal de detalles */}
      {showModal && selectedPrestamo && (
        <DetallePrestamoModal
          prestamo={selectedPrestamo}
          onClose={() => setShowModal(false)}
          onAmpliar={handleAmpliar}
          onMarcarDevuelto={() => handleMarcarDevuelto(selectedPrestamo.id)}
        />
      )}
    </div>
  );
}