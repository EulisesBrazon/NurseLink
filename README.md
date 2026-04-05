# SGE - Sistema de Gestion de Enfermeria

Aplicacion web multi-tenant para gestionar servicios de enfermeria a domicilio y en clinicas.
Incluye flujo completo de solicitud, validacion, asignacion de personal, ejecucion con checklist y gestion de pagos.

## Resumen

SGE centraliza la operacion de agencias/clinicas de enfermeria con:

- Portal publico para solicitar servicios.
- Backoffice por tenant para administrar solicitudes, enfermeras, pacientes, fees y contenido legal.
- Vista de agenda semanal por enfermera.
- Sistema de testimonios con enlace unico por solicitud.
- Arquitectura backend en `src/backend` (controllers, services, entities, middleware).

## Roles del sistema

- SuperAdmin: gestiona tenants y metricas globales.
- AdminTenant: opera su tenant (solicitudes, asignaciones, servicios, pagos, etc.).
- Nurse: ve y actualiza servicios asignados.
- Client/Guest: solicita servicios y envia opinion mediante enlace.

## Stack tecnologico

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS v4
- MongoDB + Mongoose
- JWT + bcryptjs
- Radix UI + lucide-react
- Jest (unit/integration) + Playwright (E2E)

## Estructura principal

```text
Next-app/
  src/
    app/
      api/                     # Endpoints HTTP
      dashboard/               # Backoffice AdminTenant
      admin/                   # Backoffice SuperAdmin
      enfermera/               # Backoffice Nurse
      solicitar/               # Solicitud publica
      opinion/[token]/         # Opinion via enlace unico
    backend/
      controllers/             # Capa de control
      services/                # Logica de negocio
      entities/                # Schemas Mongoose
      middleware/              # Auth, roles, tenant, validacion
      lib/                     # mongodb, jwt, utilidades
  tests/
    e2e/
```

## Requisitos

- Node.js 20+
- npm 10+
- MongoDB (local o Atlas)

## Instalacion y ejecucion local

1. Instalar dependencias:

```bash
npm install
```

2. Crear variables de entorno:

```bash
cp .env.example .env.local
```

3. Ejecutar en desarrollo:

```bash
npm run dev
```

Si Turbopack da problemas en tu entorno, usar:

```bash
npm run dev:webpack
```

4. Abrir en navegador:

- http://localhost:3000

## Variables de entorno

Basate en `.env.example`. Las mas importantes son:

- `MONGODB_URI` (requerida)
- `JWT_SECRET` (requerida)
- `JWT_REFRESH_SECRET` (requerida)
- `DEFAULT_TENANT_DOMAIN` (recomendada para flujo publico; ejemplo: `dev.local`)
- `NEXT_PUBLIC_APP_URL` (recomendada)

Opcionales:

- Cloudinary: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_UPLOAD_FOLDER`
- Integraciones externas: SendGrid/Twilio

## Scripts disponibles

```bash
npm run dev           # Desarrollo (Turbopack)
npm run dev:webpack   # Desarrollo con webpack
npm run build         # Build produccion
npm run start         # Servidor produccion
npm run lint          # Lint
npm test              # Tests Jest
npm run seed:admin    # Crear/actualizar usuario admin de prueba
```

## Seed de admin de prueba

Script: `scripts/create-test-admin.js`

Ejemplo:

```bash
npm run seed:admin -- --email=admin.dev@sge.local --password=Admin1234! --role=AdminTenant --tenantId=<OBJECT_ID>
```

## Testing

### Unit/Integration (Jest)

```bash
npm test
```

### E2E (Playwright)

1. Instalar navegadores:

```bash
npx playwright install --with-deps
```

2. Levantar la app (en otra terminal):

```bash
npm run dev
```

3. Ejecutar pruebas E2E:

```bash
npx playwright test
```

## Build de produccion

```bash
npm run build
npm run start
```

El build debe completar sin errores antes de desplegar.

## Endpoints utiles de desarrollo

- Health check: `GET /api/health`
- Seed de tenant dev (solo en development): `POST /api/dev/seed`

## Estado funcional (alto nivel)

- Solicitudes: lista, detalle, filtros, estados, asignacion, copia de codigo de referencia.
- Agenda semanal: visual por enfermera con timeline por horas.
- Testimonios: CRUD + invitacion por enlace unico desde codigo de solicitud.
- Legal: terminos y politicas por tenant.
- Fees: configuracion por tenant.

## Seguridad y buenas practicas

- No commitear `.env`, `.env.local` ni secretos.
- Usar claves JWT robustas en produccion.
- Activar cookies seguras en HTTPS (`COOKIE_SECURE=true`).
- Revisar permisos por rol en endpoints antes de exponer cambios.

## Deploy

Recomendado en Vercel o infraestructura Node equivalente.

Flujo sugerido:

1. `npm run build`
2. Configurar variables de entorno en plataforma
3. `npm run start` (si aplica)

## Notas

- Proyecto activo en evolucion.
- Si cambias contratos de API o modelos, actualiza este README y el plan de implementacion.
