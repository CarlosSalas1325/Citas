# Plan: Cypress Testing Completo para Sistema de Citas

## Resumen

Crear una suite completa de pruebas E2E con Cypress para el sistema de citas, reemplazando los tests existentes (que están rotos — URLs incorrectas, usan `email` en vez de `phone`, selectores CSS que no coinciden con la UI) con tests funcionales, bien documentados y educativos.

Se reorganiza la configuración, se crean comandos personalizados reutilizables, y se implementan **11 archivos de test** cubriendo todos los flujos de la aplicación. Cada test incluye documentación en español explicando qué se prueba y por qué.

---

## Contexto del Proyecto

| Aspecto | Detalle |
|---------|---------|
| **Backend** | NestJS + PostgreSQL + Knex.js. API REST con JWT auth |
| **Frontend** | React 19 + React Router + Zustand + Tailwind CSS |
| **Funcionalidad** | Sistema multi-tenant de citas para negocios (clínicas, salones, etc.) |
| **Roles** | SUPER_ADMIN, ADMIN, PROFESIONAL, RECEPCIONISTA, PACIENTE, CLIENTE |
| **Auth** | Login con teléfono + contraseña → JWT tokens (access 15min + refresh 7d) |
| **Seed data** | 2 negocios demo, teléfono `5551000001`, password `123456` |

---

## Problemas con Tests Existentes

| Archivo | Problemas |
|---------|-----------|
| `cypress.config.ts` | No tiene `baseUrl` configurado |
| `auth.cy.js` | URLs hardcodeadas, endpoint `/api/business` incorrecto (es `/businesses`), usa `email` en vez de `phone` |
| `appointments.cy.js` | URLs apuntan a `localhost:3000`, selectores CSS incorrectos (`.day-available`, `.time-slot-available`), usa `email` |
| `catalog.cy.js` | URLs incorrectas, usa `email`, textos de botones no coinciden con la UI actual |
| `commands.ts` | Solo tiene template, sin comandos personalizados |

---

## Fase 1: Configuración Base

### 1. Actualizar `cypress.config.ts`
- Agregar `baseUrl: 'http://localhost:5173'`
- Agregar `env.apiUrl: 'http://localhost:3000'` (URL directa del backend)
- Configurar `viewportWidth: 1280`, `viewportHeight: 720`
- Configurar `defaultCommandTimeout: 10000`

### 2. Crear comandos personalizados en `commands.ts`

| Comando | Descripción |
|---------|-------------|
| `cy.loginByApi(phone, password)` | Login via API, guarda tokens en localStorage con formato Zustand persist |
| `cy.loginByUI(phone, password)` | Login via formulario UI |
| `cy.registerBusinessByApi(...)` | Crea negocio + admin via API `/auth/register` |
| `cy.logout()` | Limpia localStorage y visita /login |
| `cy.getByName(name)` | Shorthand para `cy.get('input[name="..."]')` |
| `cy.apiRequest(method, path, body, token)` | Wrapper para cy.request con auth header |

### 3. Crear fixture `test-data.json`
- Credenciales del seed data
- Datos de prueba reutilizables (nombres, precios, etc.)

---

## Fase 2: Tests de Autenticación — `01-auth.cy.js`

| Test | Descripción |
|------|-------------|
| Login exitoso como ADMIN | Ingresa phone+password, verifica redirect a `/dashboard` |
| Login exitoso como CLIENTE | Ingresa phone+password, verifica redirect a `/catalog` |
| Login con credenciales inválidas | Verifica mensaje de error |
| Login con campos vacíos | Verifica validación del formulario |
| Registro de cliente via enlace | Visita `/n/{slug}`, tab "Registrarse", formulario, redirect |
| Verificación OTP | Registra usuario, usa `devOtpCode` para verificar |
| Logout | Click en sidebar, redirect a `/login` |
| Persistencia de sesión | Recarga página, sigue autenticado |

**Conceptos Cypress que aprenderás:**
- `cy.visit()`, `cy.get()`, `cy.contains()`, `cy.url()`, `cy.type()`, `cy.click()`
- `cy.request()` para setup via API
- `cy.session()` para cachear sesiones
- Assertions: `.should('include', ...)`, `.should('be.visible')`

---

## Fase 3: Dashboard — `02-dashboard.cy.js`

| Test | Descripción |
|------|-------------|
| Visualización del dashboard | h1 "Dashboard", cards de métricas, "Citas de Hoy" |
| Enlace del negocio | QR + botón "Copiar enlace" |
| Acceso denegado para clientes | Login como cliente, intenta `/dashboard`, redirect |

**Conceptos Cypress que aprenderás:**
- `cy.loginByApi()` — comando personalizado para setup rápido
- Verificar contenido de la página con `cy.contains()`
- Testear autorización por rol

---

## Fase 4: Gestión ADMIN

### `03-services.cy.js`

| Test | Descripción |
|------|-------------|
| Ver lista de servicios | Verifica tabla con headers correctos |
| Crear nuevo servicio | Click "Nuevo Servicio", llenar formulario (name, price, duration), guardar |
| Editar servicio | Click edit, modifica datos, guardar |
| Eliminar servicio | Click delete, verificar que desaparece |

**Conceptos Cypress que aprenderás:**
- Interactuar con modales (abrir, llenar, cerrar)
- `cy.get('input[name="..."]').clear().type(...)` para edición
- Verificar elementos en tablas/listas

### `04-products.cy.js`

| Test | Descripción |
|------|-------------|
| Ver inventario | Tabla con headers "Nombre", "Stock", "Unidad", "Precio" |
| Crear producto | Formulario completo (name, stock, unit, price, minStock) |
| Ajustar stock | Click adjust icon, cantidad y razón, verificar nuevo stock |
| Eliminar producto | Click delete, verificar eliminación |
| Indicador stock bajo | Producto con stock ≤ minStock muestra badge naranja |

**Conceptos Cypress que aprenderás:**
- Seleccionar elementos por atributo: `cy.get('select[name="unit"]')`
- Verificar estilos/clases CSS
- Encadenar acciones en modales

### `05-schedule.cy.js`

| Test | Descripción |
|------|-------------|
| Agregar día de atención | Seleccionar día, hora apertura/cierre, guardar |
| Eliminar horario | Eliminar un día, verificar |
| Validación de duplicado | Mismo día dos veces muestra error |

**Conceptos Cypress que aprenderás:**
- Interactuar con `<select>` y `<input type="time">`
- Validaciones de error en la UI

### `06-users.cy.js`

| Test | Descripción |
|------|-------------|
| Ver lista de usuarios | Tabla: nombre, teléfono, rol, verificado |
| Badges de rol | Verificar colores según rol (ADMIN = morado) |

**Conceptos Cypress que aprenderás:**
- Verificar contenido de tablas con `.within()`
- Assertions sobre clases CSS

---

## Fase 5: Portfolio — `07-portfolio.cy.js`

| Test | Descripción |
|------|-------------|
| Crear entrada | Título, descripción, URL imagen, guardar |
| Cambiar visibilidad | Toggle activo/inactivo |
| Eliminar entrada | Click delete, verificar |
| Catálogo público | Login como cliente, ir a `/catalog`, ver items |

**Conceptos Cypress que aprenderás:**
- Testear CRUD completo
- Verificar vistas desde diferentes roles

---

## Fase 6: Citas

### `08-book-appointment.cy.js` (flujo cliente)

| Test | Descripción |
|------|-------------|
| Flujo completo de reserva | Servicio → fecha → horario → "Agendar Cita" → éxito |
| Día sin horario | Seleccionar día no disponible, verificar mensaje |
| Validación servicio requerido | Intentar sin seleccionar servicio |

**Conceptos Cypress que aprenderás:**
- Flujos multi-paso (wizards)
- `cy.intercept()` para esperar respuestas API
- Selección de fechas y slots

### `09-appointments-admin.cy.js`

| Test | Descripción |
|------|-------------|
| Ver lista de citas | Login como admin, tabla de citas |
| Crear nueva cita | Formulario con servicio, fecha, hora, notas |
| Cambiar estado: Confirmar | PENDIENTE → CONFIRMADA |
| Cambiar estado: Completar | Con modal de productos extra |
| Cambiar estado: Cancelar | Cancelar una cita |

**Conceptos Cypress que aprenderás:**
- Flujos de cambio de estado
- Modales con formularios dinámicos (agregar productos extra)
- `cy.wait('@alias')` para esperar peticiones API

### `10-my-appointments.cy.js` (flujo cliente)

| Test | Descripción |
|------|-------------|
| Ver mis citas | Secciones "Próximas" e "Historial" |
| Estado vacío | Sin citas, mensaje informativo |
| Cita aparece tras reservar | Reservar y verificar en "Próximas" |

---

## Fase 7: Navegación y Autorización — `11-navigation.cy.js`

| Test | Descripción |
|------|-------------|
| Sidebar ADMIN | Todos los links de navegación visibles |
| Sidebar CLIENTE | Solo Catálogo, Agendar, Mis Citas |
| Ruta protegida sin auth | `/dashboard` sin login → redirect a `/login` |
| Ruta con rol incorrecto | Cliente en `/services` → redirect a `/catalog` |

**Conceptos Cypress que aprenderás:**
- Verificar navegación y sidebar
- Testear guards de ruta y redirecciones
- `cy.location('pathname')` para verificar URLs

---

## Estructura de Archivos Final

```
cypress/
├── cypress.config.ts              ← Configuración actualizada
├── fixtures/
│   ├── example.json
│   └── test-data.json             ← NUEVO: datos reutilizables
├── support/
│   ├── commands.ts                ← Comandos personalizados reales
│   └── e2e.ts                     ← Sin cambios
└── e2e/
    ├── 01-auth.cy.js              ← NUEVO: autenticación
    ├── 02-dashboard.cy.js         ← NUEVO: dashboard
    ├── 03-services.cy.js          ← NUEVO: servicios
    ├── 04-products.cy.js          ← NUEVO: productos/inventario
    ├── 05-schedule.cy.js          ← NUEVO: horarios
    ├── 06-users.cy.js             ← NUEVO: usuarios
    ├── 07-portfolio.cy.js         ← NUEVO: portafolio/catálogo
    ├── 08-book-appointment.cy.js  ← NUEVO: reservar cita (cliente)
    ├── 09-appointments-admin.cy.js← NUEVO: gestión citas (admin)
    ├── 10-my-appointments.cy.js   ← NUEVO: mis citas (cliente)
    └── 11-navigation.cy.js        ← NUEVO: navegación y autorización
```

**Archivos eliminados:** `auth.cy.js`, `appointments.cy.js`, `catalog.cy.js` (reemplazados)

---

## Decisiones Técnicas

| Decisión | Justificación |
|----------|---------------|
| Login programático via API | Excepto en tests de auth, para mayor rapidez |
| Seed data como base | Tests asumen datos demo disponibles (`5551000001` / `123456`) |
| Formato Zustand persist | localStorage clave `auth-storage` con `{"state":{...},"version":0}` |
| Documentación en español | Comentarios JSDoc educativos para aprender Cypress |
| Sin mocking de API | Tests E2E reales contra backend para máximo realismo |
| Numeración de archivos | Orden de ejecución claro y fácil referencia |

---

## Cómo Ejecutar

```bash
# Requisitos previos: backend corriendo con seed data
cd citas-backend
docker-compose up -d        # Base de datos PostgreSQL
pnpm run migrate            # Crear tablas
pnpm run seed               # Datos demo
pnpm run start:dev          # Backend en localhost:3000

# Frontend corriendo
cd citas-frontend
pnpm run dev                # Frontend en localhost:5173

# Ejecutar todos los tests
npx cypress run

# Ejecutar un archivo específico
npx cypress run --spec "cypress/e2e/01-auth.cy.js"

# Abrir Cypress en modo interactivo (recomendado para aprender)
npx cypress open
```

---

## Guía Rápida de Cypress (para estudio)

### Comandos más usados en estos tests

| Comando | Qué hace | Ejemplo |
|---------|----------|---------|
| `cy.visit(url)` | Navega a una URL | `cy.visit('/login')` |
| `cy.get(selector)` | Selecciona elemento del DOM | `cy.get('input[name="phone"]')` |
| `cy.contains(text)` | Busca elemento que contenga texto | `cy.contains('Dashboard')` |
| `cy.type(text)` | Escribe en un input | `cy.get('input').type('hola')` |
| `cy.click()` | Hace click en elemento | `cy.get('button').click()` |
| `cy.url()` | Obtiene URL actual | `cy.url().should('include', '/dashboard')` |
| `cy.request()` | Hace petición HTTP directa | `cy.request('POST', '/api/auth/login', body)` |
| `cy.intercept()` | Intercepta peticiones de red | `cy.intercept('GET', '/api/services').as('getServices')` |
| `cy.wait('@alias')` | Espera una petición interceptada | `cy.wait('@getServices')` |
| `.should()` | Hace una assertion | `.should('be.visible')` |
| `.within()` | Scope dentro de un elemento | `cy.get('table').within(() => {...})` |
| `cy.session()` | Cachea una sesión de usuario | `cy.session('admin', () => {...})` |

### Hooks de prueba

| Hook | Cuándo se ejecuta |
|------|-------------------|
| `before()` | Una vez antes de todas las pruebas del bloque |
| `beforeEach()` | Antes de cada prueba individual |
| `after()` | Una vez después de todas las pruebas |
| `afterEach()` | Después de cada prueba individual |

### Estructura de un test

```javascript
describe('Nombre del grupo de tests', () => {      // Agrupa tests relacionados
  context('Sub-grupo o escenario', () => {          // Sub-agrupación opcional
    before(() => { /* setup una vez */ });
    beforeEach(() => { /* setup por test */ });

    it('debería hacer algo específico', () => {     // Un test individual
      cy.visit('/pagina');
      cy.get('selector').should('be.visible');
    });
  });
});
```
