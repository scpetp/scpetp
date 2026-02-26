'use client';

import { UseFormRegister, FieldErrors } from 'react-hook-form';

interface UserInputProps {
  register: UseFormRegister<any>;
  errors: FieldErrors<any>;
  label: string;
  placeholder: string;
  inputId: string;
  iconPath: string;
}

export default function UserInput({
  register,
  errors,
  label,
  placeholder,
  inputId,
  iconPath
}: UserInputProps) {
  return (
    <div className="space-y-1">
      <label htmlFor={inputId} className="text-sm text-gray-700 font-medium">
        {label}
      </label>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={iconPath} />
          </svg>
        </div>

        <input
          type="text"
          id={inputId}
          {...register(inputId, {
            required: `El campo ${label} es requerido`,
            minLength: {
              value: 5,
              message: 'Debe contener al menos 5 caracteres'
            },
            maxLength: {
              value: 100,
              message: 'No debe exceder los 100 caracteres'
            },
            pattern: {
              value: /^[^<>;/`"']+$/,
              message: 'Formato o caracteres no válidos'
            }
          })}
          placeholder={placeholder}
          className={`w-full pl-9 pr-3 py-2 border rounded-lg text-sm text-black placeholder:text-gray-400
            focus:outline-none focus:ring-2 focus:ring-[#A02142] focus:border-[#A02142]
            ${errors[inputId] ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : 'border-gray-300'}`}
        />
      </div>

      {errors[inputId] && (
        <div className="text-xs text-red-600 mt-1">
          <span>{String(errors[inputId]?.message)}</span>
        </div>
      )}
    </div>
  );
}