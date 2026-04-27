// cypress/component/AppLayout.cy.tsx

// =============================================================================
// COMPONENT TESTS — AppLayout
// =============================================================================
//
// AppLayout es el componente contenedor de todas las rutas protegidas.
// Su estructura visual es:
//
//   <div class="flex h-screen">
//     <Sidebar open={sidebarOpen} onToggle={() => setSidebarOpen((v) => !v)} />
//     <main class="flex-1 overflow-auto bg-muted/30 pt-14 md:pt-0">
//       <div class="p-4 sm:p-6">
//         <Outlet />   ← aquí va el contenido de la página activa
//       </div>
//     </main>
//   </div>
//
// Estado interno:
//   - sidebarOpen: boolean (inicia en false)
//   - La prop onToggle del Sidebar flipa ese estado con setSidebarOpen((v) => !v)
//
// ¿QUÉ PROBAMOS AQUÍ QUE NO CUBRE EL E2E?
//   - El toggle del sidebar a nivel de componente aislado (sin servidor)
//   - La estructura HTML exacta (aside + main en paralelo con flex)
//   - El comportamiento en viewports específicos sin depender de datos de BD
//   - La prop pt-14 que compensa el header móvil fijo
//
// MOCK NECESARIO:
//   - useAuthStore: Sidebar (hijo de AppLayout) usa el store para filtrar items
//   - MemoryRouter + Routes + Route: AppLayout usa <Outlet>, que requiere
//     estar dentro de una <Route> con un elemento hijo definido
//
// ESTRUCTURA DE MOUNT:
//   Para que <Outlet> funcione, AppLayout debe montarse como el elemento
//   de una Route padre, con rutas hijas que se rendericen en ese Outlet:
//
//   <MemoryRouter initialEntries={['/test']}>
//     <Routes>
//       <Route element={<AppLayout />}>
//         <Route path="/test" element={<div>Contenido de prueba</div>} />
//       </Route>
//     </Routes>
//   </MemoryRouter>
// =============================================================================

import { MemoryRouter, Route, Routes } from 'react-router'
import { AppLayout } from '../../src/components/layout'
import { useAuthStore } from '../../src/stores/authStore'
import { Role } from '../../src/types'
import type { User } from '../../src/types'

// ---------------------------------------------------------------------------
// Helper: usuario de prueba genérico
// ---------------------------------------------------------------------------
const makeAdminUser = (): User => ({
  id: 'admin-001',
  businessId: 'biz-001',
  name: 'Admin Layout',
  phone: '5550000001',
  role: Role.ADMIN,
  isVerified: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
})

// ---------------------------------------------------------------------------
// mountAppLayout()
// ---------------------------------------------------------------------------
// Monta AppLayout en el contexto correcto de MemoryRouter.
// AppLayout usa <Outlet>, por lo que debe ser el element de una Route padre.
// Los children se renderizan donde está el Outlet.
//
// Parámetros:
//   - childContent: JSX que se renderiza dentro del Outlet
//   - initialPath: URL de inicio para el MemoryRouter
// ---------------------------------------------------------------------------
function mountAppLayout(
  childContent: React.ReactNode = <div data-cy="outlet-content">Página de prueba</div>,
  initialPath = '/test',
) {
  cy.mount(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        {/* AppLayout es el elemento del layout padre */}
        <Route element={<AppLayout />}>
          {/* La ruta hija se renderiza en el <Outlet> de AppLayout */}
          <Route path="/test" element={childContent} />
          <Route path="/catalog" element={<div data-cy="catalog-content">Catálogo</div>} />
          <Route path="/dashboard" element={<div data-cy="dashboard-content">Dashboard</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('AppLayout', () => {

  // Configuramos un usuario de prueba antes de cada test
  // (el Sidebar hijo necesita user en el store para filtrar navItems)
  beforeEach(() => {
    useAuthStore.setState({
      isAuthenticated: true,
      user: makeAdminUser(),
    })
  })

  // Limpiamos el store después de cada test
  afterEach(() => {
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      accessToken: null,
      refreshToken: null,
      devOtpCode: null,
    })
  })

  // ===========================================================================
  // ESTRUCTURA HTML
  // ===========================================================================

  // -------------------------------------------------------------------------
  // TEST 1: El <aside> del Sidebar se renderiza en el DOM
  // -------------------------------------------------------------------------
  // AppLayout siempre renderiza el Sidebar como su primer hijo.
  // El Sidebar usa el tag <aside> como elemento raíz.
  // Verificamos que existe en el DOM con el componente montado.
  // -------------------------------------------------------------------------
  it('renderiza el <aside> del Sidebar como parte del layout', () => {
    mountAppLayout()

    cy.get('aside').should('exist')
  })

  // -------------------------------------------------------------------------
  // TEST 2: El <main> se renderiza como área de contenido
  // -------------------------------------------------------------------------
  // El segundo elemento del layout flex es un <main> que envuelve el Outlet.
  // Verificamos que existe y tiene la clase flex-1 (ocupa el espacio restante).
  // -------------------------------------------------------------------------
  it('renderiza el <main> con clase flex-1 para el área de contenido', () => {
    mountAppLayout()

    cy.get('main').should('exist')
    cy.get('main').should('have.class', 'flex-1')
  })

  // -------------------------------------------------------------------------
  // TEST 3: El <Outlet> renderiza el contenido de la ruta hija
  // -------------------------------------------------------------------------
  // Verificamos que el contenido pasado como ruta hija aparece dentro del <main>.
  // Esto confirma que el <Outlet> en AppLayout funciona correctamente.
  // -------------------------------------------------------------------------
  it('renderiza el contenido de la ruta activa dentro del <main>', () => {
    mountAppLayout(<div data-cy="outlet-content">Mi página de prueba</div>)

    // El contenido del Outlet debe estar dentro del main
    cy.get('main').find('[data-cy="outlet-content"]').should('be.visible')
    cy.get('main').contains('Mi página de prueba').should('be.visible')
  })

  // -------------------------------------------------------------------------
  // TEST 4: La estructura flex coloca aside y main en paralelo (horizontal)
  // -------------------------------------------------------------------------
  // El div raíz tiene `class="flex h-screen"`.
  // El aside y el main deben ser hermanos directos dentro de ese flex container.
  // Verificamos que ambos son hijos del mismo contenedor.
  // -------------------------------------------------------------------------
  it('el <aside> y el <main> son hermanos en un contenedor flex', () => {
    mountAppLayout()

    // El aside y el main deben estar dentro del mismo div padre (flex h-screen)
    cy.get('.flex.h-screen').should('exist')
    cy.get('.flex.h-screen > aside').should('exist')
    cy.get('.flex.h-screen > main').should('exist')
  })

  // -------------------------------------------------------------------------
  // TEST 5: El <main> tiene padding-top para compensar el header fijo (mobile)
  // -------------------------------------------------------------------------
  // En mobile, hay un header fijo de 56px (h-14 = 3.5rem = 56px) que cubre
  // el contenido. Para compensarlo, el <main> tiene `pt-14` (que en md+ es 0).
  // -------------------------------------------------------------------------
  it('el <main> tiene la clase pt-14 para compensar el header fijo en mobile', () => {
    mountAppLayout()

    cy.get('main').should('have.class', 'pt-14')
  })

  // ===========================================================================
  // TOGGLE DEL SIDEBAR (INTERACCIÓN)
  // ===========================================================================

  // -------------------------------------------------------------------------
  // TEST 6: El sidebar inicia cerrado en mobile
  // -------------------------------------------------------------------------
  // sidebarOpen inicia en false (useState(false)).
  // En mobile, el aside debe tener la clase -translate-x-full (fuera de pantalla).
  // En Component Testing, podemos verificar las clases CSS directamente.
  // -------------------------------------------------------------------------
  it('el sidebar inicia en estado cerrado (-translate-x-full) al montar', () => {
    mountAppLayout()

    // sidebarOpen=false → el aside tiene -translate-x-full
    cy.get('aside').should('have.class', '-translate-x-full')
  })

  // -------------------------------------------------------------------------
  // TEST 7: El botón hamburguesa del header mobile llama al toggle
  // -------------------------------------------------------------------------
  // El header fijo (md:hidden) contiene un <button onClick={onToggle}>.
  // Al hacer click, setSidebarOpen flipa el estado de false a true.
  // El <aside> debe cambiar de -translate-x-full a translate-x-0.
  // -------------------------------------------------------------------------
  it('abre el sidebar al hacer click en el botón hamburguesa del header mobile', () => {
    mountAppLayout()

    // El aside empieza cerrado
    cy.get('aside').should('have.class', '-translate-x-full')

    // Hacemos click en el botón hamburguesa (está en el header fijo superior)
    // El header tiene la clase fixed top-0 left-0 right-0
    cy.get('.fixed.top-0 button').first().click()

    // Después del click, sidebarOpen=true → aside tiene translate-x-0
    cy.get('aside').should('have.class', 'translate-x-0')
    cy.get('aside').should('not.have.class', '-translate-x-full')
  })

  // -------------------------------------------------------------------------
  // TEST 8: Hacer click de nuevo en un botón del sidebar cierra el sidebar
  // -------------------------------------------------------------------------
  // El botón X dentro del aside también llama a onToggle.
  // Si el sidebar está abierto (translate-x-0) y se hace click en X,
  // el estado vuelve a false → el aside recupera -translate-x-full.
  //
  // Flujo: cerrado → clic hamburguesa → abierto → clic X → cerrado
  // -------------------------------------------------------------------------
  it('cierra el sidebar al hacer click en el botón X del aside', () => {
    mountAppLayout()

    // Paso 1: Abrir el sidebar
    cy.get('.fixed.top-0 button').first().click()
    cy.get('aside').should('have.class', 'translate-x-0')

    // Paso 2: Cerrar con el botón X que está dentro del aside
    // El botón X tiene la clase md:hidden y está en el header del aside
    cy.get('aside button').first().click()

    // Después del segundo click, sidebarOpen vuelve a false
    cy.get('aside').should('have.class', '-translate-x-full')
  })

  // -------------------------------------------------------------------------
  // TEST 9: Hacer click en el backdrop cierra el sidebar
  // -------------------------------------------------------------------------
  // Cuando sidebarOpen=true, se renderiza el backdrop (bg-black/50).
  // Hacer click en él llama a onToggle → sidebarOpen=false → sidebar se cierra.
  // -------------------------------------------------------------------------
  it('cierra el sidebar al hacer click en el backdrop semitransparente', () => {
    mountAppLayout()

    // Abrir el sidebar primero
    cy.get('.fixed.top-0 button').first().click()
    cy.get('aside').should('have.class', 'translate-x-0')

    // El backdrop debe existir cuando el sidebar está abierto
    cy.get('.fixed.inset-0.bg-black\\/50').should('exist')

    // Click en el backdrop → cierra el sidebar
    cy.get('.fixed.inset-0.bg-black\\/50').click({ force: true })

    cy.get('aside').should('have.class', '-translate-x-full')
    cy.get('.fixed.inset-0.bg-black\\/50').should('not.exist')
  })

  // -------------------------------------------------------------------------
  // TEST 10: El contenido del <main> cambia al cambiar la ruta activa
  // -------------------------------------------------------------------------
  // Aunque AppLayout no maneja la navegación directamente, verificamos que el
  // Outlet renderiza el contenido correcto según la ruta del MemoryRouter.
  // Esto confirma que el <Outlet> está conectado correctamente al router.
  // -------------------------------------------------------------------------
  it('renderiza el contenido correcto en el Outlet según la ruta activa', () => {
    // Montamos con initialPath='/catalog' en lugar del default '/test'
    cy.mount(
      <MemoryRouter initialEntries={['/catalog']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/catalog" element={<div data-cy="catalog-content">Página Catálogo</div>} />
            <Route path="/dashboard" element={<div data-cy="dashboard-content">Página Dashboard</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    // Debe mostrar el contenido de /catalog
    cy.get('[data-cy="catalog-content"]').should('be.visible')
    cy.contains('Página Catálogo').should('be.visible')

    // El contenido de /dashboard NO debe estar visible
    cy.get('[data-cy="dashboard-content"]').should('not.exist')
  })
})
