// cypress/component/ProtectedRoute.cy.tsx

// =============================================================================
// COMPONENT TESTS — ProtectedRoute
// =============================================================================
//
// ProtectedRoute es un componente "guardia" de rutas que no tiene UI propia.
// Su única lógica es decidir qué renderizar:
//
//   1. Si !isAuthenticated || !user  → <Navigate to="/login" replace />
//   2. Si allowedRoles && !allowedRoles.includes(user.role) → <Navigate to="/catalog" replace />
//   3. En caso contrario → <Outlet />
//
// ¿POR QUÉ COMPONENT TESTS Y NO SOLO E2E?
//   Los Component Tests son mucho más rápidos porque no levantan un servidor.
//   Además, nos permiten probar SOLO la lógica del guard en aislamiento,
//   sin depender de que la BD tenga datos ni de que el backend esté corriendo.
//   Cada caso de la lógica se prueba con mocks controlados.
//
// ESTRATEGIA DE MOCK:
//   - Zustand: usamos useAuthStore.setState() para inyectar el estado deseado
//     directamente en el store. Funciona aunque el store use persist(), porque
//     setState() modifica el estado en memoria sin tocar localStorage.
//   - React Router: envolvemos con MemoryRouter + Routes para simular la
//     navegación sin un navegador real. initialEntries define la URL de inicio.
//   - Sentinel elements: usamos <div data-cy="..."> como marcadores para saber
//     a qué ruta navegó el componente después de que ProtectedRoute decide.
//
// ESTRUCTURA DE RUTAS EN LOS TESTS:
//
//   <MemoryRouter initialEntries={['/ruta-a-proteger']}>
//     <Routes>
//       <Route element={<ProtectedRoute allowedRoles={[...]} />}>
//         <Route path="/ruta-a-proteger" element={<div data-cy="protected">Contenido</div>} />
//       </Route>
//       <Route path="/login"   element={<div data-cy="login-page">Login</div>} />
//       <Route path="/catalog" element={<div data-cy="catalog-page">Catálogo</div>} />
//     </Routes>
//   </MemoryRouter>
//
//   Si ProtectedRoute redirige a /login, el MemoryRouter renderiza el sentinel
//   data-cy="login-page" en lugar del contenido protegido.
// =============================================================================

import { MemoryRouter, Route, Routes } from 'react-router'
import { ProtectedRoute } from '../../src/components/layout'
import { useAuthStore } from '../../src/stores/authStore'
import { Role } from '../../src/types'
import type { User } from '../../src/types'

// ---------------------------------------------------------------------------
// Helpers — Datos de usuario de prueba
// ---------------------------------------------------------------------------
// Creamos objetos User completos para cada rol que necesitamos probar.
// No hacemos peticiones HTTP: son datos hardcodeados solo para el test.
// ---------------------------------------------------------------------------
const makeUser = (role: Role): User => ({
  id: 'test-id',
  businessId: 'biz-id',
  name: 'Test User',
  phone: '5550000001',
  role,
  isVerified: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
})

// ---------------------------------------------------------------------------
// mountProtectedRoute()
// ---------------------------------------------------------------------------
// Helper local que envuelve ProtectedRoute en el contexto de router necesario.
// Lo reutilizamos en todos los tests para no repetir el boilerplate del mount.
//
// Parámetros:
//   - allowedRoles: los roles que permite esta instancia de ProtectedRoute
//   - initialPath: la URL desde la que "navega" el usuario en este test
// ---------------------------------------------------------------------------
function mountProtectedRoute(allowedRoles?: Role[], initialPath = '/protected') {
  cy.mount(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        {/* Ruta protegida por el guard que estamos probando */}
        <Route element={<ProtectedRoute allowedRoles={allowedRoles} />}>
          <Route
            path="/protected"
            element={<div data-cy="protected-content">Contenido Protegido</div>}
          />
        </Route>

        {/* Sentinelas: nos dicen a dónde redirigió ProtectedRoute */}
        <Route path="/login"   element={<div data-cy="login-page">Pantalla de Login</div>} />
        <Route path="/catalog" element={<div data-cy="catalog-page">Catálogo</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ProtectedRoute', () => {

  // Después de cada test, limpiamos el store para que no haya estado residual
  // que contamine el siguiente test.
  afterEach(() => {
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      accessToken: null,
      refreshToken: null,
      devOtpCode: null,
    })
  })

  // -------------------------------------------------------------------------
  // TEST 1: Redirección cuando no hay sesión
  // -------------------------------------------------------------------------
  // Simula un usuario que abre la app sin estar logueado.
  // isAuthenticated=false hace que ProtectedRoute ejecute:
  //   if (!isAuthenticated || !user) return <Navigate to="/login" replace />
  //
  // El MemoryRouter recibe la redirección y renderiza el sentinel "/login".
  // -------------------------------------------------------------------------
  it('redirige a /login cuando el usuario no está autenticado', () => {
    // Estado: sin sesión activa (valores por defecto del store)
    useAuthStore.setState({ isAuthenticated: false, user: null })

    mountProtectedRoute([Role.ADMIN])

    // ProtectedRoute debe haber redirigido al login
    cy.get('[data-cy="login-page"]').should('be.visible')

    // El contenido protegido NO debe renderizarse
    cy.get('[data-cy="protected-content"]').should('not.exist')
  })

  // -------------------------------------------------------------------------
  // TEST 2: Redirección cuando el usuario existe pero no está autenticado
  // -------------------------------------------------------------------------
  // Caso borde: isAuthenticated=false pero user tiene un valor (estado corrupto).
  // La condición `!isAuthenticated || !user` cubre este caso también.
  // -------------------------------------------------------------------------
  it('redirige a /login si isAuthenticated es false aunque exista user', () => {
    useAuthStore.setState({
      isAuthenticated: false,
      user: makeUser(Role.ADMIN), // user existe pero isAuthenticated=false
    })

    mountProtectedRoute([Role.ADMIN])

    cy.get('[data-cy="login-page"]').should('be.visible')
    cy.get('[data-cy="protected-content"]').should('not.exist')
  })

  // -------------------------------------------------------------------------
  // TEST 3: Redirección a /catalog cuando el rol NO tiene permiso
  // -------------------------------------------------------------------------
  // Un PACIENTE intenta acceder a una ruta exclusiva de ADMIN.
  // ProtectedRoute evalúa:
  //   if (allowedRoles && !allowedRoles.includes(user.role)) {
  //     return <Navigate to="/catalog" replace />
  //   }
  //
  // Role.PACIENTE no está en [Role.ADMIN] → redirige a /catalog.
  // -------------------------------------------------------------------------
  it('redirige a /catalog cuando el rol del usuario no está en allowedRoles', () => {
    useAuthStore.setState({
      isAuthenticated: true,
      user: makeUser(Role.PACIENTE), // PACIENTE no tiene acceso a rutas de ADMIN
    })

    mountProtectedRoute([Role.ADMIN])

    // Debe aterrizar en /catalog, no en el contenido protegido ni en /login
    cy.get('[data-cy="catalog-page"]').should('be.visible')
    cy.get('[data-cy="protected-content"]').should('not.exist')
    cy.get('[data-cy="login-page"]').should('not.exist')
  })

  // -------------------------------------------------------------------------
  // TEST 4: Redirección a /catalog para RECEPCIONISTA en ruta de ADMIN
  // -------------------------------------------------------------------------
  // Probamos otro rol para asegurar que la lógica no es específica de PACIENTE.
  // RECEPCIONISTA tampoco está en allowedRoles=[Role.ADMIN].
  // -------------------------------------------------------------------------
  it('redirige a /catalog cuando RECEPCIONISTA intenta acceder a ruta de ADMIN', () => {
    useAuthStore.setState({
      isAuthenticated: true,
      user: makeUser(Role.RECEPCIONISTA),
    })

    mountProtectedRoute([Role.ADMIN])

    cy.get('[data-cy="catalog-page"]').should('be.visible')
    cy.get('[data-cy="protected-content"]').should('not.exist')
  })

  // -------------------------------------------------------------------------
  // TEST 5: Renderiza el contenido cuando el rol SÍ está en allowedRoles
  // -------------------------------------------------------------------------
  // ADMIN accede a una ruta que permite ADMIN → ProtectedRoute ejecuta <Outlet />
  // y se renderiza el contenido hijo (el sentinel "protected-content").
  //
  // Este es el "happy path": el guard no interfiere y deja pasar al usuario.
  // -------------------------------------------------------------------------
  it('renderiza el <Outlet> cuando el rol del usuario está en allowedRoles', () => {
    useAuthStore.setState({
      isAuthenticated: true,
      user: makeUser(Role.ADMIN),
    })

    mountProtectedRoute([Role.ADMIN])

    // El contenido protegido debe renderizarse normalmente
    cy.get('[data-cy="protected-content"]').should('be.visible')

    // No debe haber redirección
    cy.get('[data-cy="login-page"]').should('not.exist')
    cy.get('[data-cy="catalog-page"]').should('not.exist')
  })

  // -------------------------------------------------------------------------
  // TEST 6: Múltiples roles en allowedRoles
  // -------------------------------------------------------------------------
  // Cuando allowedRoles tiene varios roles, cualquiera de ellos debe funcionar.
  // Probamos que PROFESIONAL puede acceder a una ruta que permite
  // [ADMIN, PROFESIONAL].
  // -------------------------------------------------------------------------
  it('renderiza el contenido cuando el usuario tiene uno de los múltiples roles permitidos', () => {
    useAuthStore.setState({
      isAuthenticated: true,
      user: makeUser(Role.PROFESIONAL),
    })

    // Ruta que permite tanto ADMIN como PROFESIONAL (ej: /appointments)
    mountProtectedRoute([Role.ADMIN, Role.PROFESIONAL, Role.RECEPCIONISTA])

    cy.get('[data-cy="protected-content"]').should('be.visible')
  })

  // -------------------------------------------------------------------------
  // TEST 7: Sin allowedRoles — solo verifica autenticación
  // -------------------------------------------------------------------------
  // Cuando ProtectedRoute se usa SIN prop allowedRoles (primer nivel de guard
  // en App.tsx que solo verifica si hay sesión), cualquier usuario autenticado
  // puede pasar sin importar su rol.
  // -------------------------------------------------------------------------
  it('renderiza el contenido para cualquier rol cuando no se especifican allowedRoles', () => {
    useAuthStore.setState({
      isAuthenticated: true,
      user: makeUser(Role.CLIENTE), // Rol más básico posible
    })

    // Sin allowedRoles: solo verifica isAuthenticated
    mountProtectedRoute(undefined)

    cy.get('[data-cy="protected-content"]').should('be.visible')
  })
})
