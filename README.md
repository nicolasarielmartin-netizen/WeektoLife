# WeektoLife

Aplicación para planificar objetivos de vida, dividirlos en metas y actividades semanales, registrar lo cumplido y ver reportes de progreso.

## Stack
- **Cliente:** React 19 + Vite + Tailwind CSS
- **Servidor:** Node.js + Express + MongoDB (Mongoose) + JWT

## Requisitos
- Node.js 20 o superior
- MongoDB local o en la nube

## Puesta en marcha local

### Servidor
```bash
cd server
cp .env.example .env   # completa los valores
npm install
npm run dev            # http://localhost:4000
```

### Cliente
```bash
cd client
npm install
npm run dev
```

## Variables de entorno
Consulta [`server/.env.example`](server/.env.example). Nunca subas el archivo `.env` al repositorio.

## Scripts
| Carpeta | Comando | Descripción |
|---|---|---|
| server | `npm run dev` | Servidor con recarga automática |
| client | `npm run dev` | Frontend en modo desarrollo |
| client | `npm run build` | Build de producción |
| client | `npm run lint` | Linter (oxlint) |

## Licencia
MIT: otros pueden usar y contribuir al código.

