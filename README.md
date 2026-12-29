# WeekToLife

Aplicación web para organizar objetivos, metas y actividades, y registrar cada día si las cumpliste. Incluye vistas diaria, semanal y mensual, y un reporte semanal.

## Requisitos

- **Node.js 22 o superior** (incluye `npm`).
- **MongoDB**, en local (`mongodb://127.0.0.1:27017`) o en MongoDB Atlas.
- Un navegador moderno.
- Para las pruebas no hace falta tener MongoDB instalada: `mongodb-memory-server` levanta una base temporal sola.

## Instalación

Clona el repositorio y entra a la carpeta del proyecto:

```bash
git clone https://github.com/nicolasarielmartin-netizen/WeektoLife.git
cd WeektoLife
```

### 1. Configura el servidor

```bash
cd server
npm install
```

Crea tu archivo de variables a partir de la plantilla:

```powershell
Copy-Item .env.example .env
```

En Linux o macOS usa `cp .env.example .env`. Luego edita `server/.env` y completa los valores (ver la tabla de abajo).

Para generar un `JWT_SECRET` seguro:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 2. Configura el cliente

```bash
cd ../client
npm install
```

### 3. Ejecuta la aplicación

Necesitas dos terminales.

**Terminal 1, servidor** (puerto 4000):

```bash
cd server
npm run dev
```

**Terminal 2, cliente** (puerto 5173):

```bash
cd client
npm run dev
```

Abre http://localhost:5173 en el navegador, regístrate o inicia sesión.

## Variables de entorno

Archivo: `server/.env`. La plantilla está en `server/.env.example`.

| Variable | Descripción | Ejemplo |
|---|---|---|
| `PORT` | Puerto del servidor. Debe ser `4000`, porque el proxy de Vite (`client/vite.config.js`) lo usa para reenviar `/api`. | `4000` |
| `MONGO_URI` | Cadena de conexión a MongoDB. | `mongodb://127.0.0.1:27017/weektolife` |
| `JWT_SECRET` | Clave para firmar los tokens de sesión. Usa un valor aleatorio largo. Nunca la subas al repositorio. | `a3f9...` (48 bytes en hexadecimal) |
| `CLIENT_ORIGIN` | Dirección del cliente permitida por CORS. Debe coincidir exactamente con la que ves en el navegador, sin barra final. | `http://localhost:5173` |

El servidor no arranca si faltan `CLIENT_ORIGIN` o `JWT_SECRET`.

## Scripts

| Carpeta | Comando | Qué hace |
|---|---|---|
| `server` | `npm run dev` | Inicia el servidor con recarga automática (nodemon). |
| `server` | `npm start` | Inicia el servidor sin recarga automática. |
| `server` | `npm test` | Ejecuta las pruebas de la API con el test runner de Node. |
| `client` | `npm run dev` | Inicia el cliente en modo desarrollo (Vite). |
| `client` | `npm run build` | Genera la versión de producción en `client/dist`. |
| `client` | `npm run lint` | Revisa el código con oxlint. |
| `client` | `npm run preview` | Sirve la versión construida para revisarla localmente. |

## Estructura

```
server/src/
├── index.js              # Arranque: carga .env, conecta a MongoDB y escucha el puerto
├── app.js                # Express: CORS, límite de intentos y rutas
├── crud.js               # Operaciones genéricas de objetivos, metas y actividades
├── models/index.js       # Esquemas de Mongoose (User, Objective, Goal, Activity, Completion)
├── middleware/auth.js    # requireAuth: valida el token
├── routes/
│   ├── activities.js     # Actividades
│   ├── auth.js           # Registro e inicio de sesión
│   ├── completions.js    # Cumplimientos diarios
│   └── reports.js        # Reporte semanal
└── utils/
    ├── tokens.js         # signToken: firma los JWT
    ├── dates.js          # isDay: valida fechas YYYY-MM-DD
    └── refs.js           # Validación de referencias entre documentos

server/test/
├── api.test.js           # Autenticación, CORS, registro, login y aislamiento
└── completions.test.js   # Cumplimientos, actividades únicas y repetibles, reportes

client/src/
├── App.jsx               # Vistas y lógica principal
├── api.js                # Cliente HTTP con el token
└── components/           # Componentes de la interfaz
```

## Autenticación

- Al iniciar sesión, el servidor devuelve un token JWT válido 7 días.
- El cliente guarda el token en `localStorage` con la clave `weektolife_token` y lo envía en el encabezado `Authorization: Bearer <token>`.
- Cada token incluye una versión (`tokenVersion`) del usuario. Si la versión cambia, los tokens anteriores dejan de funcionar.
- Cada consulta filtra por el usuario autenticado, así que un usuario no puede ver ni modificar datos de otro.

## Problemas frecuentes

| Síntoma | Causa probable | Solución |
|---|---|---|
| `502 (Bad Gateway)` en `/api/...` | El servidor no está corriendo o no usa el puerto 4000. | Revisa la terminal del servidor y el valor de `PORT`. |
| `401 (Unauthorized)` con "Sesión no válida o vencida" | El token es inválido, vencido o es de una configuración anterior. | Inicia sesión otra vez. Si persiste, borra `weektolife_token` en el Local Storage del navegador. |
| El servidor se detiene al arrancar con un error "Falta ..." | Falta `CLIENT_ORIGIN` o `JWT_SECRET` en `server/.env`. | Define `CLIENT_ORIGIN=http://localhost:5173` y un `JWT_SECRET` aleatorio. Luego reinicia el servidor. |
| Error de CORS en el navegador | `CLIENT_ORIGIN` no coincide con la URL del cliente. | Compara el valor con la barra de direcciones y corrige el archivo `.env`. |
| No conecta a MongoDB | `MONGO_URI` incorrecta o la base no está activa. | Verifica la cadena de conexión y que MongoDB esté corriendo. |
| `429 (Too Many Requests)` al iniciar sesión | Superaste 10 intentos de login fallidos en 15 minutos. | Espera 15 minutos y vuelve a intentarlo. |

## Notas de desarrollo

- Las pruebas de la API están en `server/test/` y se ejecutan con `npm test`. Cubren registro, login, revocación de tokens, aislamiento entre usuarios, CORS, cumplimientos (autenticación, propiedad, validación de fechas y valores), duplicados en actividades no repetibles y reportes semanales.
- Las actividades tienen el campo `repeatable`. Si es `false` (por defecto), solo admiten un cumplimiento por día y el segundo responde 409. Si es `true`, cada registro suma su `value`. El índice único de MongoDB impide duplicados aunque lleguen peticiones simultáneas. Antes de desplegar sobre una base con datos reales, revisa que no haya duplicados previos, porque el índice no se crea si existen.
- `app.set('trust proxy', 1)` ya está configurado en `server/src/app.js`. Confía en un solo proxy delante de la app; si despliegas con más de uno, ajusta ese valor.

- El despliegue en producción no está documentado.
- El límite de intentos en el login (`express-rate-limit`) está activo: permite 10 intentos fallidos cada 15 minutos por IP en `/api/auth/login`. Los logins correctos no cuentan. El contador vive en memoria, así que se reinicia al reiniciar el servidor.
