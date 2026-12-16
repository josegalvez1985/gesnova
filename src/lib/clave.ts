/** Regla de contraseña del backend: 8 a 100 caracteres, con letras y números. No se recorta (no hacer trim). */
export const MENSAJE_CLAVE = "La contraseña debe tener entre 8 y 100 caracteres, con letras y números";

export function validarClaveNueva(v: string): string | undefined {
  return v.length >= 8 && v.length <= 100 && /[A-Za-z]/.test(v) && /\d/.test(v) ? undefined : MENSAJE_CLAVE;
}
