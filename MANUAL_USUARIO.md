# Manual de GESNOVA

Este manual explica cómo usar GESNOVA día a día: registrar tu empresa, entrar al sistema y
trabajar en cada pantalla. Describe lo que funciona hoy (16/12/2026). Lo que todavía no existe
está en [Lo que todavía no está disponible](#lo-que-todavía-no-está-disponible).

Para usar GESNOVA necesitás un navegador actualizado y conexión a internet. Los datos se guardan
en el servidor, no en tu equipo: sin conexión no podés cargar ni ver información.

## Registrar tu empresa

La primera vez, tocá **Registrala** en la pantalla de ingreso. Completá:

| Campo | Qué poner | Obligatorio |
| --- | --- | --- |
| Nombre o razón social | El nombre de tu empresa (hasta 150 caracteres) | Sí |
| RUC | Tu RUC (hasta 30 caracteres). Si ya está registrado en GESNOVA, te lo avisa | No |
| Moneda | Guaraní (PYG), dólar (USD) o peso argentino (ARS). Los montos se muestran en esa moneda | Sí |
| Zona horaria | Asunción, Buenos Aires o São Paulo. Define qué es "hoy" para vencimientos y calendario | Sí |
| Nombre y apellido | Tu nombre (hasta 150 caracteres) | Sí |
| Usuario | Entre 3 y 50 caracteres, sin espacios ni `@`. Si ya está en uso, elegí otro | Sí |
| Correo electrónico | Tu correo. Si ya tiene una cuenta, te avisa | Sí |
| Contraseña | Entre 8 y 100 caracteres, con letras y números | Sí |

Al crear la cuenta quedás como **Administrador** de la empresa. La pantalla te lleva al ingreso
con tu correo ya escrito.

## Iniciar sesión

Ingresá con tu **usuario o tu correo** y tu contraseña.

- **Mantener la sesión iniciada por 30 días:** marcalo solo en un equipo propio. Si no lo marcás,
  la sesión dura 8 horas.
- **Bloqueo por intentos:** después de 5 intentos fallidos, el ingreso se bloquea por 15 minutos.
  La pantalla te lo muestra. Esperá y volvé a intentar.
- **Cuenta suspendida:** si aparece el mensaje "Tu cuenta está suspendida", comunicate con el
  administrador de tu empresa.
- **Sesión vencida:** si la sesión caduca o se cierra desde otro lugar, vuelve a la pantalla de
  ingreso con el aviso "Sesión vencida". Ingresá de nuevo.
- **Contraseña olvidada:** tocá **¿Olvidaste tu contraseña?** debajo del campo de contraseña. Un
  Administrador de tu empresa te la restablece (ver [Usuarios y permisos](#usuarios-y-permisos)) y
  te da una provisoria; después de ingresar, cambiala en **Mi perfil**. Si sos el único
  administrador, usá el enlace **escribinos**. Conviene que cada empresa tenga al menos dos
  Administradores.

## Cerrar sesión

Tocá tu nombre o tus iniciales, arriba a la derecha, y después **Cerrar sesión**.

## Instalar la app

Podés usar GESNOVA desde el navegador o instalarla como una app en tu equipo o celular.

- **Computadora (Chrome, Edge) y Android:** tocá **Instalar app** en la pantalla de ingreso o en el
  menú de tu usuario. Si el botón no aparece, tu navegador todavía no lo ofrece: probá más tarde.
- **iPhone y iPad (Safari):** GESNOVA muestra las instrucciones. Tocá el botón **Compartir** del
  navegador y después **Agregar a pantalla de inicio**.

Una app instalada se abre igual que el navegador y necesita conexión para mostrar datos.

## Recorrer el menú

El menú lateral (en celular, el botón de menú arriba a la izquierda) tiene estas secciones:

| Sección | Pantallas |
| --- | --- |
| Principal | Dashboard, Calendario, Actividades |
| Gestión | Clientes, Servicios, Órdenes de trabajo, Mantenimiento, Equipos, Productos, Inventario |
| Organización | Técnicos y colaboradores, Empresas y sucursales, Proveedores |
| Administración | Reportes, Usuarios y permisos, Configuración |

Modo claro y oscuro: el botón de sol o luna arriba a la derecha. GESNOVA recuerda tu elección en
ese navegador.

## Cómo funcionan las listas

Casi todas las pantallas de datos (clientes, órdenes, equipos, etc.) funcionan igual:

- **Buscar:** escribí en el campo "Buscar…". Busca en los datos principales de cada pantalla.
- **Filtrar:** los botones de estado o categoría muestran solo esos registros. "Todos" los quita.
- **Contador y páginas:** arriba ves cuántos registros hay. La lista muestra 8 por página.
- **Acciones:** el botón con tres puntos de cada fila tiene **Editar** y **Eliminar**. En órdenes
  también **Ver detalle**.
- **Nuevo:** el botón **Nuevo** (arriba) abre el formulario de alta. Los campos con * son
  obligatorios. Si falta algo, el error aparece debajo del campo.
- **Editar:** cambia solo lo que modifiques. Si no cambiaste nada, GESNOVA te lo avisa y no guarda.
- **Eliminar:** pide confirmación. La eliminación no se puede deshacer. Si el registro está en uso
  (por ejemplo, un cliente que tiene equipos u órdenes), GESNOVA no lo borra y te explica por qué:
  en ese caso, cambiá su estado a **Inactivo**. Al borrar un equipo se borran también sus
  mantenimientos. Al borrar un técnico, sus órdenes y mantenimientos quedan **Sin asignar**.
- **Celular:** en pantallas chicas los registros se muestran como tarjetas, no como tabla.

Si la lista está vacía, la pantalla te dice qué hacer. Si no carga, tocá **Reintentar**.

## Pantallas

### Clientes

Nombre o razón social, persona de contacto, email, teléfono, ciudad, tipo (Empresa o Particular),
estado (Activo o Inactivo) y fecha de alta.

### Servicios

Catálogo de servicios: nombre, descripción, categoría, duración estimada, precio y estado
(Activo o Inactivo).

### Órdenes de trabajo

Cada orden tiene un **número automático** (N°), con el prefijo que definiste en Configuración
(por ejemplo OT-2476). Vos no lo cargás. Al crearla, el aviso te muestra el número asignado. Si
borrás una orden, su número no se vuelve a usar.

Campos: cliente (obligatorio), técnico asignado (puede quedar sin asignar), descripción del trabajo
(obligatoria), fecha de apertura, fecha prevista, prioridad (Baja, Media, Alta o Urgente; por
defecto Media), estado y monto.

Estados posibles: Abierta, En progreso, En espera, Completada y Cancelada.

**Detalle de la orden:** tocá **Ver detalle** en el menú de la fila. Ahí podés:

- Ver el resumen: cliente, técnico, fechas, monto y trabajo.
- Cambiar el estado tocando el estado que querés. El cambio se aplica al instante.
- Tocar **Avanzar a «…»** para pasar al siguiente paso: Abierta → En progreso → En espera →
  Completada. Una orden Cancelada no avanza.
- Eliminar la orden, con confirmación.

### Mantenimiento

Planes de mantenimiento preventivo por equipo: equipo (obligatorio), técnico asignado, frecuencia
(Mensual, Trimestral, Semestral o Anual), próximo mantenimiento (obligatorio) y último realizado.

La columna **Estado** muestra **Vencido** cuando un plan está programado y su fecha ya pasó. Ese es
el estado que vale: cuando la fecha pasa, no hace falta cambiarlo a mano.

Importante: marcar un plan como **Realizado** no calcula la próxima fecha. Por ahora, cambiala a mano.

### Equipos

Nombre del equipo (obligatorio), categoría (obligatoria), cliente (obligatorio), marca, modelo,
número de serie y estado (Operativo, En mantenimiento o Fuera de servicio).

El **código** lo asigna GESNOVA al crear el equipo (1, 2, 3…) y se ve en la lista. Vos no lo
cargás ni lo podés cambiar. Cada empresa tiene su propia numeración, y si borrás un equipo su
código no se vuelve a usar.

### Productos

Esta pantalla todavía está en construcción. Los productos y su stock se cargan en **Inventario**.

### Inventario

Descripción (obligatoria), categoría (Repuestos, Insumos o Herramientas), stock actual
(obligatorio), stock mínimo y precio unitario (obligatorio).

El **código** de cada producto lo asigna GESNOVA al crearlo (1, 2, 3…), igual que en Equipos. Lo
ves en la lista y podés buscar por él.

Cuando el stock actual es igual o menor que el mínimo, la fila muestra el aviso **Stock bajo** con un
triángulo de alerta. Si no, dice **OK**.

### Actividades

Visitas, llamadas, tareas administrativas y reuniones: título, tipo (Visita, Llamada,
Administrativo o Reunión), responsable (técnico, obligatorio), fecha (obligatoria) y estado
(Pendiente, En curso o Completada).

### Técnicos y colaboradores

Nombre completo, especialidad (obligatoria), email (obligatorio), rendimiento en porcentaje y
estado (Disponible, En campo o Licencia). La columna **Órdenes activas** se calcula sola.

### Empresas y sucursales

Sedes, sucursales y depósitos: nombre, ciudad (obligatoria), dirección, cantidad de empleados y
estado (Activa, En apertura o Cerrada). La columna Responsable aparece en la lista, pero todavía
no se puede cargar desde el formulario.

### Proveedores

Nombre, rubro (obligatorio), persona de contacto, teléfono, email y estado (Activo o Inactivo).

### Categorías, rubros y especialidades

Servicios, equipos, proveedores y técnicos piden una categoría, rubro o especialidad. Esa lista
viene cargada desde la base de datos: todavía no se puede crear desde la aplicación. Si un
desplegable aparece vacío, avisá a quien administra GESNOVA.

### Dashboard

Resumen de tu empresa, con un saludo y un resumen de órdenes pendientes y atrasadas.

- **Período:** 7 días, 30 días, Trimestre o Año. Algunos indicadores muestran la variación respecto
  del período anterior (con flecha verde o roja).
- **Indicadores:** clientes, órdenes pendientes, servicios realizados, mantenimientos programados,
  ingresos del período y trabajos atrasados.
- **Gráficos:** evolución de servicios, órdenes por estado, ingresos por mes y rendimiento de técnicos.
- **Listas:** últimas órdenes, próximos mantenimientos, actividad reciente y tareas pendientes.

Tocá el número de una orden para abrir su detalle.

### Calendario

Muestra cada mes con las visitas y actividades, los mantenimientos programados y las órdenes con
fecha prevista. Cada tipo tiene un color. Usá las flechas para cambiar de mes y **Hoy** para volver
al mes actual. Si un día tiene más de 3 eventos, se muestra "+ N más".

### Reportes

Indicadores del negocio, para ver 3, 6, 12 o 24 meses: órdenes totales, tasa de completitud,
facturado (órdenes completadas), ticket promedio, ingresos por mes, órdenes por estado, carga de
trabajo por técnico y precio de los servicios activos.

Todavía no existe la carga de gastos: el gráfico muestra solo ingresos.

### Configuración

Es la configuración de **tu empresa**.

- **Datos de la empresa:** nombre comercial (obligatorio), razón social, RUC, teléfono, email y
  dirección.
- **Preferencias:**
  - Moneda y zona horaria, que afectan cómo se ven los montos y qué es "hoy".
  - Prefijo de órdenes de trabajo (obligatorio, hasta 10 caracteres). Cambiarlo no renumera las
    órdenes existentes.
  - Días de anticipación para alertas de mantenimiento (un número entero de 0 a 9999). El valor se
    guarda, pero hoy GESNOVA no envía avisos.

Tocá **Guardar cambios**. Solo se envían los datos que modificaste. Los datos de la empresa solo
los puede cambiar un **Administrador**; el resto de los roles los ve en modo lectura.

### Mi perfil

Se abre desde el menú de tu usuario (arriba a la derecha) → **Mi perfil**. Muestra tu nombre,
usuario, correo, rol y empresa. Esos datos los cambia un Administrador desde Usuarios.

**Cambiar mi contraseña:** disponible para todos los roles, incluido "Solo lectura". En el panel
**Cambiar mi contraseña** de Mi perfil ingresá tu contraseña actual, la nueva (entre 8 y 100 caracteres, con
letras y números) y repetila. Al guardar aparece "Contraseña actualizada" y seguís con la sesión
iniciada. Si te equivocás de contraseña actual muchas veces (5), el ingreso se bloquea por 15
minutos. La contraseña nueva debe ser distinta de la actual.

**Soporte:** en el panel **Soporte** de Configuración elegí el tipo (Error, Mejora o Mensaje) y
tocá **Reportar por correo**: se abre tu aplicación de correo con un mensaje listo para completar
(con la pantalla, tu usuario, tu empresa y tu navegador). En la pantalla de inicio de sesión está el
enlace **Reportar un problema o sugerencia**. Si no se abre el correo, escribí a
jose.jgalvez@gmail.com.

### Usuarios y permisos

Esta pantalla es **solo para el Administrador**. Los demás roles no ven el ítem en el menú y, si
entran por la dirección, aparece "No tenés permiso para ver esta pantalla" junto a los datos de su
propio usuario. El rol "Solo lectura" puede mirar todas las pantallas pero no crear, editar ni
borrar nada (sí puede cambiar su propia contraseña).

El Administrador puede:

- **Crear un usuario** con **Nuevo usuario**: nombre, usuario (3 a 50 caracteres, sin espacios ni
  `@`), correo, rol y una **contraseña inicial** (8 a 100 caracteres, con letras y números).
  Comunicale esa contraseña al usuario por un medio seguro: GESNOVA no envía correos. El usuario
  puede cambiarla después desde Mi perfil. Si el usuario o el correo ya existen, aparece
  "El usuario o el email ya está en uso".
- **Editar** nombre, usuario, correo y rol. No podés cambiar tu propio rol.
- **Suspender** a un usuario: no podrá ingresar y se cierran sus sesiones abiertas. **Reactivar**
  le devuelve el acceso. No podés suspenderte a vos mismo.
- **Restablecer la contraseña** de un usuario (también la tuya): definís una contraseña nueva, se
  cierran sus sesiones abiertas y se la comunicás. Sirve también si el usuario la olvidó o si quedó
  bloqueado por intentos fallidos.

La lista muestra nombre, rol, estado (Activo o Suspendido), usuario, correo y último acceso
("Nunca" si todavía no ingresó). Los usuarios no se pueden eliminar: se suspenden.

## Lo que todavía no está disponible

- **Recuperar la contraseña olvidada** por cuenta propia: hoy la restablece un Administrador.
- **Invitaciones por correo:** el alta de usuarios no envía correos; la contraseña inicial se
  comunica a mano.
- **Notificaciones.**
- **Buscador general:** usá el buscador de cada pantalla.
- **Gastos:** no se pueden cargar, así que el gráfico de Reportes no los muestra.
- **Crear categorías, rubros o especialidades** desde la aplicación.

## Preguntas frecuentes

**No aparece el botón "Instalar app".** Tu navegador todavía no lo ofrece. Probá más tarde o
desde el menú del navegador.

**Un desplegable aparece vacío (cliente, técnico, categoría).** Esa lista todavía no tiene datos.
Cargalos primero en su pantalla. Para categorías, consultá con quien administra GESNOVA.

**No puedo eliminar un registro.** Está en uso por otros datos. Cambiá su estado a Inactivo.

**Me aparece "Sin conexión".** Revisá tu internet y volvé a intentar.

**Un dato no se actualiza.** Recargá la página.
