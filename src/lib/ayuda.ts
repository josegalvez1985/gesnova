export type TemaAyuda = { id: string; titulo: string; puntos: string[] };

// Contenido basado en MANUAL_USUARIO.md. Si cambia el manual, actualizá esto.
export const TEMAS_AYUDA: TemaAyuda[] = [
  { id: "sesion", titulo: "Iniciar y cerrar sesión", puntos: [
    "Ingresá con tu usuario o tu correo y tu contraseña.",
    "Mantener la sesión iniciada dura 30 días: marcalo solo en un equipo propio. Si no, dura 8 horas.",
    "Después de 5 intentos fallidos, el ingreso se bloquea por 15 minutos.",
    "Si tu cuenta está suspendida, comunicate con el administrador de tu empresa.",
    "Para cerrar sesión, tocá tu nombre o tus iniciales arriba a la derecha y después Cerrar sesión.",
  ] },
  { id: "instalar", titulo: "Instalar la app", puntos: [
    "En computadora (Chrome, Edge) y Android, tocá Instalar app en el ingreso o en el menú de tu usuario. Si no aparece, tu navegador todavía no lo ofrece.",
    "En iPhone y iPad (Safari), tocá Compartir y después Agregar a pantalla de inicio.",
    "La app instalada necesita conexión para mostrar datos.",
  ] },
  { id: "menu", titulo: "Recorrer el menú", puntos: [
    "Principal: Dashboard, Calendario, Actividades.",
    "Gestión: Clientes, Servicios, Órdenes de trabajo, Mantenimiento, Equipos, Productos, Inventario.",
    "Organización: Técnicos y colaboradores, Empresas y sucursales, Proveedores.",
    "Administración: Reportes, Usuarios y permisos, Configuración.",
    "En el celular, el menú se abre con el botón de arriba a la izquierda. El botón de sol o luna cambia entre modo claro y oscuro.",
  ] },
  { id: "listas", titulo: "Cómo funcionan las listas", puntos: [
    "Buscar: escribí en el campo Buscar.",
    "Filtrar: los botones de estado o categoría muestran solo esos registros. Todos los quita.",
    "Las listas muestran 8 registros por página.",
    "Nuevo abre el formulario de alta; los campos con * son obligatorios.",
    "Editar cambia solo lo que modifiques. Eliminar pide confirmación y no se puede deshacer.",
    "Si un registro está en uso y no se puede eliminar, cambiá su estado a Inactivo.",
    "Al borrar un equipo se borran también sus mantenimientos. Al borrar un técnico, sus órdenes y mantenimientos quedan Sin asignar.",
    "Si la lista no carga, tocá Reintentar.",
  ] },
  { id: "clientes", titulo: "Clientes", puntos: [
    "Nombre o razón social, contacto, email, teléfono, ciudad, tipo (Empresa o Particular) y estado (Activo o Inactivo).",
  ] },
  { id: "servicios", titulo: "Servicios", puntos: [
    "Catálogo de servicios: nombre, descripción, categoría, duración estimada, precio y estado.",
  ] },
  { id: "ordenes", titulo: "Órdenes de trabajo", puntos: [
    "El número (N°) es automático, con el prefijo definido en Configuración. Un número borrado no se reutiliza.",
    "Cliente y descripción del trabajo son obligatorios. El técnico puede quedar sin asignar.",
    "Prioridad: Baja, Media, Alta o Urgente. Estados: Abierta, En progreso, En espera, Completada y Cancelada.",
    "En Ver detalle podés cambiar el estado, usar Avanzar a «…» o eliminar la orden.",
  ] },
  { id: "mantenimiento", titulo: "Mantenimiento", puntos: [
    "Planes preventivos por equipo, con frecuencia Mensual, Trimestral, Semestral o Anual.",
    "El estado muestra Vencido cuando la fecha programada ya pasó.",
    "Marcar un plan como Realizado no calcula la próxima fecha: cambiala a mano.",
  ] },
  { id: "equipos", titulo: "Equipos", puntos: [
    "Nombre, categoría y cliente son obligatorios; también podés cargar marca, modelo y número de serie.",
    "Estados: Operativo, En mantenimiento o Fuera de servicio.",
    "El código lo asigna GESNOVA al crear el equipo.",
  ] },
  { id: "inventario", titulo: "Productos e Inventario", puntos: [
    "Productos todavía está en construcción: el stock se carga en Inventario.",
    "Inventario: descripción, categoría (Repuestos, Insumos o Herramientas), stock actual, stock mínimo y precio unitario.",
    "Cuando el stock actual es igual o menor que el mínimo, la fila muestra Stock bajo.",
  ] },
  { id: "actividades", titulo: "Actividades", puntos: [
    "Visitas, llamadas, tareas administrativas y reuniones, con responsable (técnico) y fecha obligatorios.",
    "Estados: Pendiente, En curso o Completada.",
  ] },
  { id: "tecnicos", titulo: "Técnicos y colaboradores", puntos: [
    "Nombre, especialidad y email son obligatorios. Estados: Disponible, En campo o Licencia.",
    "La columna Órdenes activas se calcula sola.",
  ] },
  { id: "sucursales", titulo: "Empresas y sucursales", puntos: [
    "Sedes, sucursales y depósitos, con ciudad obligatoria. Estados: Activa, En apertura o Cerrada.",
    "La columna Responsable se ve en la lista, pero todavía no se puede cargar desde el formulario.",
  ] },
  { id: "proveedores", titulo: "Proveedores", puntos: [
    "Nombre y rubro obligatorios, más contacto, teléfono, email y estado.",
    "Las categorías, rubros y especialidades vienen cargados desde la base: todavía no se pueden crear desde la aplicación.",
  ] },
  { id: "dashboard", titulo: "Dashboard", puntos: [
    "Resumen de la empresa con período de 7 días, 30 días, Trimestre o Año.",
    "Indicadores, gráficos y listas de últimas órdenes, próximos mantenimientos y tareas pendientes.",
    "Tocá el número de una orden para abrir su detalle.",
  ] },
  { id: "calendario", titulo: "Calendario", puntos: [
    "Muestra por mes las actividades, los mantenimientos programados y las órdenes con fecha prevista, cada tipo con un color.",
    "Usá las flechas para cambiar de mes y Hoy para volver al mes actual.",
  ] },
  { id: "reportes", titulo: "Reportes", puntos: [
    "Indicadores para ver 3, 6, 12 o 24 meses: órdenes, tasa de completitud, facturado, ticket promedio, ingresos, carga por técnico y precios de servicios.",
    "Todavía no existe la carga de gastos: el gráfico muestra solo ingresos.",
  ] },
  { id: "perfil", titulo: "Mi perfil y cambio de contraseña", puntos: [
    "Se abre desde el menú de tu usuario, arriba a la derecha. Muestra tu nombre, usuario, correo, rol y empresa.",
    "Esos datos los cambia un Administrador desde Usuarios.",
    "Para cambiar tu contraseña, ingresá la actual, la nueva (8 a 100 caracteres, con letras y números) y repetila. Todos los roles pueden hacerlo.",
  ] },
  { id: "usuarios", titulo: "Usuarios y permisos", puntos: [
    "Usuarios es solo para el Administrador: alta con contraseña inicial, edición, suspender o reactivar y restablecer contraseña.",
    "El sistema no envía correos: la contraseña inicial o provisoria se comunica a mano.",
    "El rol Solo lectura puede mirar todas las pantallas pero no crear, editar ni borrar, y sí puede cambiar su propia contraseña.",
    "Los datos de la empresa en Configuración solo los cambia un Administrador.",
    "Si olvidaste tu contraseña, un Administrador te la restablece. Conviene que cada empresa tenga al menos dos.",
  ] },
  { id: "pendiente", titulo: "Lo que todavía no está disponible", puntos: [
    "Recuperar la contraseña olvidada por cuenta propia.",
    "Invitaciones por correo y notificaciones.",
    "Buscador general: usá el buscador de cada pantalla.",
    "Carga de gastos.",
    "Crear categorías, rubros o especialidades desde la aplicación.",
  ] },
  { id: "faq", titulo: "Preguntas frecuentes", puntos: [
    "No aparece Instalar app: tu navegador todavía no lo ofrece. Probá más tarde.",
    "Un desplegable aparece vacío: esa lista todavía no tiene datos. Cargalos primero en su pantalla.",
    "No puedo eliminar un registro: está en uso por otros datos. Cambiá su estado a Inactivo.",
    "Me aparece Sin conexión: revisá tu internet y volvé a intentar.",
    "Un dato no se actualiza: recargá la página.",
  ] },
];
