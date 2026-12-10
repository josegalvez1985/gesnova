/** Regla de contraseña nueva (8-100, letras y números). Devuelve el mensaje de error o null. */
export function validarFormatoClave(clave: string, nombre = "La contraseña"): string | null {
  if (clave.length < 8 || clave.length > 100)
    return `${nombre} debe tener entre 8 y 100 caracteres.`;
  if (!/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(clave) || !/\d/.test(clave))
    return `${nombre} debe tener letras y números.`;
  return null;
}
