const pick = <T,>(a: T[], i: number): T => a[i % a.length] as T;
const day = (offset: number) => { const d = new Date(); d.setDate(d.getDate() + offset); return d.toISOString().slice(0, 10); };

const first = ["Martín", "Sofía", "Diego", "Valentina", "Javier", "Camila", "Andrés", "Paula", "Ricardo", "Florencia", "Gustavo", "Mariana"];
const last = ["Gómez", "Fernández", "Ruiz", "Acosta", "Benítez", "Ortiz", "Silva", "Romero", "Duarte", "Medina"];
const companies = ["Hotel Andino", "Clínica San Roque", "Supermercados Delta", "Colegio Norte", "Frigorífico La Pampa", "Logística Ruta 9", "Torre Mirador", "Panadería El Trigo", "Edificio Libertad", "Gimnasio Pulso", "Estudio Contable Paz", "Farmacia Central", "Hostal del Río", "Concesionaria Avante", "Restaurante Brasa", "Laboratorio Biovida", "Depósito Austral", "Café Aurora"];
const cities = ["Asunción", "Encarnación", "Ciudad del Este", "Luque", "San Lorenzo", "Lambaré"];

export const clientes = companies.map((n, i) => ({
  id: "c" + (i + 1), nombre: n, contacto: pick(first, i) + " " + pick(last, i + 3),
  email: n.toLowerCase().replace(/[^a-z]/g, "").slice(0, 12) + "@mail.com", telefono: "+595 9" + (81000000 + i * 13579).toString().slice(0, 8),
  ciudad: pick(cities, i), tipo: pick(["Empresa", "Empresa", "Particular"], i), estado: pick(["Activo", "Activo", "Activo", "Inactivo"], i), alta: day(-400 + i * 17),
}));

export const tecnicos = first.slice(0, 9).map((n, i) => ({
  id: "t" + (i + 1), nombre: n + " " + pick(last, i), especialidad: pick(["Climatización", "Electricidad", "Refrigeración", "Redes", "Plomería", "Ascensores"], i),
  email: n.toLowerCase() + "@gesnova.app", ordenes: 4 + ((i * 7) % 14), rendimiento: 68 + ((i * 11) % 30), estado: pick(["Disponible", "En campo", "En campo", "Licencia"], i),
}));

export const servicios = [
  ["Mantenimiento preventivo A/A", "Limpieza de filtros, control de gas y drenaje", 180000, "2 h"],
  ["Instalación split", "Instalación completa de equipo split hasta 24.000 BTU", 450000, "4 h"],
  ["Revisión tablero eléctrico", "Diagnóstico y ajuste de tablero principal", 220000, "1.5 h"],
  ["Cableado estructurado", "Punto de red Cat6 certificado", 95000, "1 h"],
  ["Reparación cámara frigorífica", "Diagnóstico y reparación de compresor", 780000, "6 h"],
  ["Destape de cañerías", "Destape con máquina rotativa", 150000, "1 h"],
  ["Mantenimiento de ascensor", "Inspección mensual reglamentaria", 520000, "3 h"],
  ["Auditoría energética", "Relevamiento de consumo e informe", 1200000, "8 h"],
].map(([nombre, descripcion, precio, duracion], i) => ({ id: "s" + (i + 1), nombre, descripcion, precio, duracion, categoria: pick(["Climatización", "Climatización", "Electricidad", "Redes", "Refrigeración", "Plomería", "Ascensores", "Consultoría"], i), estado: i === 5 ? "Inactivo" : "Activo" })) as any[];

const trabajos = ["Equipo no enfría en sala de servidores", "Cambio de compresor cámara 2", "Revisión de tablero en planta baja", "Instalación de 3 equipos split", "Pérdida de agua en sanitarios", "Falla intermitente de ascensor B", "Tendido de 12 puntos de red", "Mantenimiento trimestral de climatización", "Ruido anormal en unidad exterior", "Reemplazo de disyuntor general"];
export const ESTADOS_OT = ["Abierta", "En progreso", "En espera", "Completada", "Cancelada"];
export const ordenes = Array.from({ length: 24 }, (_, i) => ({
  id: "o" + (i + 1), numero: "OT-" + (2450 + i), cliente: pick(companies, i * 5), descripcion: pick(trabajos, i),
  tecnico: tecnicos[i % tecnicos.length]!.nombre, apertura: day(-25 + i), prevista: day(-18 + i * 1.3 | 0),
  estado: pick(["Completada", "En progreso", "Abierta", "Completada", "En espera", "En progreso", "Cancelada", "Abierta"], i),
  prioridad: pick(["Media", "Alta", "Baja", "Urgente", "Media"], i), monto: 120000 + ((i * 97000) % 900000),
})).reverse();

export const equipos = Array.from({ length: 14 }, (_, i) => ({
  id: "e" + (i + 1), codigo: "EQ-" + (100 + i), nombre: pick(["Split 18.000 BTU", "Chiller 60 TR", "Tablero TGBT", "Cámara frigorífica", "Ascensor 8 pers.", "Switch 48p", "Bomba presurizadora"], i),
  categoria: pick(["Climatización", "Climatización", "Electricidad", "Refrigeración", "Ascensores", "Redes", "Plomería"], i), marca: pick(["Carrier", "Daikin", "Schneider", "Bitzer", "Otis", "Cisco", "Grundfos"], i),
  modelo: "M-" + (300 + i * 7), serie: "SN" + (982341 + i * 1311), cliente: pick(companies, i * 3), estado: pick(["Operativo", "Operativo", "En mantenimiento", "Fuera de servicio", "Operativo"], i),
}));

export const mantenimientos = equipos.map((e, i) => ({
  id: "m" + (i + 1), equipo: e.nombre + " · " + e.codigo, cliente: e.cliente, proximo: day(-3 + i * 3), ultimo: day(-60 + i * 2),
  frecuencia: pick(["Mensual", "Trimestral", "Semestral", "Anual"], i), tecnico: tecnicos[i % 9]!.nombre, estado: pick(["Programado", "Programado", "Vencido", "Realizado"], i),
}));

export const productos = [
  ["Filtro de aire universal", 340, 50, 35000], ["Gas refrigerante R410A 11kg", 12, 15, 890000], ["Capacitor 35µF", 85, 30, 42000],
  ["Cable UTP Cat6 (caja 305m)", 6, 5, 1450000], ["Disyuntor 2x40A", 22, 20, 160000], ["Termostato digital", 0, 8, 210000],
  ["Cinta aislante 20m", 410, 100, 8500], ["Conector RJ45 (x100)", 18, 10, 95000], ["Compresor rotativo 1.5HP", 3, 4, 2300000],
  ["Caño de cobre 1/4 (rollo)", 27, 10, 520000], ["Válvula de servicio", 54, 20, 38000], ["Sellador siliconado", 96, 40, 22000],
].map(([descripcion, stock, minimo, precio], i) => ({ id: "p" + (i + 1), codigo: "PR-" + (5000 + i * 3), descripcion, stock, minimo, precio, categoria: pick(["Repuestos", "Insumos", "Herramientas"], i) })) as any[];

export const proveedores = ["Refrigeración Total", "Eléctrica Asunción", "Distribuidora Frío Sur", "Redes & Datos SRL", "Ferretería Industrial", "Importadora Clima"].map((n, i) => ({
  id: "pv" + i, nombre: n, rubro: pick(["Refrigeración", "Electricidad", "Refrigeración", "Redes", "Ferretería", "Climatización"], i), contacto: pick(first, i + 4) + " " + pick(last, i), telefono: "+595 21 " + (600100 + i * 731), email: "ventas@" + n.toLowerCase().replace(/[^a-z]/g, "").slice(0, 10) + ".com.py", estado: i === 4 ? "Inactivo" : "Activo",
}));

export const sucursales = [
  { id: "b1", nombre: "Casa central", ciudad: "Asunción", direccion: "Av. Mcal. López 3420", responsable: "Lucía Benítez", empleados: 24, estado: "Activa" },
  { id: "b2", nombre: "Sucursal Este", ciudad: "Ciudad del Este", direccion: "Av. San Blas 1180", responsable: "Diego Ruiz", empleados: 11, estado: "Activa" },
  { id: "b3", nombre: "Sucursal Sur", ciudad: "Encarnación", direccion: "Calle Mcal. Estigarribia 455", responsable: "Camila Ortiz", empleados: 8, estado: "Activa" },
  { id: "b4", nombre: "Depósito Luque", ciudad: "Luque", direccion: "Ruta 2 km 14", responsable: "Javier Silva", empleados: 4, estado: "En apertura" },
];

export const usuarios = [
  ["Lucía Benítez", "Administrador"], ["Martín Gómez", "Supervisor"], ["Sofía Fernández", "Técnico"], ["Diego Ruiz", "Técnico"], ["Paula Medina", "Administrativo"], ["Ricardo Duarte", "Solo lectura"],
].map(([nombre, rol], i) => ({ id: "u" + i, nombre, email: String(nombre).split(" ")[0]!.toLowerCase() + "@gesnova.app", rol, ultimoAcceso: day(-i), estado: i === 5 ? "Suspendido" : "Activo" }));

export const actividades = Array.from({ length: 16 }, (_, i) => ({
  id: "a" + i, titulo: pick(["Visita técnica", "Llamada de seguimiento", "Envío de presupuesto", "Reunión con cliente", "Control de calidad", "Compra de repuestos"], i) + " — " + pick(companies, i * 2),
  responsable: tecnicos[i % 9]!.nombre, fecha: day(-4 + i), tipo: pick(["Visita", "Llamada", "Administrativo", "Reunión"], i), estado: pick(["Pendiente", "Completada", "Pendiente", "En curso"], i),
}));

export const monthly = ["May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov"].map((m, i) => ({ mes: m, servicios: [142, 158, 151, 176, 189, 204, 221][i], ingresos: [86, 94, 90, 108, 117, 129, 142][i], gastos: [52, 55, 58, 61, 63, 66, 70][i] }));

export const recentActivity = [
  { who: "Sofía Fernández", what: "completó la orden OT-2471", when: "hace 12 min", tone: "success" },
  { who: "Martín Gómez", what: "creó el cliente Torre Mirador", when: "hace 40 min", tone: "primary" },
  { who: "Sistema", what: "alerta: stock bajo de Termostato digital", when: "hace 1 h", tone: "warning" },
  { who: "Diego Ruiz", what: "reprogramó el mantenimiento EQ-104", when: "hace 3 h", tone: "teal" },
  { who: "Paula Medina", what: "emitió la factura #F-10928", when: "ayer", tone: "primary" },
];
