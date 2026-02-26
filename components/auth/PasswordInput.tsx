'use client';

import { useState } from 'react';
import { UseFormRegister, FieldErrors } from 'react-hook-form';

interface PasswordInputProps {
  register: UseFormRegister<any>;
  errors: FieldErrors<any>;
  label: string;
  placeholder: string;
  inputId: string;
}

export default function PasswordInput({
  register,
  errors,
  label,
  placeholder,
  inputId
}: PasswordInputProps) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="space-y-1">
      <label htmlFor={inputId} className="text-sm text-gray-700 font-medium">
        {label}
      </label>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeWidth="2" 
              d="M12 17a1 1 0 100-2 1 1 0 000 2zm6-6V9a6 6 0 10-12 0v2m12 0H6v8h12v-8z" />
          </svg>
        </div>

        <input
          type={showPassword ? 'text' : 'password'}
          id={inputId}
          {...register(inputId, {
            required: `La ${label} es requerida`,
            minLength: {
              value: 8,
              message: 'Debe tener al menos 8 caracteres'
            },
            maxLength: {
              value: 50,
              message: 'No debe exceder los 50 caracteres'
            },
            pattern: {
              value: /^[^<>;"`|]*$/,
              message: 'Contraseña no válida. Evite caracteres especiales peligrosos'
            }
          })}
          placeholder={placeholder}
          className={`w-full pl-10 pr-10 py-2 border rounded-lg text-black placeholder:text-gray-400
            focus:outline-none focus:ring-2 focus:ring-[#A02142] focus:border-[#A02142]
            ${errors[inputId] ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : 'border-gray-300'}`}
        />

        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#A02142]"
        >
          {!showPassword ? (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" 
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" opacity="0.4" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" 
                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" 
                d="M6 6l12 12" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeWidth="2" 
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeWidth="2" 
                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          )}
        </button>
      </div>

      {errors[inputId] && (
        <div className="text-xs text-red-600 mt-1">
          <span>{String(errors[inputId]?.message)}</span>
        </div>
      )}
    </div>
  );
}