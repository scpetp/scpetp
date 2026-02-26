/**
 * Ajusta una fecha UTC a hora de México (GMT-6)
 */
export function toMexicoTime(date: string | Date): Date {
  const utcDate = new Date(date);
  return new Date(utcDate.getTime() - (6 * 60 * 60 * 1000));
}

/**
 * Formatea una fecha para mostrar
 */
export function formatDateMexico(date: string | Date, includeTime: boolean = true): string {
  const mexicoDate = toMexicoTime(date);
  
  return mexicoDate.toLocaleString('es-MX', {
    dateStyle: 'long',
    timeStyle: includeTime ? 'short' : undefined
  });
}

/**
 * Calcula días restantes ajustados a México
 */
export function calcularDiasRestantes(fechaEntrega: string | Date): number {
  const ahora = new Date();
  const entregaMexico = toMexicoTime(fechaEntrega);
  
  const diffTime = entregaMexico.getTime() - ahora.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  // SIN el +1, solo la diferencia calculada
  return diffDays;
}