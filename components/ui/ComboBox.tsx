'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, ChevronDown, CheckCircle, AlertCircle } from 'lucide-react';

interface Option {
  autorizacion: string;
  expediente: string | null;
}

interface ComboboxProps {
  value: string;
  onChange: (value: string) => void;
  onSelect: (option: Option) => void;
  onBlur?: () => void;
  options: Option[];
  placeholder?: string;
  error?: string;
  loading?: boolean;
  disabled?: boolean;
  required?: boolean;
}

export default function Combobox({
  value,
  onChange,
  onSelect,
  onBlur,
  options,
  placeholder = 'Buscar...',
  error,
  loading = false,
  disabled = false,
  required = false
}: ComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState(value);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Filtrar opciones basadas en el término de búsqueda
  const filteredOptions = options.filter(opt =>
    opt.autorizacion.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (opt.expediente && opt.expediente.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  // Cerrar al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Manejar teclado
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev => 
          prev < filteredOptions.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => prev > 0 ? prev - 1 : -1);
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
          handleSelect(filteredOptions[highlightedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        break;
      case 'Tab':
        setIsOpen(false);
        break;
    }
  };

  const handleSelect = (option: Option) => {
    setSearchTerm(option.autorizacion);
    onChange(option.autorizacion);
    onSelect(option);
    setIsOpen(false);
    setHighlightedIndex(-1);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setSearchTerm(newValue);
    onChange(newValue);
    setIsOpen(true);
    setHighlightedIndex(-1);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={searchTerm}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
          onBlur={onBlur}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#A02142] focus:border-[#A02142] text-black pr-20
            ${error ? 'border-red-500' : 'border-gray-300'}
            ${disabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
        />
        
        <div className="absolute right-3 top-2.5 flex items-center gap-2">
          {loading && (
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#691831]"></div>
          )}
          <ChevronDown 
            className={`w-5 h-5 text-gray-500 cursor-pointer transition-transform ${isOpen ? 'rotate-180' : ''}`}
            onClick={() => setIsOpen(!isOpen)}
          />
        </div>
      </div>

      {/* Dropdown de opciones */}
      {isOpen && !disabled && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-auto">
          {filteredOptions.length === 0 ? (
            <div className="px-4 py-3 text-sm text-gray-600">
              No se encontraron autorizaciones
            </div>
          ) : (
            filteredOptions.map((option, index) => (
              <div
                key={option.autorizacion}
                onClick={() => handleSelect(option)}
                onMouseEnter={() => setHighlightedIndex(index)}
                className={`px-4 py-2 cursor-pointer border-b last:border-b-0
                  ${highlightedIndex === index ? 'bg-gray-100' : 'hover:bg-gray-50'}
                  ${option.expediente ? 'flex items-center justify-between' : ''}`}
              >
                <div>
                  <span className="font-medium text-gray-900">{option.autorizacion}</span>
                  {option.expediente && (
                    <span className="ml-2 text-sm text-gray-700">
                      - Exp: {option.expediente}
                    </span>
                  )}
                </div>
                {option.expediente && (
                  <CheckCircle className="w-4 h-4 text-green-600" />
                )}
              </div>
            ))
          )}
        </div>
      )}

      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
    </div>
  );
}