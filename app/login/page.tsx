'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import UserInput from '@/components/auth/UserInput';
import PasswordInput from '@/components/auth/PasswordInput';
import './login.css';

interface LoginForm {
  usuario: string;
  password: string;
}

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<LoginForm>();

  const onSubmit = async (data: LoginForm) => {
    setErrorMessage(null);
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: data.usuario,
          password: data.password,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Credenciales incorrectas');
      }

      router.push('/admin');
      router.refresh();
      
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="min-h-screen bg-gray-100 flex relative">

      {/* Lado izquierdo - Formulario */}
      <div className="w-full lg:w-1/2 bg-white flex flex-col z-10">

        <header className="bg-white px-6 py-4 flex items-center justify-between shadow-sm relative z-10">
          <div className="flex items-center">
            <img
              src="/images/afhhpxszzwtttnfyyg6r.jpg"
              alt="Logotipo Movilidad Hidalgo"
              className="w-auto h-10"
            />
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-6 pb-20">
          <div className="w-full max-w-sm bg-white p-7 rounded-2xl border border-gray-200 shadow-lg space-y-6">

            <div className="flex justify-center">
              <img
                src="/images/LogotipoMovilidadHidalgo.png"
                alt="Logotipo Movilidad Hidalgo"
                className="w-20 h-auto"
              />
            </div>

            <div className="text-center">
              <h2 className="text-xl font-semibold text-[#691831]">Acceso al Sistema</h2>
              <p className="text-sm text-gray-500 mt-1">Credenciales exclusivas para personal autorizado</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

              <UserInput
                register={register}
                errors={errors}
                label="Usuario"
                placeholder="Ingrese su nombre de usuario"
                inputId="usuario"
                iconPath="M8 12c2.761 0 5-2.239 5-5s-2.239-5-5-5-5 2.239-5 5 2.239 5 5 5zm0 2c-4.418 0-8 2.239-8 5v1h16v-1c0-2.761-3.582-5-8-5z"
              />

              <PasswordInput
                register={register}
                errors={errors}
                label="Contraseña"
                placeholder="**********"
                inputId="password"
              />

              {errorMessage && (
                <div className="text-red-600 text-sm font-medium bg-red-50 p-2 rounded-lg border border-red-200">
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full px-4 py-2 rounded-lg bg-[#691831] text-white
                  hover:bg-[#A02142] transition shadow text-sm font-medium
                  disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                    </svg>
                    Cargando...
                  </span>
                ) : (
                  'Iniciar Sesión'
                )}
              </button>
            </form>

          </div>
        </main>
      </div>

      {/* Lado derecho - Información */}
      <div className="hidden lg:flex w-1/2 flex-col bg-gray-50 p-8 pb-20">
        <div className="flex items-center justify-end gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-[#691831] flex items-center justify-center text-white font-bold text-base shadow">
            SCPETP
          </div>
          <div className="text-left">
            <h1 className="text-sm font-semibold text-gray-900">Sistema de Control de Préstamos</h1>
            <p className="text-[11px] text-gray-500">Expedientes del Transporte Público</p>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center">
          <div className="max-w-lg w-full">

            <div className="flex">
              <img
                src="/images/fkg3g8g8aofojin64fdn.jpg"
                alt="Logotipo Movilidad Hidalgo"
                className="w-auto h-20 mb-4"
              />
            </div>

            <div className="mb-8">
              <h2 className="text-2xl font-bold text-[#691831] mb-3">
                Sistema de Gestión de Expedientes
              </h2>
              <p className="text-gray-700 text-sm leading-relaxed">
                Plataforma desarrollada para el control, seguimiento y administración 
                de préstamos de expedientes del Transporte Público de Hidalgo.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-start">
                <div className="w-8 h-8 rounded-full bg-[#BC955B]/20 flex items-center justify-center mr-3 flex-shrink-0">
                  <svg className="w-4 h-4 text-[#BC955B]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                  </svg>
                </div>
                <div>
                  <h4 className="font-medium text-gray-800 text-sm">Control de préstamos</h4>
                  <p className="text-xs text-gray-600">Seguimiento en tiempo real de expedientes prestados</p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="w-8 h-8 rounded-full bg-[#BC955B]/20 flex items-center justify-center mr-3 flex-shrink-0">
                  <svg className="w-4 h-4 text-[#BC955B]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"/>
                  </svg>
                </div>
                <div>
                  <h4 className="font-medium text-gray-800 text-sm">Búsqueda avanzada</h4>
                  <p className="text-xs text-gray-600">Localización rápida por número de expediente, usuario o fecha</p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="w-8 h-8 rounded-full bg-[#BC955B]/20 flex items-center justify-center mr-3 flex-shrink-0">
                  <svg className="w-4 h-4 text-[#BC955B]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                  </svg>
                </div>
                <div>
                  <h4 className="font-medium text-gray-800 text-sm">Seguridad y auditoría</h4>
                  <p className="text-xs text-gray-600">Registro de accesos y movimientos de expedientes</p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Animación inferior */}
      <div className="fixed bottom-2 left-0 w-full h-12 overflow-hidden z-10">
        <div 
          className="w-[200%] h-full bg-repeat-x animate-[pasarela-scroll_60s_linear_infinite]"
          style={{ 
            backgroundImage: "url('/images/img-pasarela.png')", 
            backgroundSize: 'auto 100%' 
          }}
        />
      </div>

    </section>
  );
}