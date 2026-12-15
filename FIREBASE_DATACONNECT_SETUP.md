# 🔥 Setup Firebase Data Connect - Guía paso a paso

> **Obsoleto (15/12/2026): Firebase descartado.** Esta guía no aplica al proyecto: Firebase Data Connect, SQL Connect y Cloud SQL quedaron fuera, y el FortiGate de la red intercepta TLS en el puerto 3307. El destino de la base es PostgreSQL en Neon ([PENDIENTES.md](PENDIENTES.md)). No seguir estos pasos.

> **Descartado (04/12/2026).** Firebase Data Connect no es el camino elegido para la base. La decisión es Oracle en oracleapex.com, con APEX y ORDS: ver [docs/base-de-datos.md](docs/base-de-datos.md) y [docs/api.md](docs/api.md). Esta guía se conserva como historia y no hay que seguirla.

**Proyecto:** gesnova-9b2c2  
**Objetivo:** Cargar schema PostgreSQL y generar API REST automáticamente

---

## 📋 Pasos

### 1️⃣ Acceder a Data Connect

```
Link: https://console.firebase.google.com/project/gesnova-9b2c2/dataconnect
```

**En la consola deberías ver:**
```
Data Connect
  ├─ Instancias
  ├─ Conectores
  └─ Schema
```

---

### 2️⃣ Crear instancia PostgreSQL

**Si no tienes instancia aún:**

```
Data Connect → Instancias
  → "Crear instancia"
  → Seleccionar "PostgreSQL"
  → Nombre: "gesnova"
  → Región: Seleccionar la más cercana (ej: us-central1)
  → Crear
  → ⏳ Esperar 2-3 minutos (se provisiona)
```

**Si ya existe:** Ir al paso 3

---

### 3️⃣ Acceder al SQL Editor

```
Data Connect → Instancias → gesnova
  → SQL Editor (pestaña)
```

Deberías ver un editor en blanco con:
- Área de código (vacía)
- Botón "Ejecutar" (arriba)
- Botón "Guardar" o "Aplicar"

---

### 4️⃣ Cargar el schema

**En tu máquina local:**

```bash
# Leer el contenido del schema
cat database/gesnova_postgres.sql
```

**En Firebase SQL Editor:**

```
1. Copiar COMPLETO el contenido de: database/gesnova_postgres.sql
2. Pegar en el SQL Editor
3. Presionar "Ejecutar" (botón verde)
4. ⏳ Esperar a que termine
```

**Resultado esperado:**
```
✅ 16 tablas creadas
✅ 6 vistas creadas
✅ 28 índices creados
✅ 30 foreign keys
```

---

### 5️⃣ Verificar que cargó bien

**En Firebase Console:**

```
Data Connect → Instancias → gesnova → Schema
  → Deberías ver:
    ✅ empresas
    ✅ usuarios
    ✅ clientes
    ✅ ordenes_trabajo
    ✅ tecnicos
    ✅ equipos
    ✅ productos
    ✅ servicios
    ✅ mantenimientos
    ✅ [... más tablas]
```

Si ves todas las tablas: ✅ **Schema cargado correctamente**

---

### 6️⃣ Generar Conectores REST (automático)

**Firebase Data Connect genera automáticamente:**

```
Una vez cargado el schema:
  → Data Connect → Conectores
  → Los conectores REST ya están auto-generados
  → Deberías ver operaciones CRUD:
    ✅ GetClientes (GET /api/clientes)
    ✅ CreateCliente (POST /api/clientes)
    ✅ UpdateCliente (PUT /api/clientes/:id)
    ✅ DeleteCliente (DELETE /api/clientes/:id)
    ... [igual para todas las tablas]
```

---

## 🔐 URLs de API

**Una vez generados los conectores:**

```
GET  https://[tu-proyecto].firebaseapp.com/api/clientes
POST https://[tu-proyecto].firebaseapp.com/api/clientes
PUT  https://[tu-proyecto].firebaseapp.com/api/clientes/:id
DELETE https://[tu-proyecto].firebaseapp.com/api/clientes/:id

Mismo para: usuarios, órdenes, técnicos, equipos, etc.
```

---

## 🚨 Si algo sale mal

### Error: "Syntax error en SQL"
```
Solución:
1. Revisar que pegaste TODO el archivo (no se cortó)
2. Verificar encoding UTF-8
3. Intentar nuevamente
```

### Error: "No tienes instancia PostgreSQL"
```
Solución:
1. Crear una nueva instancia (paso 2)
2. Esperar a que se provisione
3. Luego ejecutar el SQL
```

### Error: "Foreign key constraint failed"
```
Solución:
1. El script ya maneja esto (corre en transacción)
2. Si falla, revisar que no hay datos previos
3. Intentar limpiar y ejecutar nuevamente
```

---

## ✅ Checklist

- [ ] Accediste a https://console.firebase.google.com/project/gesnova-9b2c2/dataconnect
- [ ] Tienes una instancia PostgreSQL (o la creaste)
- [ ] Accediste al SQL Editor
- [ ] Copiaste TODO el contenido de database/gesnova_postgres.sql
- [ ] Pegaste en el SQL Editor
- [ ] Presionaste "Ejecutar"
- [ ] ✅ Script completó sin errores
- [ ] Verificaste que ves 16 tablas en Schema
- [ ] Viste que se generaron conectores REST

---

## 🎯 Próximo paso

Una vez que el schema esté cargado:

1. **Integración en TanStack Start**
   - Crear `/src/lib/dataconnect.ts`
   - Configurar cliente Firebase Data Connect
   - Usar endpoints REST con Axios + React Query

2. **Reemplazar mock.ts**
   - Cambiar `src/data/mock.ts` por queries reales

3. **Auth integrada**
   - Usar Firebase Auth para tokens
   - Pasar tokens en headers de API

---

## 📞 Si necesitas ayuda

- Envía screenshot del error
- Dime en qué paso te quedaste
- Vamos paso a paso

**¿Ya lo hiciste o necesitas que te guíe?** 🚀
