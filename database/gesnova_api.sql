-- GESNOVA - API REST en ORDS (paquetes PL/SQL + modulo gesnova.api)
--
-- Requisito: haber ejecutado antes gesnova_oracle.sql (tablas, vistas y datos semilla).
-- Ejecutar en APEX: SQL Workshop > SQL Scripts > Upload > Run (Ejecutar).
-- Se puede reejecutar: los paquetes se reemplazan y el modulo ORDS se vuelve a definir completo.
-- Si termina bien, la ultima consulta debe mostrar: 32 objetos validos, 0 invalidos y 78 endpoints
-- (DBMS_CRYPTO_DIRECTO se explica al final del script).
--
-- ===== Uso =====
--
-- URL base:  https://oracleapex.com/ords/gesnova/api/
-- Sesion:    POST auth/login devuelve un token. Todos los demas pedidos lo envian en el header
--            X-Gesnova-Token: <token>
-- Cuerpos:   JSON con las claves en minuscula, como las devuelve la API. En PUT solo se modifican
--            las claves enviadas; una clave con null o "" deja el campo vacio.
--            Fechas como "AAAA-MM-DD"; numeros como numeros JSON.
-- Errores:   {"error": "mensaje"} con 400 (dato invalido), 401 (sin sesion), 403 (sin permiso),
--            404 (no existe), 409 (duplicado o con registros asociados), 429 (otro pedido en curso
--            sobre el mismo usuario) o 500. Fechas con hora: AAAA-MM-DDTHH:MI:SS+HH:MM.
-- Referencia completa: docs/api.md
--
-- Primer ingreso del administrador (el usuario semilla "admin" no tiene clave). En SQL Commands:
--   BEGIN PKG_AUTH.CLAVE_INICIAL('admin'); END;
-- Muestra una contrasena provisoria valida por 24 horas. Al ingresar con ella, la API exige
-- definir la definitiva (POST auth/clave) antes de habilitar el resto.
--
-- ===== Endpoints =====
--
-- Autenticacion
--   POST   auth/login              {usuario, clave, recordar}  -> {token, vence_en, usuario}
--   POST   auth/registro           {empresa, ruc, moneda, zona_horaria, nombre, username, email, clave, recordar}
--                                  sin token: crea la empresa y su Administrador; inicia sesion (201, como login)
--   POST   auth/logout
--   GET    auth/yo                 perfil del usuario de la sesion
--   POST   auth/clave              {actual, nueva}  (cierra las demas sesiones; 5 errores bloquean)
--
-- CRUD (GET lista, POST crea, GET/PUT/DELETE :id) sobre:
--   sucursales, tecnicos, clientes, proveedores, servicios, equipos, ordenes, mantenimientos,
--   productos, actividades, gastos, usuarios, notificaciones
--   POST   usuarios/:id/provisoria restablece: provisoria nueva, anula la clave y cierra sesiones (admin)
--
-- Consultas y configuracion
--   GET    roles, categorias       catalogos globales (solo lectura)
--   GET    empresa / PUT empresa   datos de la empresa de la sesion (PUT: solo administrador)
--   GET    bitacora                ultimas 50 acciones
--   GET    reportes/calendario     parametros desde y hasta (AAAA-MM-DD); por defecto, el mes actual
--   GET    reportes/resumen        parametro meses (por defecto 12): servicios, ingresos y gastos
--
-- ===== Reglas =====
--
-- Empresa: se toma siempre de la sesion; cada consulta filtra por EMPRESA_ID y las referencias
--          (cliente, tecnico, equipo, usuario) se validan contra la misma empresa.
-- Roles:   modifican datos Administrador, Supervisor, Tecnico y Administrativo (lista blanca en
--          PKG_API.SESION); cualquier otro rol, como "Solo lectura", solo consulta. Usuarios y datos
--          de la empresa solo los modifica un "Administrador". Marcar una notificacion como leida
--          lo puede hacer cualquier rol.
-- Login:   5 intentos fallidos bloquean 15 minutos; sesion de 8 horas, o 30 dias con "recordar".
--          Ingresar con la definitiva anula la provisoria pendiente. La cuenta suspendida se informa
--          solo si la contrasena es correcta.
--
-- Diferencias con MANUAL_USUARIO.md, por limites de oracleapex.com:
-- - Hash de contrasena: SHA-256 con sal y 5000 iteraciones (STANDARD_HASH), no Argon2id ni bcrypt,
--   que Oracle no trae.
-- - El token viaja en un header y no en una cookie HttpOnly: el sitio y ORDS estan en dominios
--   distintos y el navegador no enviaria la cookie.
-- - No se envian correos: la contrasena provisoria se devuelve al administrador para que la entregue.
--   "Olvide mi contrasena" queda pendiente hasta tener un servicio de correo.

-- ===================================================================================
-- PKG_API: sesion, lectura del JSON recibido, respuestas y errores
-- ===================================================================================

CREATE OR REPLACE PACKAGE PKG_API AS
  -- Datos de la sesion del pedido actual; los completa SESION.
  FUNCTION EMPRESA RETURN NUMBER;
  FUNCTION USUARIO RETURN NUMBER;
  FUNCTION ROL RETURN VARCHAR2;
  FUNCTION HASH_SESION RETURN VARCHAR2;

  -- p_nivel: 'clave' (permite sesion con contrasena provisoria), 'leer', 'escribir' o 'admin'.
  PROCEDURE SESION(p_token VARCHAR2, p_nivel VARCHAR2 DEFAULT 'leer');
  PROCEDURE FALLAR(p_status PLS_INTEGER, p_mensaje VARCHAR2);
  -- Verifica que el id pertenezca a la empresa de la sesion: USUARIOS, CLIENTES, TECNICOS o EQUIPOS.
  PROCEDURE PROPIO(p_tabla VARCHAR2, p_id NUMBER);

  FUNCTION SHA256(p_texto VARCHAR2) RETURN VARCHAR2;
  FUNCTION ALEATORIO RETURN VARCHAR2;

  FUNCTION CUERPO(p_body BLOB) RETURN JSON_OBJECT_T;
  FUNCTION TXT(j JSON_OBJECT_T, p_clave VARCHAR2, p_actual VARCHAR2 DEFAULT NULL) RETURN VARCHAR2;
  FUNCTION NUM(j JSON_OBJECT_T, p_clave VARCHAR2, p_actual NUMBER DEFAULT NULL) RETURN NUMBER;
  FUNCTION FEC(j JSON_OBJECT_T, p_clave VARCHAR2, p_actual DATE DEFAULT NULL) RETURN DATE;

  FUNCTION PRIMERO(p_lista CLOB) RETURN CLOB;
  PROCEDURE RESPONDER(p_status PLS_INTEGER, p_json CLOB);
  PROCEDURE LISTA(p_lista CLOB);
  PROCEDURE UNO(p_lista CLOB, p_status PLS_INTEGER DEFAULT 200);
  PROCEDURE ERROR_HTTP;
  PROCEDURE REGISTRAR(p_texto VARCHAR2, p_tono VARCHAR2 DEFAULT 'primary');
END PKG_API;
/

CREATE OR REPLACE PACKAGE BODY PKG_API AS
  g_empresa     NUMBER;
  g_usuario     NUMBER;
  g_rol         VARCHAR2(40);
  g_hash_sesion VARCHAR2(64);

  -- Fallan sin sesion validada: un handler que olvide llamar a SESION no hereda la empresa de otro pedido.
  FUNCTION EMPRESA RETURN NUMBER IS
  BEGIN
    IF g_empresa IS NULL THEN RAISE_APPLICATION_ERROR(-20401, 'Sesión no iniciada'); END IF;
    RETURN g_empresa;
  END;
  FUNCTION USUARIO RETURN NUMBER IS
  BEGIN
    IF g_usuario IS NULL THEN RAISE_APPLICATION_ERROR(-20401, 'Sesión no iniciada'); END IF;
    RETURN g_usuario;
  END;
  FUNCTION ROL RETURN VARCHAR2 IS BEGIN RETURN g_rol; END;
  FUNCTION HASH_SESION RETURN VARCHAR2 IS BEGIN RETURN g_hash_sesion; END;

  PROCEDURE FALLAR(p_status PLS_INTEGER, p_mensaje VARCHAR2) IS
  BEGIN
    RAISE_APPLICATION_ERROR(-20000 - p_status, p_mensaje);
  END;

  FUNCTION SHA256(p_texto VARCHAR2) RETURN VARCHAR2 IS
    l VARCHAR2(64);
  BEGIN
    SELECT LOWER(RAWTOHEX(STANDARD_HASH(p_texto, 'SHA256'))) INTO l FROM DUAL;
    RETURN l;
  END;

  -- 32 bytes en hexadecimal. Usa DBMS_CRYPTO si el esquema tiene permiso; si no, mezcla fuentes con SHA-256.
  FUNCTION ALEATORIO RETURN VARCHAR2 IS
    l VARCHAR2(64);
  BEGIN
    BEGIN
      EXECUTE IMMEDIATE 'BEGIN :r := RAWTOHEX(DBMS_CRYPTO.RANDOMBYTES(32)); END;' USING OUT l;
    EXCEPTION WHEN OTHERS THEN
      l := SHA256(DBMS_RANDOM.STRING('P', 64) || SYS_GUID() || TO_CHAR(SYSTIMESTAMP, 'YYYYMMDDHH24MISSFF9'));
    END;
    RETURN LOWER(l);
  END;

  PROCEDURE SESION(p_token VARCHAR2, p_nivel VARCHAR2 DEFAULT 'leer') IS
    l_hash      VARCHAR2(64);
    l_empresa   NUMBER;
    l_usuario   NUMBER;
    l_rol       ROLES.NOMBRE%TYPE;
    l_estado    USUARIOS.ESTADO%TYPE;
    l_sin_clave NUMBER;
  BEGIN
    g_empresa := NULL; g_usuario := NULL; g_rol := NULL; g_hash_sesion := NULL;
    IF p_token IS NULL THEN
      FALLAR(401, 'Sesión no iniciada');
    END IF;
    l_hash := SHA256(p_token);
    BEGIN
      SELECT u.USUARIO_ID, u.EMPRESA_ID, r.NOMBRE, u.ESTADO, NVL2(u.PASSWORD_HASH, 0, 1)
        INTO l_usuario, l_empresa, l_rol, l_estado, l_sin_clave
        FROM SESIONES s
        JOIN USUARIOS u ON u.USUARIO_ID = s.USUARIO_ID
        JOIN ROLES r ON r.ROL_ID = u.ROL_ID
       WHERE s.TOKEN_HASH = l_hash
         AND s.VENCE_EN > SYSTIMESTAMP;
    EXCEPTION WHEN NO_DATA_FOUND THEN
      FALLAR(401, 'Sesión vencida o inválida');
    END;
    IF l_estado <> 'Activo' THEN
      FALLAR(401, 'Cuenta suspendida');
    END IF;
    IF l_sin_clave = 1 AND p_nivel <> 'clave' THEN
      FALLAR(403, 'Tenés que definir tu contraseña antes de continuar');
    END IF;
    -- Lista blanca: un rol nuevo no obtiene permiso de escritura hasta agregarlo aca.
    IF p_nivel = 'escribir' AND l_rol NOT IN ('Administrador', 'Supervisor', 'Técnico', 'Administrativo') THEN
      FALLAR(403, 'Tu rol no permite modificar datos');
    END IF;
    IF p_nivel = 'admin' AND l_rol <> 'Administrador' THEN
      FALLAR(403, 'Solo un administrador puede hacer esto');
    END IF;
    g_empresa := l_empresa; g_usuario := l_usuario; g_rol := l_rol; g_hash_sesion := l_hash;
  END;

  PROCEDURE PROPIO(p_tabla VARCHAR2, p_id NUMBER) IS
    n PLS_INTEGER;
  BEGIN
    IF p_id IS NULL THEN
      RETURN;
    END IF;
    CASE p_tabla
      WHEN 'USUARIOS' THEN SELECT COUNT(*) INTO n FROM USUARIOS WHERE USUARIO_ID = p_id AND EMPRESA_ID = g_empresa;
      WHEN 'CLIENTES' THEN SELECT COUNT(*) INTO n FROM CLIENTES WHERE CLIENTE_ID = p_id AND EMPRESA_ID = g_empresa;
      WHEN 'TECNICOS' THEN SELECT COUNT(*) INTO n FROM TECNICOS WHERE TECNICO_ID = p_id AND EMPRESA_ID = g_empresa;
      WHEN 'EQUIPOS'  THEN SELECT COUNT(*) INTO n FROM EQUIPOS  WHERE EQUIPO_ID  = p_id AND EMPRESA_ID = g_empresa;
    END CASE;
    IF n = 0 THEN
      FALLAR(400, 'No existe en ' || LOWER(p_tabla) || ' el id ' || p_id);
    END IF;
  END;

  FUNCTION CUERPO(p_body BLOB) RETURN JSON_OBJECT_T IS
  BEGIN
    IF p_body IS NULL OR DBMS_LOB.GETLENGTH(p_body) = 0 THEN
      FALLAR(400, 'Falta el cuerpo JSON');
    END IF;
    RETURN JSON_OBJECT_T.PARSE(p_body);
  END;

  FUNCTION TXT(j JSON_OBJECT_T, p_clave VARCHAR2, p_actual VARCHAR2 DEFAULT NULL) RETURN VARCHAR2 IS
  BEGIN
    IF NOT j.has(p_clave) THEN
      RETURN p_actual;
    END IF;
    RETURN TRIM(j.get_string(p_clave));
  END;

  FUNCTION NUM(j JSON_OBJECT_T, p_clave VARCHAR2, p_actual NUMBER DEFAULT NULL) RETURN NUMBER IS
    e JSON_ELEMENT_T;
  BEGIN
    IF NOT j.has(p_clave) THEN
      RETURN p_actual;
    END IF;
    e := j.get(p_clave);
    IF e.is_null THEN
      RETURN NULL;
    ELSIF e.is_number THEN
      RETURN j.get_number(p_clave);
    ELSIF e.is_string AND TRIM(j.get_string(p_clave)) IS NULL THEN
      RETURN NULL;
    END IF;
    FALLAR(400, 'El campo ' || p_clave || ' debe ser un número');
  END;

  FUNCTION FEC(j JSON_OBJECT_T, p_clave VARCHAR2, p_actual DATE DEFAULT NULL) RETURN DATE IS
    s VARCHAR2(4000);
  BEGIN
    IF NOT j.has(p_clave) THEN
      RETURN p_actual;
    END IF;
    s := TRIM(j.get_string(p_clave));
    IF s IS NULL THEN
      RETURN NULL;
    END IF;
    BEGIN
      RETURN TO_DATE(SUBSTR(s, 1, 10), 'FXYYYY-MM-DD');
    EXCEPTION WHEN OTHERS THEN
      FALLAR(400, 'El campo ' || p_clave || ' debe ser una fecha AAAA-MM-DD');
    END;
  END;

  FUNCTION PRIMERO(p_lista CLOB) RETURN CLOB IS
    a JSON_ARRAY_T;
    e JSON_ELEMENT_T;
  BEGIN
    IF p_lista IS NULL THEN
      FALLAR(404, 'Registro no encontrado');
    END IF;
    a := JSON_ARRAY_T.PARSE(p_lista);
    e := a.get(0);
    RETURN e.to_clob;
  END;

  PROCEDURE RESPONDER(p_status PLS_INTEGER, p_json CLOB) IS
    i PLS_INTEGER := 1;
    n PLS_INTEGER := NVL(DBMS_LOB.GETLENGTH(p_json), 0);
  BEGIN
    OWA_UTIL.STATUS_LINE(p_status, NULL, FALSE);
    OWA_UTIL.MIME_HEADER('application/json', FALSE, 'UTF-8');
    OWA_UTIL.HTTP_HEADER_CLOSE;
    WHILE i <= n LOOP
      HTP.PRN(DBMS_LOB.SUBSTR(p_json, 8000, i));
      i := i + 8000;
    END LOOP;
  END;

  PROCEDURE LISTA(p_lista CLOB) IS
  BEGIN
    RESPONDER(200, NVL(p_lista, TO_CLOB('[]')));
  END;

  PROCEDURE UNO(p_lista CLOB, p_status PLS_INTEGER DEFAULT 200) IS
  BEGIN
    RESPONDER(p_status, PRIMERO(p_lista));
  END;

  -- Se llama desde el EXCEPTION de cada handler ORDS: deshace y traduce el error a HTTP.
  PROCEDURE ERROR_HTTP IS
    c   NUMBER := SQLCODE;
    m   VARCHAR2(4000) := SQLERRM;
    st  PLS_INTEGER := 400;
    msg VARCHAR2(4000);
    o   JSON_OBJECT_T := JSON_OBJECT_T();
    FUNCTION restriccion RETURN VARCHAR2 IS
      l VARCHAR2(130) := REGEXP_SUBSTR(m, '\(\w+\.(\w+)\)', 1, 1, NULL, 1);
    BEGIN
      RETURN CASE WHEN l IS NOT NULL THEN ' (' || l || ')' END;
    END;
  BEGIN
    ROLLBACK;
    HTP.INIT;
    IF c BETWEEN -20999 AND -20000 THEN
      st := -c - 20000;
      msg := SUBSTR(m, 12);
      IF st NOT IN (400, 401, 403, 404, 409) THEN
        st := 400;
      END IF;
    ELSIF c = 100 THEN
      st := 404; msg := 'Registro no encontrado';
    ELSIF c = -54 THEN
      st := 429; msg := 'Hay otro pedido en curso sobre este registro. Probá de nuevo en unos segundos.';
    ELSIF c = -1 THEN
      st := 409; msg := 'Ya existe un registro con ese valor' || restriccion;
    ELSIF c = -2292 THEN
      st := 409; msg := 'No se puede eliminar: tiene registros asociados' || restriccion;
    ELSIF c = -2291 THEN
      msg := 'La referencia no existe' || restriccion;
    ELSIF c = -2290 THEN
      msg := 'Valor no permitido' || restriccion;
    ELSIF c IN (-1400, -1407) THEN
      msg := 'Falta un dato obligatorio: ' || LOWER(REGEXP_SUBSTR(m, '"(\w+)"\)', 1, 1, NULL, 1));
    ELSIF c IN (-1438, -12899, -6502, -1722, -1830, -1839, -1840, -1841, -1843, -1847, -1858, -1861) THEN
      msg := 'Valor inválido: revisá números, fechas (AAAA-MM-DD) y largos de texto';
    ELSIF c BETWEEN -40799 AND -40400 THEN
      msg := 'JSON inválido';
    ELSE
      st := 500; msg := 'Error interno (ORA-' || LPAD(-c, 5, '0') || ')';
    END IF;
    o.put('error', msg);
    RESPONDER(st, o.to_clob);
  END;

  PROCEDURE REGISTRAR(p_texto VARCHAR2, p_tono VARCHAR2 DEFAULT 'primary') IS
  BEGIN
    INSERT INTO BITACORA (EMPRESA_ID, USUARIO_ID, DESCRIPCION, TONO)
    VALUES (g_empresa, g_usuario, SUBSTR(p_texto, 1, 300), p_tono);
  END;
END PKG_API;
/

-- ===================================================================================
-- PKG_AUTH: login, sesiones y contrasenas
-- ===================================================================================

CREATE OR REPLACE PACKAGE PKG_AUTH AS
  PROCEDURE LOGIN(p_body BLOB);
  -- Autoregistro sin token: crea la empresa y su primer Administrador, e inicia la sesion (201).
  PROCEDURE REGISTRO(p_body BLOB);
  PROCEDURE LOGOUT(p_token VARCHAR2);
  PROCEDURE YO(p_token VARCHAR2);
  PROCEDURE CAMBIAR_CLAVE(p_token VARCHAR2, p_body BLOB);

  FUNCTION HASH_CLAVE(p_clave VARCHAR2) RETURN VARCHAR2;
  -- Genera y guarda una contrasena provisoria (24 h); devuelve el texto en claro para entregarlo.
  FUNCTION NUEVA_PROVISORIA(p_usuario_id NUMBER) RETURN VARCHAR2;
  -- Para ejecutar a mano en SQL Commands: muestra una provisoria para el usuario o correo indicado.
  PROCEDURE CLAVE_INICIAL(p_usuario VARCHAR2);
END PKG_AUTH;
/

CREATE OR REPLACE PACKAGE BODY PKG_AUTH AS
  c_iteraciones CONSTANT PLS_INTEGER := 5000;
  c_error_login CONSTANT VARCHAR2(60) := 'Usuario o contraseña incorrectos';
  -- Se verifica contra este hash cuando la cuenta no existe, para responder en el mismo tiempo.
  c_hash_falso  CONSTANT VARCHAR2(120) := 'sha256$5000$00000000000000000000000000000000$0000000000000000000000000000000000000000000000000000000000000000';

  FUNCTION DERIVAR(p_clave VARCHAR2, p_sal VARCHAR2, p_iteraciones PLS_INTEGER) RETURN VARCHAR2 IS
    h VARCHAR2(64);
  BEGIN
    h := PKG_API.SHA256(p_sal || p_clave);
    FOR i IN 2 .. p_iteraciones LOOP
      h := PKG_API.SHA256(h || p_sal || p_clave);
    END LOOP;
    RETURN h;
  END;

  FUNCTION HASH_CLAVE(p_clave VARCHAR2) RETURN VARCHAR2 IS
    l_sal VARCHAR2(32) := SUBSTR(PKG_API.ALEATORIO, 1, 32);
  BEGIN
    RETURN 'sha256$' || c_iteraciones || '$' || l_sal || '$' || DERIVAR(p_clave, l_sal, c_iteraciones);
  END;

  FUNCTION VERIFICAR(p_clave VARCHAR2, p_hash VARCHAR2) RETURN BOOLEAN IS
  BEGIN
    RETURN DERIVAR(p_clave,
                   REGEXP_SUBSTR(p_hash, '[^$]+', 1, 3),
                   TO_NUMBER(REGEXP_SUBSTR(p_hash, '[^$]+', 1, 2))) = REGEXP_SUBSTR(p_hash, '[^$]+', 1, 4);
  END;

  FUNCTION PERFIL(p_usuario NUMBER) RETURN CLOB IS
    l CLOB;
  BEGIN
    SELECT JSON_OBJECT(
             'id' VALUE u.USUARIO_ID, 'nombre' VALUE u.NOMBRE, 'username' VALUE u.USERNAME, 'email' VALUE u.EMAIL,
             'rol' VALUE r.NOMBRE, 'empresa_id' VALUE e.EMPRESA_ID, 'empresa' VALUE e.NOMBRE_COMERCIAL,
             'cambiar_clave' VALUE CASE WHEN u.PASSWORD_HASH IS NULL THEN 'true' ELSE 'false' END FORMAT JSON
             RETURNING CLOB)
      INTO l
      FROM USUARIOS u
      JOIN ROLES r ON r.ROL_ID = u.ROL_ID
      JOIN EMPRESAS e ON e.EMPRESA_ID = u.EMPRESA_ID
     WHERE u.USUARIO_ID = p_usuario;
    RETURN l;
  END;

  -- Reglas de una contrasena definitiva (CAMBIAR_CLAVE y REGISTRO).
  PROCEDURE VALIDAR_CLAVE_NUEVA(p_clave VARCHAR2) IS
  BEGIN
    IF p_clave IS NULL OR LENGTH(p_clave) NOT BETWEEN 8 AND 100
       OR NOT REGEXP_LIKE(p_clave, '[[:alpha:]]') OR NOT REGEXP_LIKE(p_clave, '[[:digit:]]') THEN
      PKG_API.FALLAR(400, 'La contraseña nueva debe tener entre 8 y 100 caracteres, con letras y números');
    END IF;
  END;

  -- Crea la sesion del usuario (sin COMMIT: lo hace quien llama) y devuelve {token, vence_en, usuario}.
  FUNCTION EMITIR_SESION(p_usuario NUMBER, p_recordar BOOLEAN) RETURN CLOB IS
    l_token VARCHAR2(64);
    l_vence TIMESTAMP WITH TIME ZONE;
    o       JSON_OBJECT_T := JSON_OBJECT_T();
  BEGIN
    DELETE FROM SESIONES WHERE VENCE_EN < SYSTIMESTAMP;
    l_token := PKG_API.ALEATORIO;
    IF p_recordar THEN
      l_vence := SYSTIMESTAMP + NUMTODSINTERVAL(30, 'DAY');
    ELSE
      l_vence := SYSTIMESTAMP + NUMTODSINTERVAL(8, 'HOUR');
    END IF;
    INSERT INTO SESIONES (USUARIO_ID, TOKEN_HASH, VENCE_EN) VALUES (p_usuario, PKG_API.SHA256(l_token), l_vence);
    o.put('token', l_token);
    o.put('vence_en', TO_CHAR(l_vence, 'YYYY-MM-DD"T"HH24:MI:SSTZH:TZM'));
    o.put('usuario', JSON_OBJECT_T(PERFIL(p_usuario)));
    RETURN o.to_clob;
  END;

  FUNCTION NUEVA_PROVISORIA(p_usuario_id NUMBER) RETURN VARCHAR2 IS
    l_clave VARCHAR2(12) := SUBSTR(PKG_API.ALEATORIO, 1, 12);
    l_hash  VARCHAR2(255) := HASH_CLAVE(l_clave);
  BEGIN
    UPDATE USUARIOS
       SET PROVISORIA_HASH = l_hash, PROVISORIA_VENCE_EN = SYSTIMESTAMP + INTERVAL '24' HOUR,
           INTENTOS_FALLIDOS = 0, BLOQUEADO_HASTA = NULL
     WHERE USUARIO_ID = p_usuario_id;
    RETURN l_clave;
  END;

  PROCEDURE LOGIN(p_body BLOB) IS
    j        JSON_OBJECT_T := PKG_API.CUERPO(p_body);
    l_ident  VARCHAR2(4000) := LOWER(PKG_API.TXT(j, 'usuario'));
    l_clave  VARCHAR2(4000) := j.get_string('clave');
    u        USUARIOS%ROWTYPE;
    l_def    BOOLEAN := FALSE;
    l_prov   BOOLEAN := FALSE;
    l_resp   CLOB;
  BEGIN
    IF l_ident IS NULL OR l_clave IS NULL THEN
      PKG_API.FALLAR(400, 'Ingresá usuario y contraseña');
    END IF;
    IF LENGTH(l_clave) > 100 THEN
      PKG_API.FALLAR(401, c_error_login);
    END IF;
    BEGIN
      SELECT * INTO u
        FROM USUARIOS
       WHERE (INSTR(l_ident, '@') > 0 AND LOWER(EMAIL) = l_ident)
          OR (INSTR(l_ident, '@') = 0 AND LOWER(USERNAME) = l_ident)
         FOR UPDATE NOWAIT;
    EXCEPTION WHEN NO_DATA_FOUND THEN
      l_def := VERIFICAR(l_clave, c_hash_falso);
      PKG_API.FALLAR(401, c_error_login);
    END;

    IF u.BLOQUEADO_HASTA > SYSTIMESTAMP THEN
      PKG_API.FALLAR(401, 'Ingreso bloqueado por 5 intentos fallidos. Probá de nuevo en 15 minutos.');
    END IF;

    -- Siempre se calcula al menos un hash, para no revelar por el tiempo de respuesta si la cuenta tiene clave.
    l_def := VERIFICAR(l_clave, NVL(u.PASSWORD_HASH, c_hash_falso)) AND u.PASSWORD_HASH IS NOT NULL;
    l_prov := NOT l_def AND u.PROVISORIA_HASH IS NOT NULL AND u.PROVISORIA_VENCE_EN > SYSTIMESTAMP
              AND VERIFICAR(l_clave, u.PROVISORIA_HASH);

    IF NOT (l_def OR l_prov) THEN
      IF u.INTENTOS_FALLIDOS + 1 >= 5 THEN
        UPDATE USUARIOS SET INTENTOS_FALLIDOS = 0, BLOQUEADO_HASTA = SYSTIMESTAMP + INTERVAL '15' MINUTE
         WHERE USUARIO_ID = u.USUARIO_ID;
      ELSE
        UPDATE USUARIOS SET INTENTOS_FALLIDOS = INTENTOS_FALLIDOS + 1 WHERE USUARIO_ID = u.USUARIO_ID;
      END IF;
      COMMIT;
      PKG_API.FALLAR(401, c_error_login);
    END IF;

    -- El estado se informa solo a quien demostro conocer la clave.
    IF u.ESTADO = 'Suspendido' THEN
      PKG_API.FALLAR(403, 'Tu cuenta está suspendida. Comunicate con el administrador de tu empresa.');
    END IF;

    -- Ingresar con la provisoria anula la definitiva anterior: la sesion queda limitada hasta definir una nueva.
    -- Ingresar con la definitiva anula la provisoria pendiente, para que no quede vigente si se filtro.
    IF l_prov THEN
      u.PASSWORD_HASH := NULL;
    ELSE
      u.PROVISORIA_HASH := NULL;
      u.PROVISORIA_VENCE_EN := NULL;
    END IF;
    UPDATE USUARIOS
       SET INTENTOS_FALLIDOS = 0, BLOQUEADO_HASTA = NULL, ULTIMO_ACCESO = SYSTIMESTAMP, PASSWORD_HASH = u.PASSWORD_HASH,
           PROVISORIA_HASH = u.PROVISORIA_HASH, PROVISORIA_VENCE_EN = u.PROVISORIA_VENCE_EN
     WHERE USUARIO_ID = u.USUARIO_ID;

    l_resp := EMITIR_SESION(u.USUARIO_ID, j.get_boolean('recordar'));
    COMMIT;
    PKG_API.RESPONDER(200, l_resp);
  END;

  PROCEDURE REGISTRO(p_body BLOB) IS
    j         JSON_OBJECT_T := PKG_API.CUERPO(p_body);
    l_empresa VARCHAR2(4000) := PKG_API.TXT(j, 'empresa');
    l_ruc     VARCHAR2(4000) := PKG_API.TXT(j, 'ruc');
    l_moneda  VARCHAR2(4000) := UPPER(NVL(PKG_API.TXT(j, 'moneda'), 'PYG'));
    l_zona    VARCHAR2(4000) := NVL(PKG_API.TXT(j, 'zona_horaria'), 'America/Asuncion');
    l_nombre  VARCHAR2(4000) := PKG_API.TXT(j, 'nombre');
    l_user    VARCHAR2(4000) := PKG_API.TXT(j, 'username');
    l_email   VARCHAR2(4000) := PKG_API.TXT(j, 'email');
    l_clave   VARCHAR2(4000) := CASE WHEN j.has('clave') THEN j.get_string('clave') END;
    l_recordar BOOLEAN := j.has('recordar') AND NVL(j.get_boolean('recordar'), FALSE);
    l_rol     NUMBER;
    l_emp_id  NUMBER;
    l_usr_id  NUMBER;
    n         PLS_INTEGER;
    l_resp    CLOB;
  BEGIN
    IF l_empresa IS NULL THEN PKG_API.FALLAR(400, 'Ingresá el nombre de la empresa'); END IF;
    IF LENGTH(l_empresa) > 150 THEN PKG_API.FALLAR(400, 'El nombre de la empresa admite hasta 150 caracteres'); END IF;
    IF LENGTH(l_ruc) > 30 THEN PKG_API.FALLAR(400, 'El RUC admite hasta 30 caracteres'); END IF;
    IF l_moneda NOT IN ('PYG', 'USD', 'ARS') THEN
      PKG_API.FALLAR(400, 'Moneda no permitida: usá PYG, USD o ARS');
    END IF;
    IF l_zona NOT IN ('America/Asuncion', 'America/Argentina/Buenos_Aires', 'America/Sao_Paulo') THEN
      PKG_API.FALLAR(400, 'Zona horaria no permitida: usá America/Asuncion, America/Argentina/Buenos_Aires o America/Sao_Paulo');
    END IF;
    IF l_nombre IS NULL THEN PKG_API.FALLAR(400, 'Ingresá tu nombre'); END IF;
    IF LENGTH(l_nombre) > 150 THEN PKG_API.FALLAR(400, 'Tu nombre admite hasta 150 caracteres'); END IF;
    IF l_user IS NULL THEN PKG_API.FALLAR(400, 'Ingresá un nombre de usuario'); END IF;
    IF LENGTH(l_user) NOT BETWEEN 3 AND 50 OR REGEXP_LIKE(l_user, '[[:space:]@]') THEN
      PKG_API.FALLAR(400, 'El usuario debe tener entre 3 y 50 caracteres, sin espacios ni @');
    END IF;
    IF l_email IS NULL THEN PKG_API.FALLAR(400, 'Ingresá tu correo'); END IF;
    IF LENGTH(l_email) > 150 OR NOT REGEXP_LIKE(l_email, '^[^@[:space:]]+@[^@[:space:]]+$') THEN
      PKG_API.FALLAR(400, 'Ingresá un correo válido (hasta 150 caracteres)');
    END IF;
    IF l_clave IS NULL THEN PKG_API.FALLAR(400, 'Ingresá una contraseña'); END IF;
    VALIDAR_CLAVE_NUEVA(l_clave);

    -- Unicidad global (el login busca por usuario o correo en todo el sistema). La concurrencia la cubre ERROR_HTTP (ORA-00001).
    IF l_ruc IS NOT NULL THEN
      SELECT COUNT(*) INTO n FROM EMPRESAS WHERE RUC = l_ruc;
      IF n > 0 THEN PKG_API.FALLAR(409, 'Ya existe una empresa con ese RUC'); END IF;
    END IF;
    SELECT COUNT(*) INTO n FROM USUARIOS WHERE LOWER(USERNAME) = LOWER(l_user);
    IF n > 0 THEN PKG_API.FALLAR(409, 'Ese nombre de usuario ya está en uso'); END IF;
    SELECT COUNT(*) INTO n FROM USUARIOS WHERE LOWER(EMAIL) = LOWER(l_email);
    IF n > 0 THEN PKG_API.FALLAR(409, 'Ya existe una cuenta con ese correo'); END IF;

    SELECT ROL_ID INTO l_rol FROM ROLES WHERE NOMBRE = 'Administrador';
    INSERT INTO EMPRESAS (NOMBRE_COMERCIAL, RUC, MONEDA, ZONA_HORARIA)
    VALUES (l_empresa, l_ruc, l_moneda, l_zona)
    RETURNING EMPRESA_ID INTO l_emp_id;
    INSERT INTO USUARIOS (EMPRESA_ID, ROL_ID, NOMBRE, USERNAME, EMAIL, PASSWORD_HASH, ESTADO)
    VALUES (l_emp_id, l_rol, l_nombre, l_user, l_email, HASH_CLAVE(l_clave), 'Activo')
    RETURNING USUARIO_ID INTO l_usr_id;
    -- Insert directo: PKG_API.REGISTRAR depende de los globales que solo completa SESION.
    INSERT INTO BITACORA (EMPRESA_ID, USUARIO_ID, DESCRIPCION, TONO)
    VALUES (l_emp_id, l_usr_id, SUBSTR('Empresa registrada: ' || l_empresa, 1, 300), 'success');

    l_resp := EMITIR_SESION(l_usr_id, l_recordar);
    COMMIT;
    PKG_API.RESPONDER(201, l_resp);
  END;

  PROCEDURE LOGOUT(p_token VARCHAR2) IS
  BEGIN
    IF p_token IS NOT NULL THEN
      DELETE FROM SESIONES WHERE TOKEN_HASH = PKG_API.SHA256(p_token);
      COMMIT;
    END IF;
    PKG_API.RESPONDER(204, NULL);
  END;

  PROCEDURE YO(p_token VARCHAR2) IS
  BEGIN
    PKG_API.SESION(p_token, 'clave');
    PKG_API.RESPONDER(200, PERFIL(PKG_API.USUARIO));
  END;

  PROCEDURE CAMBIAR_CLAVE(p_token VARCHAR2, p_body BLOB) IS
    j        JSON_OBJECT_T;
    l_actual VARCHAR2(4000);
    l_nueva  VARCHAR2(4000);
    u        USUARIOS%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'clave');
    j := PKG_API.CUERPO(p_body);
    l_actual := j.get_string('actual');
    l_nueva := j.get_string('nueva');
    IF l_actual IS NULL THEN
      PKG_API.FALLAR(400, 'Ingresá tu contraseña actual');
    END IF;

    SELECT * INTO u FROM USUARIOS WHERE USUARIO_ID = PKG_API.USUARIO FOR UPDATE NOWAIT;
    IF NOT ((u.PASSWORD_HASH IS NOT NULL AND VERIFICAR(l_actual, u.PASSWORD_HASH))
         OR (u.PROVISORIA_HASH IS NOT NULL AND u.PROVISORIA_VENCE_EN > SYSTIMESTAMP AND VERIFICAR(l_actual, u.PROVISORIA_HASH))) THEN
      -- Mismo limite que el login: al quinto error se cierra esta sesion y se bloquea el ingreso 15 minutos.
      IF u.INTENTOS_FALLIDOS + 1 >= 5 THEN
        UPDATE USUARIOS SET INTENTOS_FALLIDOS = 0, BLOQUEADO_HASTA = SYSTIMESTAMP + INTERVAL '15' MINUTE
         WHERE USUARIO_ID = u.USUARIO_ID;
        DELETE FROM SESIONES WHERE TOKEN_HASH = PKG_API.HASH_SESION;
        COMMIT;
        PKG_API.FALLAR(401, 'Demasiados intentos fallidos. Ingresá de nuevo en 15 minutos.');
      END IF;
      UPDATE USUARIOS SET INTENTOS_FALLIDOS = INTENTOS_FALLIDOS + 1 WHERE USUARIO_ID = u.USUARIO_ID;
      COMMIT;
      PKG_API.FALLAR(400, 'La contraseña actual no es correcta');
    END IF;
    VALIDAR_CLAVE_NUEVA(l_nueva);
    IF l_nueva = l_actual THEN
      PKG_API.FALLAR(400, 'La contraseña nueva debe ser distinta de la actual');
    END IF;

    u.PASSWORD_HASH := HASH_CLAVE(l_nueva);
    UPDATE USUARIOS
       SET PASSWORD_HASH = u.PASSWORD_HASH, PROVISORIA_HASH = NULL, PROVISORIA_VENCE_EN = NULL, INTENTOS_FALLIDOS = 0
     WHERE USUARIO_ID = u.USUARIO_ID;
    DELETE FROM SESIONES WHERE USUARIO_ID = u.USUARIO_ID AND TOKEN_HASH <> PKG_API.HASH_SESION;
    COMMIT;
    PKG_API.RESPONDER(200, PERFIL(u.USUARIO_ID));
  END;

  PROCEDURE CLAVE_INICIAL(p_usuario VARCHAR2) IS
    l_id    NUMBER;
    l_clave VARCHAR2(12);
  BEGIN
    SELECT USUARIO_ID INTO l_id
      FROM USUARIOS
     WHERE LOWER(USERNAME) = LOWER(TRIM(p_usuario)) OR LOWER(EMAIL) = LOWER(TRIM(p_usuario));
    l_clave := NUEVA_PROVISORIA(l_id);
    COMMIT;
    DBMS_OUTPUT.PUT_LINE('Contraseña provisoria de ' || p_usuario || ' (vence en 24 horas): ' || l_clave);
  END;
END PKG_AUTH;
/

-- ===================================================================================
-- PKG_GENERAL: catalogos, empresa, bitacora y reportes
-- ===================================================================================

CREATE OR REPLACE PACKAGE PKG_GENERAL AS
  PROCEDURE LISTAR_ROLES(p_token VARCHAR2);
  PROCEDURE LISTAR_CATEGORIAS(p_token VARCHAR2);
  PROCEDURE OBTENER_EMPRESA(p_token VARCHAR2);
  PROCEDURE ACTUALIZAR_EMPRESA(p_token VARCHAR2, p_body BLOB);
  PROCEDURE LISTAR_BITACORA(p_token VARCHAR2);
  PROCEDURE CALENDARIO(p_token VARCHAR2, p_desde VARCHAR2, p_hasta VARCHAR2);
  PROCEDURE RESUMEN(p_token VARCHAR2, p_meses VARCHAR2);
END PKG_GENERAL;
/

CREATE OR REPLACE PACKAGE BODY PKG_GENERAL AS
  FUNCTION DATOS_EMPRESA RETURN CLOB IS
    l CLOB;
  BEGIN
    SELECT JSON_OBJECT(
             'id' VALUE EMPRESA_ID, 'nombre_comercial' VALUE NOMBRE_COMERCIAL, 'razon_social' VALUE RAZON_SOCIAL,
             'ruc' VALUE RUC, 'telefono' VALUE TELEFONO, 'email' VALUE EMAIL, 'direccion' VALUE DIRECCION,
             'moneda' VALUE MONEDA, 'zona_horaria' VALUE ZONA_HORARIA, 'prefijo_ot' VALUE PREFIJO_OT,
             'dias_alerta' VALUE DIAS_ALERTA
             RETURNING CLOB)
      INTO l
      FROM EMPRESAS
     WHERE EMPRESA_ID = PKG_API.EMPRESA;
    RETURN l;
  END;

  PROCEDURE LISTAR_ROLES(p_token VARCHAR2) IS
    l CLOB;
  BEGIN
    PKG_API.SESION(p_token);
    SELECT JSON_ARRAYAGG(JSON_OBJECT('id' VALUE ROL_ID, 'nombre' VALUE NOMBRE) ORDER BY ROL_ID RETURNING CLOB)
      INTO l FROM ROLES;
    PKG_API.LISTA(l);
  END;

  PROCEDURE LISTAR_CATEGORIAS(p_token VARCHAR2) IS
    l CLOB;
  BEGIN
    PKG_API.SESION(p_token);
    SELECT JSON_ARRAYAGG(JSON_OBJECT('id' VALUE CATEGORIA_ID, 'nombre' VALUE NOMBRE) ORDER BY NOMBRE RETURNING CLOB)
      INTO l FROM CATEGORIAS;
    PKG_API.LISTA(l);
  END;

  PROCEDURE OBTENER_EMPRESA(p_token VARCHAR2) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.RESPONDER(200, DATOS_EMPRESA);
  END;

  PROCEDURE ACTUALIZAR_EMPRESA(p_token VARCHAR2, p_body BLOB) IS
    j JSON_OBJECT_T;
    r EMPRESAS%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'admin');
    j := PKG_API.CUERPO(p_body);
    SELECT * INTO r FROM EMPRESAS WHERE EMPRESA_ID = PKG_API.EMPRESA FOR UPDATE;
    r.NOMBRE_COMERCIAL := PKG_API.TXT(j, 'nombre_comercial', r.NOMBRE_COMERCIAL);
    r.RAZON_SOCIAL     := PKG_API.TXT(j, 'razon_social', r.RAZON_SOCIAL);
    r.RUC              := PKG_API.TXT(j, 'ruc', r.RUC);
    r.TELEFONO         := PKG_API.TXT(j, 'telefono', r.TELEFONO);
    r.EMAIL            := PKG_API.TXT(j, 'email', r.EMAIL);
    r.DIRECCION        := PKG_API.TXT(j, 'direccion', r.DIRECCION);
    r.MONEDA           := PKG_API.TXT(j, 'moneda', r.MONEDA);
    r.ZONA_HORARIA     := PKG_API.TXT(j, 'zona_horaria', r.ZONA_HORARIA);
    r.PREFIJO_OT       := PKG_API.TXT(j, 'prefijo_ot', r.PREFIJO_OT);
    r.DIAS_ALERTA      := PKG_API.NUM(j, 'dias_alerta', r.DIAS_ALERTA);
    UPDATE EMPRESAS
       SET NOMBRE_COMERCIAL = r.NOMBRE_COMERCIAL, RAZON_SOCIAL = r.RAZON_SOCIAL, RUC = r.RUC, TELEFONO = r.TELEFONO,
           EMAIL = r.EMAIL, DIRECCION = r.DIRECCION, MONEDA = r.MONEDA, ZONA_HORARIA = r.ZONA_HORARIA,
           PREFIJO_OT = r.PREFIJO_OT, DIAS_ALERTA = r.DIAS_ALERTA
     WHERE EMPRESA_ID = r.EMPRESA_ID;
    PKG_API.REGISTRAR('Datos de la empresa modificados', 'primary');
    COMMIT;
    PKG_API.RESPONDER(200, DATOS_EMPRESA);
  END;

  PROCEDURE LISTAR_BITACORA(p_token VARCHAR2) IS
    l     CLOB;
    l_emp NUMBER;
  BEGIN
    PKG_API.SESION(p_token);
    l_emp := PKG_API.EMPRESA;
    SELECT JSON_ARRAYAGG(JSON_OBJECT(
             'id' VALUE BITACORA_ID, 'descripcion' VALUE DESCRIPCION, 'tono' VALUE TONO,
             'usuario' VALUE NVL(USUARIO, 'Sistema'),
             'creado_en' VALUE TO_CHAR(FROM_TZ(CREADO_EN, TO_CHAR(SYSTIMESTAMP, 'TZH:TZM')), 'YYYY-MM-DD"T"HH24:MI:SSTZH:TZM')
             RETURNING CLOB) FORMAT JSON ORDER BY BITACORA_ID DESC RETURNING CLOB)
      INTO l
      FROM (SELECT b.BITACORA_ID, b.DESCRIPCION, b.TONO, b.CREADO_EN, u.NOMBRE AS USUARIO
              FROM BITACORA b
              LEFT JOIN USUARIOS u ON u.USUARIO_ID = b.USUARIO_ID
             WHERE b.EMPRESA_ID = l_emp
             ORDER BY b.BITACORA_ID DESC
             FETCH FIRST 50 ROWS ONLY);
    PKG_API.LISTA(l);
  END;

  PROCEDURE CALENDARIO(p_token VARCHAR2, p_desde VARCHAR2, p_hasta VARCHAR2) IS
    l       CLOB;
    l_emp   NUMBER;
    l_desde DATE;
    l_hasta DATE;
  BEGIN
    PKG_API.SESION(p_token);
    l_emp := PKG_API.EMPRESA;
    l_desde := NVL(TO_DATE(p_desde, 'FXYYYY-MM-DD'), TRUNC(SYSDATE, 'MM'));
    l_hasta := NVL(TO_DATE(p_hasta, 'FXYYYY-MM-DD'), LAST_DAY(TRUNC(SYSDATE)));
    SELECT JSON_ARRAYAGG(JSON_OBJECT(
             'fecha' VALUE TO_CHAR(FECHA, 'YYYY-MM-DD'), 'titulo' VALUE TITULO, 'tipo' VALUE TIPO
             RETURNING CLOB) FORMAT JSON ORDER BY FECHA, TIPO RETURNING CLOB)
      INTO l
      FROM V_CALENDARIO
     WHERE EMPRESA_ID = l_emp
       AND FECHA BETWEEN l_desde AND l_hasta;
    PKG_API.LISTA(l);
  END;

  PROCEDURE RESUMEN(p_token VARCHAR2, p_meses VARCHAR2) IS
    l       CLOB;
    l_emp   NUMBER;
    l_meses PLS_INTEGER;
  BEGIN
    PKG_API.SESION(p_token);
    l_emp := PKG_API.EMPRESA;
    l_meses := LEAST(GREATEST(NVL(TO_NUMBER(p_meses), 12), 1), 36);
    SELECT JSON_ARRAYAGG(JSON_OBJECT(
             'mes' VALUE TO_CHAR(MES, 'YYYY-MM'), 'servicios' VALUE SERVICIOS,
             'ingresos' VALUE INGRESOS, 'gastos' VALUE GASTOS
             RETURNING CLOB) FORMAT JSON ORDER BY MES RETURNING CLOB)
      INTO l
      FROM V_RESUMEN_MENSUAL
     WHERE EMPRESA_ID = l_emp
       AND MES >= ADD_MONTHS(TRUNC(SYSDATE, 'MM'), 1 - l_meses);
    PKG_API.LISTA(l);
  END;
END PKG_GENERAL;
/

-- ===================================================================================
-- CRUD por tabla. Todos los paquetes tienen la misma forma:
--   DATOS(id)    JSON de la lista (o de un registro), siempre filtrado por la empresa de la sesion
--   APLICAR      copia al registro las claves presentes en el JSON y valida referencias
--   LISTAR, OBTENER, CREAR, ACTUALIZAR, ELIMINAR: los endpoints
-- ===================================================================================

-- ----- SUCURSALES -----

CREATE OR REPLACE PACKAGE PKG_SUCURSALES AS
  PROCEDURE LISTAR(p_token VARCHAR2);
  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER);
  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB);
  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB);
  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER);
END PKG_SUCURSALES;
/

CREATE OR REPLACE PACKAGE BODY PKG_SUCURSALES AS
  FUNCTION DATOS(p_id NUMBER) RETURN CLOB IS
    l     CLOB;
    l_emp NUMBER := PKG_API.EMPRESA;
  BEGIN
    SELECT JSON_ARRAYAGG(JSON_OBJECT(
             'id' VALUE s.SUCURSAL_ID, 'nombre' VALUE s.NOMBRE, 'ciudad' VALUE s.CIUDAD, 'direccion' VALUE s.DIRECCION,
             'responsable_id' VALUE s.RESPONSABLE_ID, 'responsable' VALUE u.NOMBRE,
             'empleados' VALUE s.EMPLEADOS, 'estado' VALUE s.ESTADO
             RETURNING CLOB) FORMAT JSON ORDER BY s.NOMBRE RETURNING CLOB)
      INTO l
      FROM SUCURSALES s
      LEFT JOIN USUARIOS u ON u.USUARIO_ID = s.RESPONSABLE_ID
     WHERE s.EMPRESA_ID = l_emp
       AND (p_id IS NULL OR s.SUCURSAL_ID = p_id);
    RETURN l;
  END;

  PROCEDURE APLICAR(j JSON_OBJECT_T, r IN OUT NOCOPY SUCURSALES%ROWTYPE) IS
  BEGIN
    r.NOMBRE         := PKG_API.TXT(j, 'nombre', r.NOMBRE);
    r.CIUDAD         := PKG_API.TXT(j, 'ciudad', r.CIUDAD);
    r.DIRECCION      := PKG_API.TXT(j, 'direccion', r.DIRECCION);
    r.RESPONSABLE_ID := PKG_API.NUM(j, 'responsable_id', r.RESPONSABLE_ID);
    r.EMPLEADOS      := PKG_API.NUM(j, 'empleados', r.EMPLEADOS);
    r.ESTADO         := PKG_API.TXT(j, 'estado', r.ESTADO);
    PKG_API.PROPIO('USUARIOS', r.RESPONSABLE_ID);
  END;

  PROCEDURE LISTAR(p_token VARCHAR2) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.LISTA(DATOS(NULL));
  END;

  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB) IS
    r SUCURSALES%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    r.EMPLEADOS := 0;
    r.ESTADO := 'Activa';
    APLICAR(PKG_API.CUERPO(p_body), r);
    INSERT INTO SUCURSALES (EMPRESA_ID, NOMBRE, CIUDAD, DIRECCION, RESPONSABLE_ID, EMPLEADOS, ESTADO)
    VALUES (PKG_API.EMPRESA, r.NOMBRE, r.CIUDAD, r.DIRECCION, r.RESPONSABLE_ID, r.EMPLEADOS, r.ESTADO)
    RETURNING SUCURSAL_ID INTO r.SUCURSAL_ID;
    PKG_API.REGISTRAR('Sucursal creada: ' || r.NOMBRE, 'success');
    COMMIT;
    PKG_API.UNO(DATOS(r.SUCURSAL_ID), 201);
  END;

  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB) IS
    r SUCURSALES%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    SELECT * INTO r FROM SUCURSALES WHERE SUCURSAL_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA FOR UPDATE;
    APLICAR(PKG_API.CUERPO(p_body), r);
    UPDATE SUCURSALES
       SET NOMBRE = r.NOMBRE, CIUDAD = r.CIUDAD, DIRECCION = r.DIRECCION, RESPONSABLE_ID = r.RESPONSABLE_ID,
           EMPLEADOS = r.EMPLEADOS, ESTADO = r.ESTADO
     WHERE SUCURSAL_ID = p_id;
    PKG_API.REGISTRAR('Sucursal modificada: ' || r.NOMBRE, 'primary');
    COMMIT;
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER) IS
    l_nombre SUCURSALES.NOMBRE%TYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    DELETE FROM SUCURSALES WHERE SUCURSAL_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA RETURNING NOMBRE INTO l_nombre;
    IF SQL%ROWCOUNT = 0 THEN
      PKG_API.FALLAR(404, 'Registro no encontrado');
    END IF;
    PKG_API.REGISTRAR('Sucursal eliminada: ' || l_nombre, 'warning');
    COMMIT;
    PKG_API.RESPONDER(204, NULL);
  END;
END PKG_SUCURSALES;
/

-- ----- TECNICOS -----

CREATE OR REPLACE PACKAGE PKG_TECNICOS AS
  PROCEDURE LISTAR(p_token VARCHAR2);
  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER);
  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB);
  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB);
  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER);
END PKG_TECNICOS;
/

CREATE OR REPLACE PACKAGE BODY PKG_TECNICOS AS
  FUNCTION DATOS(p_id NUMBER) RETURN CLOB IS
    l     CLOB;
    l_emp NUMBER := PKG_API.EMPRESA;
  BEGIN
    SELECT JSON_ARRAYAGG(JSON_OBJECT(
             'id' VALUE TECNICO_ID, 'usuario_id' VALUE USUARIO_ID, 'nombre' VALUE NOMBRE,
             'categoria_id' VALUE CATEGORIA_ID, 'especialidad' VALUE ESPECIALIDAD, 'email' VALUE EMAIL,
             'rendimiento' VALUE RENDIMIENTO, 'estado' VALUE ESTADO, 'ordenes_activas' VALUE ORDENES_ACTIVAS
             RETURNING CLOB) FORMAT JSON ORDER BY NOMBRE RETURNING CLOB)
      INTO l
      FROM V_TECNICOS
     WHERE EMPRESA_ID = l_emp
       AND (p_id IS NULL OR TECNICO_ID = p_id);
    RETURN l;
  END;

  PROCEDURE APLICAR(j JSON_OBJECT_T, r IN OUT NOCOPY TECNICOS%ROWTYPE) IS
  BEGIN
    r.USUARIO_ID   := PKG_API.NUM(j, 'usuario_id', r.USUARIO_ID);
    r.CATEGORIA_ID := PKG_API.NUM(j, 'categoria_id', r.CATEGORIA_ID);
    r.NOMBRE       := PKG_API.TXT(j, 'nombre', r.NOMBRE);
    r.EMAIL        := PKG_API.TXT(j, 'email', r.EMAIL);
    r.RENDIMIENTO  := PKG_API.NUM(j, 'rendimiento', r.RENDIMIENTO);
    r.ESTADO       := PKG_API.TXT(j, 'estado', r.ESTADO);
    PKG_API.PROPIO('USUARIOS', r.USUARIO_ID);
  END;

  PROCEDURE LISTAR(p_token VARCHAR2) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.LISTA(DATOS(NULL));
  END;

  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB) IS
    r TECNICOS%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    r.RENDIMIENTO := 0;
    r.ESTADO := 'Disponible';
    APLICAR(PKG_API.CUERPO(p_body), r);
    INSERT INTO TECNICOS (EMPRESA_ID, USUARIO_ID, CATEGORIA_ID, NOMBRE, EMAIL, RENDIMIENTO, ESTADO)
    VALUES (PKG_API.EMPRESA, r.USUARIO_ID, r.CATEGORIA_ID, r.NOMBRE, r.EMAIL, r.RENDIMIENTO, r.ESTADO)
    RETURNING TECNICO_ID INTO r.TECNICO_ID;
    PKG_API.REGISTRAR('Técnico creado: ' || r.NOMBRE, 'success');
    COMMIT;
    PKG_API.UNO(DATOS(r.TECNICO_ID), 201);
  END;

  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB) IS
    r TECNICOS%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    SELECT * INTO r FROM TECNICOS WHERE TECNICO_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA FOR UPDATE;
    APLICAR(PKG_API.CUERPO(p_body), r);
    UPDATE TECNICOS
       SET USUARIO_ID = r.USUARIO_ID, CATEGORIA_ID = r.CATEGORIA_ID, NOMBRE = r.NOMBRE, EMAIL = r.EMAIL,
           RENDIMIENTO = r.RENDIMIENTO, ESTADO = r.ESTADO
     WHERE TECNICO_ID = p_id;
    PKG_API.REGISTRAR('Técnico modificado: ' || r.NOMBRE, 'primary');
    COMMIT;
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER) IS
    l_nombre TECNICOS.NOMBRE%TYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    DELETE FROM TECNICOS WHERE TECNICO_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA RETURNING NOMBRE INTO l_nombre;
    IF SQL%ROWCOUNT = 0 THEN
      PKG_API.FALLAR(404, 'Registro no encontrado');
    END IF;
    PKG_API.REGISTRAR('Técnico eliminado: ' || l_nombre, 'warning');
    COMMIT;
    PKG_API.RESPONDER(204, NULL);
  END;
END PKG_TECNICOS;
/

-- ----- CLIENTES -----

CREATE OR REPLACE PACKAGE PKG_CLIENTES AS
  PROCEDURE LISTAR(p_token VARCHAR2);
  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER);
  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB);
  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB);
  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER);
END PKG_CLIENTES;
/

CREATE OR REPLACE PACKAGE BODY PKG_CLIENTES AS
  FUNCTION DATOS(p_id NUMBER) RETURN CLOB IS
    l     CLOB;
    l_emp NUMBER := PKG_API.EMPRESA;
  BEGIN
    SELECT JSON_ARRAYAGG(JSON_OBJECT(
             'id' VALUE CLIENTE_ID, 'nombre' VALUE NOMBRE, 'contacto' VALUE CONTACTO, 'email' VALUE EMAIL,
             'telefono' VALUE TELEFONO, 'ciudad' VALUE CIUDAD, 'tipo' VALUE TIPO, 'estado' VALUE ESTADO,
             'fecha_alta' VALUE TO_CHAR(FECHA_ALTA, 'YYYY-MM-DD')
             RETURNING CLOB) FORMAT JSON ORDER BY NOMBRE RETURNING CLOB)
      INTO l
      FROM CLIENTES
     WHERE EMPRESA_ID = l_emp
       AND (p_id IS NULL OR CLIENTE_ID = p_id);
    RETURN l;
  END;

  PROCEDURE APLICAR(j JSON_OBJECT_T, r IN OUT NOCOPY CLIENTES%ROWTYPE) IS
  BEGIN
    r.NOMBRE     := PKG_API.TXT(j, 'nombre', r.NOMBRE);
    r.CONTACTO   := PKG_API.TXT(j, 'contacto', r.CONTACTO);
    r.EMAIL      := PKG_API.TXT(j, 'email', r.EMAIL);
    r.TELEFONO   := PKG_API.TXT(j, 'telefono', r.TELEFONO);
    r.CIUDAD     := PKG_API.TXT(j, 'ciudad', r.CIUDAD);
    r.TIPO       := PKG_API.TXT(j, 'tipo', r.TIPO);
    r.ESTADO     := PKG_API.TXT(j, 'estado', r.ESTADO);
    r.FECHA_ALTA := PKG_API.FEC(j, 'fecha_alta', r.FECHA_ALTA);
  END;

  PROCEDURE LISTAR(p_token VARCHAR2) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.LISTA(DATOS(NULL));
  END;

  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB) IS
    r CLIENTES%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    r.TIPO := 'Empresa';
    r.ESTADO := 'Activo';
    r.FECHA_ALTA := TRUNC(SYSDATE);
    APLICAR(PKG_API.CUERPO(p_body), r);
    INSERT INTO CLIENTES (EMPRESA_ID, NOMBRE, CONTACTO, EMAIL, TELEFONO, CIUDAD, TIPO, ESTADO, FECHA_ALTA)
    VALUES (PKG_API.EMPRESA, r.NOMBRE, r.CONTACTO, r.EMAIL, r.TELEFONO, r.CIUDAD, r.TIPO, r.ESTADO, r.FECHA_ALTA)
    RETURNING CLIENTE_ID INTO r.CLIENTE_ID;
    PKG_API.REGISTRAR('Cliente creado: ' || r.NOMBRE, 'success');
    COMMIT;
    PKG_API.UNO(DATOS(r.CLIENTE_ID), 201);
  END;

  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB) IS
    r CLIENTES%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    SELECT * INTO r FROM CLIENTES WHERE CLIENTE_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA FOR UPDATE;
    APLICAR(PKG_API.CUERPO(p_body), r);
    UPDATE CLIENTES
       SET NOMBRE = r.NOMBRE, CONTACTO = r.CONTACTO, EMAIL = r.EMAIL, TELEFONO = r.TELEFONO, CIUDAD = r.CIUDAD,
           TIPO = r.TIPO, ESTADO = r.ESTADO, FECHA_ALTA = r.FECHA_ALTA
     WHERE CLIENTE_ID = p_id;
    PKG_API.REGISTRAR('Cliente modificado: ' || r.NOMBRE, 'primary');
    COMMIT;
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER) IS
    l_nombre CLIENTES.NOMBRE%TYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    DELETE FROM CLIENTES WHERE CLIENTE_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA RETURNING NOMBRE INTO l_nombre;
    IF SQL%ROWCOUNT = 0 THEN
      PKG_API.FALLAR(404, 'Registro no encontrado');
    END IF;
    PKG_API.REGISTRAR('Cliente eliminado: ' || l_nombre, 'warning');
    COMMIT;
    PKG_API.RESPONDER(204, NULL);
  END;
END PKG_CLIENTES;
/

-- ----- PROVEEDORES -----

CREATE OR REPLACE PACKAGE PKG_PROVEEDORES AS
  PROCEDURE LISTAR(p_token VARCHAR2);
  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER);
  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB);
  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB);
  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER);
END PKG_PROVEEDORES;
/

CREATE OR REPLACE PACKAGE BODY PKG_PROVEEDORES AS
  FUNCTION DATOS(p_id NUMBER) RETURN CLOB IS
    l     CLOB;
    l_emp NUMBER := PKG_API.EMPRESA;
  BEGIN
    SELECT JSON_ARRAYAGG(JSON_OBJECT(
             'id' VALUE p.PROVEEDOR_ID, 'nombre' VALUE p.NOMBRE, 'categoria_id' VALUE p.CATEGORIA_ID,
             'rubro' VALUE c.NOMBRE, 'contacto' VALUE p.CONTACTO, 'telefono' VALUE p.TELEFONO,
             'email' VALUE p.EMAIL, 'estado' VALUE p.ESTADO
             RETURNING CLOB) FORMAT JSON ORDER BY p.NOMBRE RETURNING CLOB)
      INTO l
      FROM PROVEEDORES p
      JOIN CATEGORIAS c ON c.CATEGORIA_ID = p.CATEGORIA_ID
     WHERE p.EMPRESA_ID = l_emp
       AND (p_id IS NULL OR p.PROVEEDOR_ID = p_id);
    RETURN l;
  END;

  PROCEDURE APLICAR(j JSON_OBJECT_T, r IN OUT NOCOPY PROVEEDORES%ROWTYPE) IS
  BEGIN
    r.CATEGORIA_ID := PKG_API.NUM(j, 'categoria_id', r.CATEGORIA_ID);
    r.NOMBRE       := PKG_API.TXT(j, 'nombre', r.NOMBRE);
    r.CONTACTO     := PKG_API.TXT(j, 'contacto', r.CONTACTO);
    r.TELEFONO     := PKG_API.TXT(j, 'telefono', r.TELEFONO);
    r.EMAIL        := PKG_API.TXT(j, 'email', r.EMAIL);
    r.ESTADO       := PKG_API.TXT(j, 'estado', r.ESTADO);
  END;

  PROCEDURE LISTAR(p_token VARCHAR2) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.LISTA(DATOS(NULL));
  END;

  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB) IS
    r PROVEEDORES%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    r.ESTADO := 'Activo';
    APLICAR(PKG_API.CUERPO(p_body), r);
    INSERT INTO PROVEEDORES (EMPRESA_ID, CATEGORIA_ID, NOMBRE, CONTACTO, TELEFONO, EMAIL, ESTADO)
    VALUES (PKG_API.EMPRESA, r.CATEGORIA_ID, r.NOMBRE, r.CONTACTO, r.TELEFONO, r.EMAIL, r.ESTADO)
    RETURNING PROVEEDOR_ID INTO r.PROVEEDOR_ID;
    PKG_API.REGISTRAR('Proveedor creado: ' || r.NOMBRE, 'success');
    COMMIT;
    PKG_API.UNO(DATOS(r.PROVEEDOR_ID), 201);
  END;

  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB) IS
    r PROVEEDORES%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    SELECT * INTO r FROM PROVEEDORES WHERE PROVEEDOR_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA FOR UPDATE;
    APLICAR(PKG_API.CUERPO(p_body), r);
    UPDATE PROVEEDORES
       SET CATEGORIA_ID = r.CATEGORIA_ID, NOMBRE = r.NOMBRE, CONTACTO = r.CONTACTO, TELEFONO = r.TELEFONO,
           EMAIL = r.EMAIL, ESTADO = r.ESTADO
     WHERE PROVEEDOR_ID = p_id;
    PKG_API.REGISTRAR('Proveedor modificado: ' || r.NOMBRE, 'primary');
    COMMIT;
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER) IS
    l_nombre PROVEEDORES.NOMBRE%TYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    DELETE FROM PROVEEDORES WHERE PROVEEDOR_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA RETURNING NOMBRE INTO l_nombre;
    IF SQL%ROWCOUNT = 0 THEN
      PKG_API.FALLAR(404, 'Registro no encontrado');
    END IF;
    PKG_API.REGISTRAR('Proveedor eliminado: ' || l_nombre, 'warning');
    COMMIT;
    PKG_API.RESPONDER(204, NULL);
  END;
END PKG_PROVEEDORES;
/

-- ----- SERVICIOS -----

CREATE OR REPLACE PACKAGE PKG_SERVICIOS AS
  PROCEDURE LISTAR(p_token VARCHAR2);
  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER);
  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB);
  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB);
  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER);
END PKG_SERVICIOS;
/

CREATE OR REPLACE PACKAGE BODY PKG_SERVICIOS AS
  FUNCTION DATOS(p_id NUMBER) RETURN CLOB IS
    l     CLOB;
    l_emp NUMBER := PKG_API.EMPRESA;
  BEGIN
    SELECT JSON_ARRAYAGG(JSON_OBJECT(
             'id' VALUE s.SERVICIO_ID, 'nombre' VALUE s.NOMBRE, 'descripcion' VALUE s.DESCRIPCION,
             'categoria_id' VALUE s.CATEGORIA_ID, 'categoria' VALUE c.NOMBRE, 'duracion' VALUE s.DURACION,
             'precio' VALUE s.PRECIO, 'estado' VALUE s.ESTADO
             RETURNING CLOB) FORMAT JSON ORDER BY s.NOMBRE RETURNING CLOB)
      INTO l
      FROM SERVICIOS s
      JOIN CATEGORIAS c ON c.CATEGORIA_ID = s.CATEGORIA_ID
     WHERE s.EMPRESA_ID = l_emp
       AND (p_id IS NULL OR s.SERVICIO_ID = p_id);
    RETURN l;
  END;

  PROCEDURE APLICAR(j JSON_OBJECT_T, r IN OUT NOCOPY SERVICIOS%ROWTYPE) IS
  BEGIN
    r.CATEGORIA_ID := PKG_API.NUM(j, 'categoria_id', r.CATEGORIA_ID);
    r.NOMBRE       := PKG_API.TXT(j, 'nombre', r.NOMBRE);
    r.DESCRIPCION  := PKG_API.TXT(j, 'descripcion', r.DESCRIPCION);
    r.DURACION     := PKG_API.TXT(j, 'duracion', r.DURACION);
    r.PRECIO       := PKG_API.NUM(j, 'precio', r.PRECIO);
    r.ESTADO       := PKG_API.TXT(j, 'estado', r.ESTADO);
  END;

  PROCEDURE LISTAR(p_token VARCHAR2) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.LISTA(DATOS(NULL));
  END;

  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB) IS
    r SERVICIOS%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    r.ESTADO := 'Activo';
    APLICAR(PKG_API.CUERPO(p_body), r);
    INSERT INTO SERVICIOS (EMPRESA_ID, CATEGORIA_ID, NOMBRE, DESCRIPCION, DURACION, PRECIO, ESTADO)
    VALUES (PKG_API.EMPRESA, r.CATEGORIA_ID, r.NOMBRE, r.DESCRIPCION, r.DURACION, r.PRECIO, r.ESTADO)
    RETURNING SERVICIO_ID INTO r.SERVICIO_ID;
    PKG_API.REGISTRAR('Servicio creado: ' || r.NOMBRE, 'success');
    COMMIT;
    PKG_API.UNO(DATOS(r.SERVICIO_ID), 201);
  END;

  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB) IS
    r SERVICIOS%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    SELECT * INTO r FROM SERVICIOS WHERE SERVICIO_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA FOR UPDATE;
    APLICAR(PKG_API.CUERPO(p_body), r);
    UPDATE SERVICIOS
       SET CATEGORIA_ID = r.CATEGORIA_ID, NOMBRE = r.NOMBRE, DESCRIPCION = r.DESCRIPCION, DURACION = r.DURACION,
           PRECIO = r.PRECIO, ESTADO = r.ESTADO
     WHERE SERVICIO_ID = p_id;
    PKG_API.REGISTRAR('Servicio modificado: ' || r.NOMBRE, 'primary');
    COMMIT;
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER) IS
    l_nombre SERVICIOS.NOMBRE%TYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    DELETE FROM SERVICIOS WHERE SERVICIO_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA RETURNING NOMBRE INTO l_nombre;
    IF SQL%ROWCOUNT = 0 THEN
      PKG_API.FALLAR(404, 'Registro no encontrado');
    END IF;
    PKG_API.REGISTRAR('Servicio eliminado: ' || l_nombre, 'warning');
    COMMIT;
    PKG_API.RESPONDER(204, NULL);
  END;
END PKG_SERVICIOS;
/

-- ----- EQUIPOS -----

CREATE OR REPLACE PACKAGE PKG_EQUIPOS AS
  PROCEDURE LISTAR(p_token VARCHAR2);
  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER);
  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB);
  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB);
  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER);
END PKG_EQUIPOS;
/

CREATE OR REPLACE PACKAGE BODY PKG_EQUIPOS AS
  FUNCTION DATOS(p_id NUMBER) RETURN CLOB IS
    l     CLOB;
    l_emp NUMBER := PKG_API.EMPRESA;
  BEGIN
    SELECT JSON_ARRAYAGG(JSON_OBJECT(
             'id' VALUE e.EQUIPO_ID, 'codigo' VALUE e.CODIGO, 'nombre' VALUE e.NOMBRE,
             'categoria_id' VALUE e.CATEGORIA_ID, 'categoria' VALUE c.NOMBRE, 'marca' VALUE e.MARCA,
             'modelo' VALUE e.MODELO, 'serie' VALUE e.SERIE, 'cliente_id' VALUE e.CLIENTE_ID,
             'cliente' VALUE cl.NOMBRE, 'estado' VALUE e.ESTADO
             RETURNING CLOB) FORMAT JSON ORDER BY e.CODIGO RETURNING CLOB)
      INTO l
      FROM EQUIPOS e
      JOIN CATEGORIAS c ON c.CATEGORIA_ID = e.CATEGORIA_ID
      JOIN CLIENTES cl ON cl.CLIENTE_ID = e.CLIENTE_ID
     WHERE e.EMPRESA_ID = l_emp
       AND (p_id IS NULL OR e.EQUIPO_ID = p_id);
    RETURN l;
  END;

  PROCEDURE APLICAR(j JSON_OBJECT_T, r IN OUT NOCOPY EQUIPOS%ROWTYPE) IS
  BEGIN
    r.CLIENTE_ID   := PKG_API.NUM(j, 'cliente_id', r.CLIENTE_ID);
    r.CATEGORIA_ID := PKG_API.NUM(j, 'categoria_id', r.CATEGORIA_ID);
    r.CODIGO       := PKG_API.TXT(j, 'codigo', r.CODIGO);
    r.NOMBRE       := PKG_API.TXT(j, 'nombre', r.NOMBRE);
    r.MARCA        := PKG_API.TXT(j, 'marca', r.MARCA);
    r.MODELO       := PKG_API.TXT(j, 'modelo', r.MODELO);
    r.SERIE        := PKG_API.TXT(j, 'serie', r.SERIE);
    r.ESTADO       := PKG_API.TXT(j, 'estado', r.ESTADO);
    PKG_API.PROPIO('CLIENTES', r.CLIENTE_ID);
  END;

  PROCEDURE LISTAR(p_token VARCHAR2) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.LISTA(DATOS(NULL));
  END;

  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB) IS
    r EQUIPOS%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    r.ESTADO := 'Operativo';
    APLICAR(PKG_API.CUERPO(p_body), r);
    INSERT INTO EQUIPOS (EMPRESA_ID, CLIENTE_ID, CATEGORIA_ID, CODIGO, NOMBRE, MARCA, MODELO, SERIE, ESTADO)
    VALUES (PKG_API.EMPRESA, r.CLIENTE_ID, r.CATEGORIA_ID, r.CODIGO, r.NOMBRE, r.MARCA, r.MODELO, r.SERIE, r.ESTADO)
    RETURNING EQUIPO_ID INTO r.EQUIPO_ID;
    PKG_API.REGISTRAR('Equipo creado: ' || r.CODIGO || ' ' || r.NOMBRE, 'success');
    COMMIT;
    PKG_API.UNO(DATOS(r.EQUIPO_ID), 201);
  END;

  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB) IS
    r EQUIPOS%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    SELECT * INTO r FROM EQUIPOS WHERE EQUIPO_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA FOR UPDATE;
    APLICAR(PKG_API.CUERPO(p_body), r);
    UPDATE EQUIPOS
       SET CLIENTE_ID = r.CLIENTE_ID, CATEGORIA_ID = r.CATEGORIA_ID, CODIGO = r.CODIGO, NOMBRE = r.NOMBRE,
           MARCA = r.MARCA, MODELO = r.MODELO, SERIE = r.SERIE, ESTADO = r.ESTADO
     WHERE EQUIPO_ID = p_id;
    PKG_API.REGISTRAR('Equipo modificado: ' || r.CODIGO || ' ' || r.NOMBRE, 'primary');
    COMMIT;
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER) IS
    l_codigo EQUIPOS.CODIGO%TYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    DELETE FROM EQUIPOS WHERE EQUIPO_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA RETURNING CODIGO INTO l_codigo;
    IF SQL%ROWCOUNT = 0 THEN
      PKG_API.FALLAR(404, 'Registro no encontrado');
    END IF;
    PKG_API.REGISTRAR('Equipo eliminado: ' || l_codigo, 'warning');
    COMMIT;
    PKG_API.RESPONDER(204, NULL);
  END;
END PKG_EQUIPOS;
/

-- ----- ORDENES (ORDENES_TRABAJO) -----

CREATE OR REPLACE PACKAGE PKG_ORDENES AS
  PROCEDURE LISTAR(p_token VARCHAR2);
  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER);
  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB);
  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB);
  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER);
END PKG_ORDENES;
/

CREATE OR REPLACE PACKAGE BODY PKG_ORDENES AS
  FUNCTION DATOS(p_id NUMBER) RETURN CLOB IS
    l     CLOB;
    l_emp NUMBER := PKG_API.EMPRESA;
  BEGIN
    SELECT JSON_ARRAYAGG(JSON_OBJECT(
             'id' VALUE ORDEN_ID, 'numero' VALUE NUMERO, 'cliente_id' VALUE CLIENTE_ID, 'cliente' VALUE CLIENTE,
             'tecnico_id' VALUE TECNICO_ID, 'tecnico' VALUE TECNICO, 'descripcion' VALUE DESCRIPCION,
             'fecha_apertura' VALUE TO_CHAR(FECHA_APERTURA, 'YYYY-MM-DD'),
             'fecha_prevista' VALUE TO_CHAR(FECHA_PREVISTA, 'YYYY-MM-DD'),
             'fecha_cierre' VALUE TO_CHAR(FECHA_CIERRE, 'YYYY-MM-DD'),
             'prioridad' VALUE PRIORIDAD, 'estado' VALUE ESTADO, 'monto' VALUE MONTO
             RETURNING CLOB) FORMAT JSON ORDER BY ORDEN_ID DESC RETURNING CLOB)
      INTO l
      FROM V_ORDENES
     WHERE EMPRESA_ID = l_emp
       AND (p_id IS NULL OR ORDEN_ID = p_id);
    RETURN l;
  END;

  PROCEDURE APLICAR(j JSON_OBJECT_T, r IN OUT NOCOPY ORDENES_TRABAJO%ROWTYPE) IS
  BEGIN
    r.NUMERO         := PKG_API.TXT(j, 'numero', r.NUMERO);
    r.CLIENTE_ID     := PKG_API.NUM(j, 'cliente_id', r.CLIENTE_ID);
    r.TECNICO_ID     := PKG_API.NUM(j, 'tecnico_id', r.TECNICO_ID);
    r.DESCRIPCION    := PKG_API.TXT(j, 'descripcion', r.DESCRIPCION);
    r.FECHA_APERTURA := PKG_API.FEC(j, 'fecha_apertura', r.FECHA_APERTURA);
    r.FECHA_PREVISTA := PKG_API.FEC(j, 'fecha_prevista', r.FECHA_PREVISTA);
    r.PRIORIDAD      := PKG_API.TXT(j, 'prioridad', r.PRIORIDAD);
    r.ESTADO         := PKG_API.TXT(j, 'estado', r.ESTADO);
    r.MONTO          := PKG_API.NUM(j, 'monto', r.MONTO);
    PKG_API.PROPIO('CLIENTES', r.CLIENTE_ID);
    PKG_API.PROPIO('TECNICOS', r.TECNICO_ID);
  END;

  PROCEDURE LISTAR(p_token VARCHAR2) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.LISTA(DATOS(NULL));
  END;

  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB) IS
    r     ORDENES_TRABAJO%ROWTYPE;
    l_emp NUMBER;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    l_emp := PKG_API.EMPRESA;
    r.FECHA_APERTURA := TRUNC(SYSDATE);
    r.PRIORIDAD := 'Media';
    r.ESTADO := 'Abierta';
    r.MONTO := 0;
    APLICAR(PKG_API.CUERPO(p_body), r);
    -- Sin numero, se usa el prefijo de la empresa y el siguiente correlativo: OT-2451.
    IF r.NUMERO IS NULL THEN
      SELECT e.PREFIJO_OT || (NVL(MAX(TO_NUMBER(REGEXP_SUBSTR(o.NUMERO, '\d+$'))), 0) + 1)
        INTO r.NUMERO
        FROM EMPRESAS e
        LEFT JOIN ORDENES_TRABAJO o ON o.EMPRESA_ID = e.EMPRESA_ID
       WHERE e.EMPRESA_ID = l_emp
       GROUP BY e.PREFIJO_OT;
    END IF;
    INSERT INTO ORDENES_TRABAJO (EMPRESA_ID, NUMERO, CLIENTE_ID, TECNICO_ID, DESCRIPCION, FECHA_APERTURA,
                                 FECHA_PREVISTA, PRIORIDAD, ESTADO, MONTO)
    VALUES (l_emp, r.NUMERO, r.CLIENTE_ID, r.TECNICO_ID, r.DESCRIPCION, r.FECHA_APERTURA,
            r.FECHA_PREVISTA, r.PRIORIDAD, r.ESTADO, r.MONTO)
    RETURNING ORDEN_ID INTO r.ORDEN_ID;
    PKG_API.REGISTRAR('Orden creada: ' || r.NUMERO, 'success');
    COMMIT;
    PKG_API.UNO(DATOS(r.ORDEN_ID), 201);
  END;

  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB) IS
    r ORDENES_TRABAJO%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    SELECT * INTO r FROM ORDENES_TRABAJO WHERE ORDEN_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA FOR UPDATE;
    APLICAR(PKG_API.CUERPO(p_body), r);
    UPDATE ORDENES_TRABAJO
       SET NUMERO = r.NUMERO, CLIENTE_ID = r.CLIENTE_ID, TECNICO_ID = r.TECNICO_ID, DESCRIPCION = r.DESCRIPCION,
           FECHA_APERTURA = r.FECHA_APERTURA, FECHA_PREVISTA = r.FECHA_PREVISTA, PRIORIDAD = r.PRIORIDAD,
           ESTADO = r.ESTADO, MONTO = r.MONTO
     WHERE ORDEN_ID = p_id;
    PKG_API.REGISTRAR('Orden ' || r.NUMERO || ' modificada (' || r.ESTADO || ')',
                      CASE r.ESTADO WHEN 'Completada' THEN 'success' ELSE 'primary' END);
    COMMIT;
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER) IS
    l_numero ORDENES_TRABAJO.NUMERO%TYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    DELETE FROM ORDENES_TRABAJO WHERE ORDEN_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA RETURNING NUMERO INTO l_numero;
    IF SQL%ROWCOUNT = 0 THEN
      PKG_API.FALLAR(404, 'Registro no encontrado');
    END IF;
    PKG_API.REGISTRAR('Orden eliminada: ' || l_numero, 'warning');
    COMMIT;
    PKG_API.RESPONDER(204, NULL);
  END;
END PKG_ORDENES;
/

-- ----- MANTENIMIENTOS -----

CREATE OR REPLACE PACKAGE PKG_MANTENIMIENTOS AS
  PROCEDURE LISTAR(p_token VARCHAR2);
  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER);
  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB);
  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB);
  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER);
END PKG_MANTENIMIENTOS;
/

CREATE OR REPLACE PACKAGE BODY PKG_MANTENIMIENTOS AS
  FUNCTION DATOS(p_id NUMBER) RETURN CLOB IS
    l     CLOB;
    l_emp NUMBER := PKG_API.EMPRESA;
  BEGIN
    SELECT JSON_ARRAYAGG(JSON_OBJECT(
             'id' VALUE MANTENIMIENTO_ID, 'equipo_id' VALUE EQUIPO_ID, 'equipo' VALUE EQUIPO,
             'cliente_id' VALUE CLIENTE_ID, 'cliente' VALUE CLIENTE, 'tecnico_id' VALUE TECNICO_ID,
             'tecnico' VALUE TECNICO, 'frecuencia' VALUE FRECUENCIA,
             'fecha_proximo' VALUE TO_CHAR(FECHA_PROXIMO, 'YYYY-MM-DD'),
             'fecha_ultimo' VALUE TO_CHAR(FECHA_ULTIMO, 'YYYY-MM-DD'),
             'estado' VALUE ESTADO, 'estado_actual' VALUE ESTADO_ACTUAL
             RETURNING CLOB) FORMAT JSON ORDER BY FECHA_PROXIMO RETURNING CLOB)
      INTO l
      FROM V_MANTENIMIENTOS
     WHERE EMPRESA_ID = l_emp
       AND (p_id IS NULL OR MANTENIMIENTO_ID = p_id);
    RETURN l;
  END;

  PROCEDURE APLICAR(j JSON_OBJECT_T, r IN OUT NOCOPY MANTENIMIENTOS%ROWTYPE) IS
  BEGIN
    r.EQUIPO_ID     := PKG_API.NUM(j, 'equipo_id', r.EQUIPO_ID);
    r.TECNICO_ID    := PKG_API.NUM(j, 'tecnico_id', r.TECNICO_ID);
    r.FRECUENCIA    := PKG_API.TXT(j, 'frecuencia', r.FRECUENCIA);
    r.FECHA_PROXIMO := PKG_API.FEC(j, 'fecha_proximo', r.FECHA_PROXIMO);
    r.FECHA_ULTIMO  := PKG_API.FEC(j, 'fecha_ultimo', r.FECHA_ULTIMO);
    r.ESTADO        := PKG_API.TXT(j, 'estado', r.ESTADO);
    PKG_API.PROPIO('EQUIPOS', r.EQUIPO_ID);
    PKG_API.PROPIO('TECNICOS', r.TECNICO_ID);
  END;

  PROCEDURE LISTAR(p_token VARCHAR2) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.LISTA(DATOS(NULL));
  END;

  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB) IS
    r MANTENIMIENTOS%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    r.FRECUENCIA := 'Mensual';
    r.ESTADO := 'Programado';
    APLICAR(PKG_API.CUERPO(p_body), r);
    INSERT INTO MANTENIMIENTOS (EMPRESA_ID, EQUIPO_ID, TECNICO_ID, FRECUENCIA, FECHA_PROXIMO, FECHA_ULTIMO, ESTADO)
    VALUES (PKG_API.EMPRESA, r.EQUIPO_ID, r.TECNICO_ID, r.FRECUENCIA, r.FECHA_PROXIMO, r.FECHA_ULTIMO, r.ESTADO)
    RETURNING MANTENIMIENTO_ID INTO r.MANTENIMIENTO_ID;
    PKG_API.REGISTRAR('Mantenimiento programado para el ' || TO_CHAR(r.FECHA_PROXIMO, 'DD/MM/YYYY'), 'success');
    COMMIT;
    PKG_API.UNO(DATOS(r.MANTENIMIENTO_ID), 201);
  END;

  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB) IS
    r MANTENIMIENTOS%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    SELECT * INTO r FROM MANTENIMIENTOS WHERE MANTENIMIENTO_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA FOR UPDATE;
    APLICAR(PKG_API.CUERPO(p_body), r);
    UPDATE MANTENIMIENTOS
       SET EQUIPO_ID = r.EQUIPO_ID, TECNICO_ID = r.TECNICO_ID, FRECUENCIA = r.FRECUENCIA,
           FECHA_PROXIMO = r.FECHA_PROXIMO, FECHA_ULTIMO = r.FECHA_ULTIMO, ESTADO = r.ESTADO
     WHERE MANTENIMIENTO_ID = p_id;
    PKG_API.REGISTRAR('Mantenimiento modificado (' || r.ESTADO || ')', 'teal');
    COMMIT;
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER) IS
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    DELETE FROM MANTENIMIENTOS WHERE MANTENIMIENTO_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA;
    IF SQL%ROWCOUNT = 0 THEN
      PKG_API.FALLAR(404, 'Registro no encontrado');
    END IF;
    PKG_API.REGISTRAR('Mantenimiento eliminado', 'warning');
    COMMIT;
    PKG_API.RESPONDER(204, NULL);
  END;
END PKG_MANTENIMIENTOS;
/

-- ----- PRODUCTOS (inventario) -----

CREATE OR REPLACE PACKAGE PKG_PRODUCTOS AS
  PROCEDURE LISTAR(p_token VARCHAR2);
  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER);
  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB);
  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB);
  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER);
END PKG_PRODUCTOS;
/

CREATE OR REPLACE PACKAGE BODY PKG_PRODUCTOS AS
  FUNCTION DATOS(p_id NUMBER) RETURN CLOB IS
    l     CLOB;
    l_emp NUMBER := PKG_API.EMPRESA;
  BEGIN
    SELECT JSON_ARRAYAGG(JSON_OBJECT(
             'id' VALUE PRODUCTO_ID, 'codigo' VALUE CODIGO, 'descripcion' VALUE DESCRIPCION,
             'categoria' VALUE CATEGORIA, 'stock' VALUE STOCK, 'minimo' VALUE MINIMO,
             'precio' VALUE PRECIO, 'alerta' VALUE ALERTA
             RETURNING CLOB) FORMAT JSON ORDER BY CODIGO RETURNING CLOB)
      INTO l
      FROM V_INVENTARIO
     WHERE EMPRESA_ID = l_emp
       AND (p_id IS NULL OR PRODUCTO_ID = p_id);
    RETURN l;
  END;

  PROCEDURE APLICAR(j JSON_OBJECT_T, r IN OUT NOCOPY PRODUCTOS%ROWTYPE) IS
  BEGIN
    r.CODIGO      := PKG_API.TXT(j, 'codigo', r.CODIGO);
    r.DESCRIPCION := PKG_API.TXT(j, 'descripcion', r.DESCRIPCION);
    r.CATEGORIA   := PKG_API.TXT(j, 'categoria', r.CATEGORIA);
    r.STOCK       := PKG_API.NUM(j, 'stock', r.STOCK);
    r.MINIMO      := PKG_API.NUM(j, 'minimo', r.MINIMO);
    r.PRECIO      := PKG_API.NUM(j, 'precio', r.PRECIO);
  END;

  PROCEDURE LISTAR(p_token VARCHAR2) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.LISTA(DATOS(NULL));
  END;

  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB) IS
    r PRODUCTOS%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    r.CATEGORIA := 'Repuestos';
    r.MINIMO := 0;
    APLICAR(PKG_API.CUERPO(p_body), r);
    INSERT INTO PRODUCTOS (EMPRESA_ID, CODIGO, DESCRIPCION, CATEGORIA, STOCK, MINIMO, PRECIO)
    VALUES (PKG_API.EMPRESA, r.CODIGO, r.DESCRIPCION, r.CATEGORIA, r.STOCK, r.MINIMO, r.PRECIO)
    RETURNING PRODUCTO_ID INTO r.PRODUCTO_ID;
    PKG_API.REGISTRAR('Producto creado: ' || r.CODIGO || ' ' || r.DESCRIPCION, 'success');
    COMMIT;
    PKG_API.UNO(DATOS(r.PRODUCTO_ID), 201);
  END;

  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB) IS
    r PRODUCTOS%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    SELECT * INTO r FROM PRODUCTOS WHERE PRODUCTO_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA FOR UPDATE;
    APLICAR(PKG_API.CUERPO(p_body), r);
    UPDATE PRODUCTOS
       SET CODIGO = r.CODIGO, DESCRIPCION = r.DESCRIPCION, CATEGORIA = r.CATEGORIA, STOCK = r.STOCK,
           MINIMO = r.MINIMO, PRECIO = r.PRECIO
     WHERE PRODUCTO_ID = p_id;
    IF r.STOCK <= r.MINIMO THEN
      PKG_API.REGISTRAR('Alerta: stock bajo de ' || r.DESCRIPCION, 'warning');
    ELSE
      PKG_API.REGISTRAR('Producto modificado: ' || r.CODIGO || ' ' || r.DESCRIPCION, 'primary');
    END IF;
    COMMIT;
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER) IS
    l_codigo PRODUCTOS.CODIGO%TYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    DELETE FROM PRODUCTOS WHERE PRODUCTO_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA RETURNING CODIGO INTO l_codigo;
    IF SQL%ROWCOUNT = 0 THEN
      PKG_API.FALLAR(404, 'Registro no encontrado');
    END IF;
    PKG_API.REGISTRAR('Producto eliminado: ' || l_codigo, 'warning');
    COMMIT;
    PKG_API.RESPONDER(204, NULL);
  END;
END PKG_PRODUCTOS;
/

-- ----- ACTIVIDADES -----

CREATE OR REPLACE PACKAGE PKG_ACTIVIDADES AS
  PROCEDURE LISTAR(p_token VARCHAR2);
  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER);
  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB);
  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB);
  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER);
END PKG_ACTIVIDADES;
/

CREATE OR REPLACE PACKAGE BODY PKG_ACTIVIDADES AS
  FUNCTION DATOS(p_id NUMBER) RETURN CLOB IS
    l     CLOB;
    l_emp NUMBER := PKG_API.EMPRESA;
  BEGIN
    SELECT JSON_ARRAYAGG(JSON_OBJECT(
             'id' VALUE a.ACTIVIDAD_ID, 'titulo' VALUE a.TITULO, 'tipo' VALUE a.TIPO,
             'tecnico_id' VALUE a.TECNICO_ID, 'responsable' VALUE t.NOMBRE,
             'fecha' VALUE TO_CHAR(a.FECHA, 'YYYY-MM-DD'), 'estado' VALUE a.ESTADO
             RETURNING CLOB) FORMAT JSON ORDER BY a.FECHA, a.ACTIVIDAD_ID RETURNING CLOB)
      INTO l
      FROM ACTIVIDADES a
      JOIN TECNICOS t ON t.TECNICO_ID = a.TECNICO_ID
     WHERE a.EMPRESA_ID = l_emp
       AND (p_id IS NULL OR a.ACTIVIDAD_ID = p_id);
    RETURN l;
  END;

  PROCEDURE APLICAR(j JSON_OBJECT_T, r IN OUT NOCOPY ACTIVIDADES%ROWTYPE) IS
  BEGIN
    r.TECNICO_ID := PKG_API.NUM(j, 'tecnico_id', r.TECNICO_ID);
    r.TITULO     := PKG_API.TXT(j, 'titulo', r.TITULO);
    r.TIPO       := PKG_API.TXT(j, 'tipo', r.TIPO);
    r.FECHA      := PKG_API.FEC(j, 'fecha', r.FECHA);
    r.ESTADO     := PKG_API.TXT(j, 'estado', r.ESTADO);
    PKG_API.PROPIO('TECNICOS', r.TECNICO_ID);
  END;

  PROCEDURE LISTAR(p_token VARCHAR2) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.LISTA(DATOS(NULL));
  END;

  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB) IS
    r ACTIVIDADES%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    r.TIPO := 'Visita';
    r.ESTADO := 'Pendiente';
    APLICAR(PKG_API.CUERPO(p_body), r);
    INSERT INTO ACTIVIDADES (EMPRESA_ID, TECNICO_ID, TITULO, TIPO, FECHA, ESTADO)
    VALUES (PKG_API.EMPRESA, r.TECNICO_ID, r.TITULO, r.TIPO, r.FECHA, r.ESTADO)
    RETURNING ACTIVIDAD_ID INTO r.ACTIVIDAD_ID;
    PKG_API.REGISTRAR('Actividad creada: ' || r.TITULO, 'success');
    COMMIT;
    PKG_API.UNO(DATOS(r.ACTIVIDAD_ID), 201);
  END;

  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB) IS
    r ACTIVIDADES%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    SELECT * INTO r FROM ACTIVIDADES WHERE ACTIVIDAD_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA FOR UPDATE;
    APLICAR(PKG_API.CUERPO(p_body), r);
    UPDATE ACTIVIDADES
       SET TECNICO_ID = r.TECNICO_ID, TITULO = r.TITULO, TIPO = r.TIPO, FECHA = r.FECHA, ESTADO = r.ESTADO
     WHERE ACTIVIDAD_ID = p_id;
    PKG_API.REGISTRAR('Actividad modificada: ' || r.TITULO, 'primary');
    COMMIT;
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER) IS
    l_titulo ACTIVIDADES.TITULO%TYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    DELETE FROM ACTIVIDADES WHERE ACTIVIDAD_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA RETURNING TITULO INTO l_titulo;
    IF SQL%ROWCOUNT = 0 THEN
      PKG_API.FALLAR(404, 'Registro no encontrado');
    END IF;
    PKG_API.REGISTRAR('Actividad eliminada: ' || l_titulo, 'warning');
    COMMIT;
    PKG_API.RESPONDER(204, NULL);
  END;
END PKG_ACTIVIDADES;
/

-- ----- GASTOS -----

CREATE OR REPLACE PACKAGE PKG_GASTOS AS
  PROCEDURE LISTAR(p_token VARCHAR2);
  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER);
  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB);
  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB);
  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER);
END PKG_GASTOS;
/

CREATE OR REPLACE PACKAGE BODY PKG_GASTOS AS
  FUNCTION DATOS(p_id NUMBER) RETURN CLOB IS
    l     CLOB;
    l_emp NUMBER := PKG_API.EMPRESA;
  BEGIN
    SELECT JSON_ARRAYAGG(JSON_OBJECT(
             'id' VALUE GASTO_ID, 'fecha' VALUE TO_CHAR(FECHA, 'YYYY-MM-DD'),
             'concepto' VALUE CONCEPTO, 'monto' VALUE MONTO
             RETURNING CLOB) FORMAT JSON ORDER BY FECHA DESC, GASTO_ID DESC RETURNING CLOB)
      INTO l
      FROM GASTOS
     WHERE EMPRESA_ID = l_emp
       AND (p_id IS NULL OR GASTO_ID = p_id);
    RETURN l;
  END;

  PROCEDURE APLICAR(j JSON_OBJECT_T, r IN OUT NOCOPY GASTOS%ROWTYPE) IS
  BEGIN
    r.FECHA    := PKG_API.FEC(j, 'fecha', r.FECHA);
    r.CONCEPTO := PKG_API.TXT(j, 'concepto', r.CONCEPTO);
    r.MONTO    := PKG_API.NUM(j, 'monto', r.MONTO);
  END;

  PROCEDURE LISTAR(p_token VARCHAR2) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.LISTA(DATOS(NULL));
  END;

  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB) IS
    r GASTOS%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    r.FECHA := TRUNC(SYSDATE);
    APLICAR(PKG_API.CUERPO(p_body), r);
    INSERT INTO GASTOS (EMPRESA_ID, FECHA, CONCEPTO, MONTO)
    VALUES (PKG_API.EMPRESA, r.FECHA, r.CONCEPTO, r.MONTO)
    RETURNING GASTO_ID INTO r.GASTO_ID;
    PKG_API.REGISTRAR('Gasto registrado: ' || r.CONCEPTO, 'success');
    COMMIT;
    PKG_API.UNO(DATOS(r.GASTO_ID), 201);
  END;

  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB) IS
    r GASTOS%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    SELECT * INTO r FROM GASTOS WHERE GASTO_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA FOR UPDATE;
    APLICAR(PKG_API.CUERPO(p_body), r);
    UPDATE GASTOS SET FECHA = r.FECHA, CONCEPTO = r.CONCEPTO, MONTO = r.MONTO WHERE GASTO_ID = p_id;
    PKG_API.REGISTRAR('Gasto modificado: ' || r.CONCEPTO, 'primary');
    COMMIT;
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER) IS
    l_concepto GASTOS.CONCEPTO%TYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    DELETE FROM GASTOS WHERE GASTO_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA RETURNING CONCEPTO INTO l_concepto;
    IF SQL%ROWCOUNT = 0 THEN
      PKG_API.FALLAR(404, 'Registro no encontrado');
    END IF;
    PKG_API.REGISTRAR('Gasto eliminado: ' || l_concepto, 'warning');
    COMMIT;
    PKG_API.RESPONDER(204, NULL);
  END;
END PKG_GASTOS;
/

-- ----- USUARIOS (consulta cualquier rol; modifica solo un administrador) -----

CREATE OR REPLACE PACKAGE PKG_USUARIOS AS
  PROCEDURE LISTAR(p_token VARCHAR2);
  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER);
  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB);
  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB);
  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER);
  PROCEDURE PROVISORIA(p_token VARCHAR2, p_id NUMBER);
END PKG_USUARIOS;
/

CREATE OR REPLACE PACKAGE BODY PKG_USUARIOS AS
  FUNCTION DATOS(p_id NUMBER) RETURN CLOB IS
    l     CLOB;
    l_emp NUMBER := PKG_API.EMPRESA;
  BEGIN
    SELECT JSON_ARRAYAGG(JSON_OBJECT(
             'id' VALUE u.USUARIO_ID, 'nombre' VALUE u.NOMBRE, 'username' VALUE u.USERNAME, 'email' VALUE u.EMAIL,
             'rol_id' VALUE u.ROL_ID, 'rol' VALUE r.NOMBRE, 'estado' VALUE u.ESTADO,
             'bloqueado' VALUE CASE WHEN u.BLOQUEADO_HASTA > SYSTIMESTAMP THEN 'true' ELSE 'false' END FORMAT JSON,
             'ultimo_acceso' VALUE TO_CHAR(FROM_TZ(u.ULTIMO_ACCESO, TO_CHAR(SYSTIMESTAMP, 'TZH:TZM')), 'YYYY-MM-DD"T"HH24:MI:SSTZH:TZM')
             RETURNING CLOB) FORMAT JSON ORDER BY u.NOMBRE RETURNING CLOB)
      INTO l
      FROM USUARIOS u
      JOIN ROLES r ON r.ROL_ID = u.ROL_ID
     WHERE u.EMPRESA_ID = l_emp
       AND (p_id IS NULL OR u.USUARIO_ID = p_id);
    RETURN l;
  END;

  PROCEDURE APLICAR(j JSON_OBJECT_T, r IN OUT NOCOPY USUARIOS%ROWTYPE) IS
  BEGIN
    r.NOMBRE   := PKG_API.TXT(j, 'nombre', r.NOMBRE);
    r.USERNAME := PKG_API.TXT(j, 'username', r.USERNAME);
    r.EMAIL    := PKG_API.TXT(j, 'email', r.EMAIL);
    r.ROL_ID   := PKG_API.NUM(j, 'rol_id', r.ROL_ID);
    r.ESTADO   := PKG_API.TXT(j, 'estado', r.ESTADO);
  END;

  -- Agrega la contrasena provisoria al JSON del usuario: se muestra una sola vez al administrador.
  FUNCTION CON_PROVISORIA(p_id NUMBER, p_clave VARCHAR2) RETURN CLOB IS
    o JSON_OBJECT_T := JSON_OBJECT_T(PKG_API.PRIMERO(DATOS(p_id)));
  BEGIN
    o.put('clave_provisoria', p_clave);
    RETURN o.to_clob;
  END;

  PROCEDURE LISTAR(p_token VARCHAR2) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.LISTA(DATOS(NULL));
  END;

  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB) IS
    r       USUARIOS%ROWTYPE;
    l_clave VARCHAR2(12);
  BEGIN
    PKG_API.SESION(p_token, 'admin');
    r.ESTADO := 'Activo';
    APLICAR(PKG_API.CUERPO(p_body), r);
    INSERT INTO USUARIOS (EMPRESA_ID, ROL_ID, NOMBRE, USERNAME, EMAIL, ESTADO)
    VALUES (PKG_API.EMPRESA, r.ROL_ID, r.NOMBRE, r.USERNAME, r.EMAIL, r.ESTADO)
    RETURNING USUARIO_ID INTO r.USUARIO_ID;
    l_clave := PKG_AUTH.NUEVA_PROVISORIA(r.USUARIO_ID);
    PKG_API.REGISTRAR('Usuario creado: ' || r.NOMBRE, 'success');
    COMMIT;
    PKG_API.RESPONDER(201, CON_PROVISORIA(r.USUARIO_ID, l_clave));
  END;

  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB) IS
    r          USUARIOS%ROWTYPE;
    l_rol_prev NUMBER;
  BEGIN
    PKG_API.SESION(p_token, 'admin');
    SELECT * INTO r FROM USUARIOS WHERE USUARIO_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA FOR UPDATE;
    l_rol_prev := r.ROL_ID;
    APLICAR(PKG_API.CUERPO(p_body), r);
    IF p_id = PKG_API.USUARIO AND (r.ESTADO <> 'Activo' OR r.ROL_ID <> l_rol_prev) THEN
      PKG_API.FALLAR(409, 'No podés suspenderte ni cambiar tu propio rol');
    END IF;
    UPDATE USUARIOS
       SET NOMBRE = r.NOMBRE, USERNAME = r.USERNAME, EMAIL = r.EMAIL, ROL_ID = r.ROL_ID, ESTADO = r.ESTADO
     WHERE USUARIO_ID = p_id;
    -- Suspender cierra todas las sesiones del usuario.
    IF r.ESTADO = 'Suspendido' THEN
      DELETE FROM SESIONES WHERE USUARIO_ID = p_id;
    END IF;
    PKG_API.REGISTRAR('Usuario modificado: ' || r.NOMBRE || ' (' || r.ESTADO || ')', 'primary');
    COMMIT;
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER) IS
    l_nombre USUARIOS.NOMBRE%TYPE;
  BEGIN
    PKG_API.SESION(p_token, 'admin');
    IF p_id = PKG_API.USUARIO THEN
      PKG_API.FALLAR(409, 'No podés eliminar tu propio usuario');
    END IF;
    DELETE FROM USUARIOS WHERE USUARIO_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA RETURNING NOMBRE INTO l_nombre;
    IF SQL%ROWCOUNT = 0 THEN
      PKG_API.FALLAR(404, 'Registro no encontrado');
    END IF;
    PKG_API.REGISTRAR('Usuario eliminado: ' || l_nombre, 'warning');
    COMMIT;
    PKG_API.RESPONDER(204, NULL);
  END;

  PROCEDURE PROVISORIA(p_token VARCHAR2, p_id NUMBER) IS
    r       USUARIOS%ROWTYPE;
    l_clave VARCHAR2(12);
  BEGIN
    PKG_API.SESION(p_token, 'admin');
    SELECT * INTO r FROM USUARIOS WHERE USUARIO_ID = p_id AND EMPRESA_ID = PKG_API.EMPRESA FOR UPDATE;
    IF r.ESTADO = 'Suspendido' THEN
      PKG_API.FALLAR(409, 'La cuenta está suspendida: reactivala antes de generar una contraseña provisoria');
    END IF;
    l_clave := PKG_AUTH.NUEVA_PROVISORIA(p_id);
    -- Es un restablecimiento: la clave anterior deja de valer y se cierran las sesiones abiertas.
    UPDATE USUARIOS SET PASSWORD_HASH = NULL WHERE USUARIO_ID = p_id;
    DELETE FROM SESIONES WHERE USUARIO_ID = p_id;
    PKG_API.REGISTRAR('Contraseña provisoria generada para ' || r.NOMBRE, 'primary');
    COMMIT;
    PKG_API.RESPONDER(200, CON_PROVISORIA(p_id, l_clave));
  END;
END PKG_USUARIOS;
/

-- ----- NOTIFICACIONES (cada usuario ve las suyas y las generales, USUARIO_ID nulo) -----

CREATE OR REPLACE PACKAGE PKG_NOTIFICACIONES AS
  PROCEDURE LISTAR(p_token VARCHAR2);
  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER);
  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB);
  -- Solo cambia "leida"; lo puede hacer cualquier rol.
  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB);
  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER);
END PKG_NOTIFICACIONES;
/

CREATE OR REPLACE PACKAGE BODY PKG_NOTIFICACIONES AS
  FUNCTION DATOS(p_id NUMBER) RETURN CLOB IS
    l     CLOB;
    l_emp NUMBER := PKG_API.EMPRESA;
    l_usu NUMBER := PKG_API.USUARIO;
  BEGIN
    SELECT JSON_ARRAYAGG(JSON_OBJECT(
             'id' VALUE NOTIFICACION_ID, 'mensaje' VALUE MENSAJE, 'usuario_id' VALUE USUARIO_ID,
             'leida' VALUE CASE LEIDA WHEN 1 THEN 'true' ELSE 'false' END FORMAT JSON,
             'creado_en' VALUE TO_CHAR(FROM_TZ(CREADO_EN, TO_CHAR(SYSTIMESTAMP, 'TZH:TZM')), 'YYYY-MM-DD"T"HH24:MI:SSTZH:TZM')
             RETURNING CLOB) FORMAT JSON ORDER BY NOTIFICACION_ID DESC RETURNING CLOB)
      INTO l
      FROM (SELECT * FROM NOTIFICACIONES
             WHERE EMPRESA_ID = l_emp
               AND (USUARIO_ID IS NULL OR USUARIO_ID = l_usu)
               AND (p_id IS NULL OR NOTIFICACION_ID = p_id)
             ORDER BY NOTIFICACION_ID DESC
             FETCH FIRST 50 ROWS ONLY);
    RETURN l;
  END;

  PROCEDURE LISTAR(p_token VARCHAR2) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.LISTA(DATOS(NULL));
  END;

  PROCEDURE OBTENER(p_token VARCHAR2, p_id NUMBER) IS
  BEGIN
    PKG_API.SESION(p_token);
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE CREAR(p_token VARCHAR2, p_body BLOB) IS
    j    JSON_OBJECT_T;
    r    NOTIFICACIONES%ROWTYPE;
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    j := PKG_API.CUERPO(p_body);
    r.MENSAJE := PKG_API.TXT(j, 'mensaje');
    r.USUARIO_ID := PKG_API.NUM(j, 'usuario_id');
    PKG_API.PROPIO('USUARIOS', r.USUARIO_ID);
    INSERT INTO NOTIFICACIONES (EMPRESA_ID, USUARIO_ID, MENSAJE)
    VALUES (PKG_API.EMPRESA, r.USUARIO_ID, r.MENSAJE)
    RETURNING NOTIFICACION_ID INTO r.NOTIFICACION_ID;
    COMMIT;
    -- Una notificacion para otro usuario no es visible para quien la crea: se devuelve el id.
    IF r.USUARIO_ID IS NULL OR r.USUARIO_ID = PKG_API.USUARIO THEN
      PKG_API.UNO(DATOS(r.NOTIFICACION_ID), 201);
    ELSE
      PKG_API.RESPONDER(201, '{"id":' || r.NOTIFICACION_ID || '}');
    END IF;
  END;

  PROCEDURE ACTUALIZAR(p_token VARCHAR2, p_id NUMBER, p_body BLOB) IS
    j       JSON_OBJECT_T;
    l_leida NUMBER(1) := 0;
  BEGIN
    PKG_API.SESION(p_token);
    j := PKG_API.CUERPO(p_body);
    IF NOT j.has('leida') THEN
      PKG_API.FALLAR(400, 'Solo se puede modificar el campo leida');
    END IF;
    IF j.get_boolean('leida') THEN
      l_leida := 1;
    END IF;
    UPDATE NOTIFICACIONES
       SET LEIDA = l_leida
     WHERE NOTIFICACION_ID = p_id
       AND EMPRESA_ID = PKG_API.EMPRESA
       AND (USUARIO_ID IS NULL OR USUARIO_ID = PKG_API.USUARIO);
    IF SQL%ROWCOUNT = 0 THEN
      PKG_API.FALLAR(404, 'Registro no encontrado');
    END IF;
    COMMIT;
    PKG_API.UNO(DATOS(p_id));
  END;

  PROCEDURE ELIMINAR(p_token VARCHAR2, p_id NUMBER) IS
  BEGIN
    PKG_API.SESION(p_token, 'escribir');
    DELETE FROM NOTIFICACIONES
     WHERE NOTIFICACION_ID = p_id
       AND EMPRESA_ID = PKG_API.EMPRESA
       AND (USUARIO_ID IS NULL OR USUARIO_ID = PKG_API.USUARIO);
    IF SQL%ROWCOUNT = 0 THEN
      PKG_API.FALLAR(404, 'Registro no encontrado');
    END IF;
    COMMIT;
    PKG_API.RESPONDER(204, NULL);
  END;
END PKG_NOTIFICACIONES;
/

-- ===================================================================================
-- Modulo ORDS gesnova.api. DEFINE_MODULE reemplaza el modulo completo si ya existe.
-- Cada handler llama al paquete y, ante cualquier error, responde con PKG_API.ERROR_HTTP.
-- ===================================================================================

DECLARE
  c_modulo CONSTANT VARCHAR2(30) := 'gesnova.api';

  PROCEDURE plantilla(p_patron VARCHAR2) IS
  BEGIN
    ORDS.DEFINE_TEMPLATE(p_module_name => c_modulo, p_pattern => p_patron);
  END;

  PROCEDURE handler(p_patron VARCHAR2, p_metodo VARCHAR2, p_llamada VARCHAR2) IS
  BEGIN
    ORDS.DEFINE_HANDLER(
      p_module_name => c_modulo,
      p_pattern     => p_patron,
      p_method      => p_metodo,
      p_source_type => ORDS.SOURCE_TYPE_PLSQL,
      p_source      => 'BEGIN ' || p_llamada || '; EXCEPTION WHEN OTHERS THEN PKG_API.ERROR_HTTP; END;');
    ORDS.DEFINE_PARAMETER(
      p_module_name        => c_modulo,
      p_pattern            => p_patron,
      p_method             => p_metodo,
      p_name               => 'X-Gesnova-Token',
      p_bind_variable_name => 'token',
      p_source_type        => 'HEADER',
      p_param_type         => 'STRING',
      p_access_method      => 'IN');
  END;

  PROCEDURE parametro(p_patron VARCHAR2, p_nombre VARCHAR2) IS
  BEGIN
    ORDS.DEFINE_PARAMETER(
      p_module_name        => c_modulo,
      p_pattern            => p_patron,
      p_method             => 'GET',
      p_name               => p_nombre,
      p_bind_variable_name => p_nombre,
      p_source_type        => 'URI',
      p_param_type         => 'STRING',
      p_access_method      => 'IN');
  END;

  PROCEDURE crud(p_recurso VARCHAR2, p_paquete VARCHAR2) IS
  BEGIN
    plantilla(p_recurso);
    plantilla(p_recurso || '/:id');
    handler(p_recurso, 'GET', p_paquete || '.LISTAR(:token)');
    handler(p_recurso, 'POST', p_paquete || '.CREAR(:token, :body)');
    handler(p_recurso || '/:id', 'GET', p_paquete || '.OBTENER(:token, :id)');
    handler(p_recurso || '/:id', 'PUT', p_paquete || '.ACTUALIZAR(:token, :id, :body)');
    handler(p_recurso || '/:id', 'DELETE', p_paquete || '.ELIMINAR(:token, :id)');
  END;
BEGIN
  ORDS.DEFINE_MODULE(
    p_module_name    => c_modulo,
    p_base_path      => '/api/',
    p_items_per_page => 0,
    p_status         => 'PUBLISHED',
    p_comments       => 'API de GESNOVA. Ver database/gesnova_api.sql');

  plantilla('auth/login');
  handler('auth/login', 'POST', 'PKG_AUTH.LOGIN(:body)');
  plantilla('auth/registro');
  handler('auth/registro', 'POST', 'PKG_AUTH.REGISTRO(:body)');
  plantilla('auth/logout');
  handler('auth/logout', 'POST', 'PKG_AUTH.LOGOUT(:token)');
  plantilla('auth/yo');
  handler('auth/yo', 'GET', 'PKG_AUTH.YO(:token)');
  plantilla('auth/clave');
  handler('auth/clave', 'POST', 'PKG_AUTH.CAMBIAR_CLAVE(:token, :body)');

  crud('sucursales', 'PKG_SUCURSALES');
  crud('tecnicos', 'PKG_TECNICOS');
  crud('clientes', 'PKG_CLIENTES');
  crud('proveedores', 'PKG_PROVEEDORES');
  crud('servicios', 'PKG_SERVICIOS');
  crud('equipos', 'PKG_EQUIPOS');
  crud('ordenes', 'PKG_ORDENES');
  crud('mantenimientos', 'PKG_MANTENIMIENTOS');
  crud('productos', 'PKG_PRODUCTOS');
  crud('actividades', 'PKG_ACTIVIDADES');
  crud('gastos', 'PKG_GASTOS');
  crud('usuarios', 'PKG_USUARIOS');
  crud('notificaciones', 'PKG_NOTIFICACIONES');
  plantilla('usuarios/:id/provisoria');
  handler('usuarios/:id/provisoria', 'POST', 'PKG_USUARIOS.PROVISORIA(:token, :id)');

  plantilla('roles');
  handler('roles', 'GET', 'PKG_GENERAL.LISTAR_ROLES(:token)');
  plantilla('categorias');
  handler('categorias', 'GET', 'PKG_GENERAL.LISTAR_CATEGORIAS(:token)');
  plantilla('empresa');
  handler('empresa', 'GET', 'PKG_GENERAL.OBTENER_EMPRESA(:token)');
  handler('empresa', 'PUT', 'PKG_GENERAL.ACTUALIZAR_EMPRESA(:token, :body)');
  plantilla('bitacora');
  handler('bitacora', 'GET', 'PKG_GENERAL.LISTAR_BITACORA(:token)');
  plantilla('reportes/calendario');
  handler('reportes/calendario', 'GET', 'PKG_GENERAL.CALENDARIO(:token, :desde, :hasta)');
  plantilla('reportes/resumen');
  handler('reportes/resumen', 'GET', 'PKG_GENERAL.RESUMEN(:token, :meses)');
  -- Parametros de consulta opcionales, declarados para que lleguen como NULL si no se envian.
  parametro('reportes/calendario', 'desde');
  parametro('reportes/calendario', 'hasta');
  parametro('reportes/resumen', 'meses');

  COMMIT;
END;
/

-- ===== Comprobacion =====

SELECT (SELECT COUNT(*) FROM USER_OBJECTS
         WHERE OBJECT_TYPE IN ('PACKAGE', 'PACKAGE BODY') AND OBJECT_NAME LIKE 'PKG\_%' ESCAPE '\'
           AND STATUS = 'VALID') AS OBJETOS_VALIDOS,
       (SELECT COUNT(*) FROM USER_OBJECTS
         WHERE OBJECT_TYPE IN ('PACKAGE', 'PACKAGE BODY') AND OBJECT_NAME LIKE 'PKG\_%' ESCAPE '\'
           AND STATUS <> 'VALID') AS OBJETOS_INVALIDOS,
       (SELECT COUNT(*) FROM USER_ORDS_HANDLERS h
          JOIN USER_ORDS_TEMPLATES t ON t.ID = h.TEMPLATE_ID
          JOIN USER_ORDS_MODULES m ON m.ID = t.MODULE_ID
         WHERE m.NAME = 'gesnova.api') AS ENDPOINTS,
       -- Mayor que 0: los tokens y las sales usan DBMS_CRYPTO. En 0, PKG_API.ALEATORIO usa el respaldo
       -- DBMS_RANDOM, que no es criptografico: conviene pedir GRANT EXECUTE ON DBMS_CRYPTO al esquema.
       (SELECT COUNT(*) FROM ALL_TAB_PRIVS
         WHERE TABLE_NAME = 'DBMS_CRYPTO' AND PRIVILEGE = 'EXECUTE' AND GRANTEE IN (USER, 'PUBLIC')) AS DBMS_CRYPTO_DIRECTO
FROM DUAL;

-- Si hay objetos invalidos, esta consulta muestra la linea y el error de compilacion.
SELECT NAME, TYPE, LINE, POSITION, TEXT FROM USER_ERRORS WHERE NAME LIKE 'PKG\_%' ESCAPE '\' ORDER BY NAME, TYPE, SEQUENCE;
