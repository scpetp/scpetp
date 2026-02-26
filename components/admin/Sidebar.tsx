'use client';

import {
  Home, FileText, LogOut, Menu, X, ClipboardList
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect, useTransition } from 'react';
import Image from 'next/image';

// Helper para determinar si una ruta está activa
function isPathActive(pathname: string, href: string) {
  if (pathname === href) return true;
  if (href === '/admin') return pathname === '/admin';
  return pathname.startsWith(href + '/');
}

export default function Sidebar({ user }: { user: { id: number; username: string } }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Menú del SCPETP
  const menuItems = [
    { 
      label: 'Inicio', 
      icon: <Home size={20} />, 
      href: '/admin' 
    },
    { 
      label: 'Formulario de Préstamos', 
      icon: <ClipboardList size={20} />, 
      href: '/admin/formulario' 
    },
    /*
    { 
      label: 'Formulario', 
      icon: <ClipboardList size={20} />, 
      href: '/admin/prestamos/nuevo' 
    }
    */
  ];

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
      setIsOpen(window.innerWidth >= 768);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggleSidebar = () => setIsOpen(o => !o);

  const handleLogout = async () => {
    startTransition(async () => {
      try {
        const response = await fetch('/api/auth/logout', {
          method: 'POST',
        });
        
        if (response.ok) {
          router.push('/login');
          router.refresh();
        }
      } catch (error) {
        console.error('Error al cerrar sesión:', error);
      }
    });
  };

  return (
    <>
      {/* Botón menú móvil */}
      <button
        onClick={toggleSidebar}
        className="md:hidden fixed top-4 left-4 z-50 bg-[#691831] text-white p-2 rounded-lg shadow-lg hover:bg-[#A02142] transition-colors"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Overlay móvil */}
      {isOpen && isMobile && (
        <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={toggleSidebar} />
      )}

      {/* Sidebar */}
      <aside
        className={`${isOpen ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0 transform transition-transform duration-300 ease-in-out
        w-64 h-screen fixed md:sticky top-0 z-40 border-r border-[#BC955B] bg-[#691831] shadow-xl
        flex flex-col`}
      >
        {/* Logo y título */}
        <div className="shrink-0 p-6 text-center border-b border-[#BC955B]/30">
          <div className="flex justify-center mb-3">
            <Image 
              src="/images/LogotipoMovilidadHidalgo.png" 
              alt="Logo Movilidad Hidalgo" 
              width={180} 
              height={180}
              className="rounded-lg"
            />
          </div>
          <h2 className="text-lg font-bold text-white">SCPETP</h2>
          <p className="text-xs text-[#ffb5b5] mt-1">Sistema de Control de Préstamos</p>
        </div>

        {/* Información del usuario */}
        <div className="px-4 py-3 bg-[#A02142] border-b border-[#BC955B]/30">
          <p className="text-sm text-white font-medium truncate">{user.username}</p>
          <p className="text-xs text-[#ffb5b5]">Usuario autorizado</p>
        </div>

        {/* Menú - Scrollable */}
        <nav className="flex-1 overflow-y-auto px-4 py-6 space-y-2">
          {menuItems.map((item) => {
            const active = isPathActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => isMobile && setIsOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                  active
                    ? 'bg-[#BC955B] text-white shadow-md hover:bg-[#d4af37]'
                    : 'text-white/80 hover:bg-[#A02142] hover:text-white'
                }`}
              >
                <span className={`${active ? 'text-white' : 'text-[#BC955B]'}`}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer con botón de cerrar sesión */}
        <div className="shrink-0 p-4 border-t border-[#BC955B]/30 bg-[#A02142]">
          <button
            onClick={handleLogout}
            disabled={isPending}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium
              text-white bg-[#691831] hover:bg-[#4f1325] transition-colors disabled:opacity-70"
            aria-label="Cerrar sesión"
          >
            <LogOut size={16} />
            {isPending ? 'Cerrando...' : 'Cerrar sesión'}
          </button>
        </div>
      </aside>
    </>
  );
}