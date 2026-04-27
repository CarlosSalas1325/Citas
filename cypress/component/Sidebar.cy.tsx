// cypress/component/Sidebar.cy.tsx

// =============================================================================
// COMPONENT TESTS — Sidebar
// =============================================================================
//
// Sidebar es el componente de navegación lateral. Su comportamiento depende de:
//
//   1. El rol del usuario (filtra qué items muestra)
//   2. La prop `open` (controla visibilidad en mobile)
//   3. La prop `onToggle` (callback al abrir/cerrar)
//   4. El store de Zustand (para user info y función logout)
//   5. React Router (NavLink necesita contexto de router)
//
// navItems y sus roles:
//   ADMIN        → Dashboard, Catálogo, Citas, Gestionar Catálogo,
//                  Horarios, Servicios, Inventario, Usuarios
//   PROFESIONAL  → Catálogo, Citas, Gestionar Catálogo
//   RECEPCIONISTA → Catálogo, Citas
//   PACIENTE     → Catálogo, Agendar Cita, Mis Citas
//   CLIENTE      → Catálogo, Agendar Cita, Mis Citas
//
// ¿POR QUÉ COMPONENT TESTS PARA SIDEBAR?
//   Los Component Tests nos permiten probar cada rol en aislamiento, sin
//   necesitar un usuario real en la BD. Controlamos exactamente qué estado
//   tiene el store y verificamos el resultado en el DOM.
//   Los E2E ya prueban el sidebar con usuarios reales; aquí nos enfocamos en
//   la lógica de filtrado y casos específicos de la UI.
//
// ESTRATEGIA DE MOCK:
//   - useAuthStore.setState(): inyectamos el user con el rol que queremos probar
//   - MemoryRouter con initialEntries: simulamos en qué ruta estamos para
//     que los NavLinks se marquen como activos/inactivos correctamente
//   - cy.spy(): espiamos la función onToggle para verificar que se llama
//   - cy.stub(): interceptamos useNavigate para verificar la navegación del logout
// =============================================================================

import { MemoryRouter } from 'react-router'
import { Sidebar } from '../../src/components/layout'
import { useAuthStore } from '../../src/stores/authStore'
import { Role } from '../../src/types'
import type { User } from '../../src/types'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// Crea un objeto User completo para el rol especificado
const makeUser = (role: Role, name = 'Usuario Test'): User => ({
  id: 'test-id-001',
  businessId: 'biz-id-001',
  name,
  phone: '5550000001',
  role,
  isVerified: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
})

// ---------------------------------------------------------------------------
// mountSidebar()
// ---------------------------------------------------------------------------
// Helper que monta Sidebar con el contexto mínimo necesario.
//
// Parámetros:
//   - open: estado inicial del sidebar (true=abierto, false=cerrado)
//   - onToggle: callback que se ejecuta al hacer click en botones de toggle
//   - initialPath: URL activa inicial (afecta qué NavLink se marca como activo)
// ---------------------------------------------------------------------------
function mountSidebar(
  open = true,
  onToggle = cy.stub().as('onToggle'),
  initialPath = '/catalog',
) {
  cy.mount(
    // MemoryRouter es necesario porque Sidebar usa NavLink y useNavigate internamente
    <MemoryRouter initialEntries={[initialPath]}>
      <Sidebar open={open} onToggle={onToggle} />
    </MemoryRouter>,
  )
}

describe('Sidebar', () => {

  // Limpiamos el store después de cada test para evitar contaminación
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
  // FILTRADO DE NAVITEMS POR ROL
  // ===========================================================================

  // -------------------------------------------------------------------------
  // TEST 1: ADMIN ve todos los items de navegación
  // -------------------------------------------------------------------------
  // El array navItems tiene items con roles distintos. El filtro es:
  //   navItems.filter((item) => user && item.roles.includes(user.role))
  //
  // Para ADMIN, todos los items tienen Role.ADMIN en su array de roles,
  // por lo que filteredItems debería contener los 8 items del menú.
  // -------------------------------------------------------------------------
  it('muestra todos los items de navegación para el rol ADMIN', () => {
    useAuthStore.setState({ isAuthenticated: true, user: makeUser(Role.ADMIN) })

    mountSidebar()

    cy.get('nav').contains('Dashboard').should('be.visible')
    cy.get('nav').contains('Catálogo').should('be.visible')
    // Usamos regex /^Citas$/ para coincidencia EXACTA del texto.
    // cy.contains('Citas') haría match parcial y encontraría también 'Mis Citas'.
    cy.get('nav').contains(/^Citas$/).should('be.visible')
    cy.get('nav').contains('Gestionar Catálogo').should('be.visible')
    cy.get('nav').contains('Horarios').should('be.visible')
    cy.get('nav').contains('Servicios').should('be.visible')
    cy.get('nav').contains('Inventario').should('be.visible')
    cy.get('nav').contains('Usuarios').should('be.visible')
  })

  // -------------------------------------------------------------------------
  // TEST 2: PACIENTE solo ve sus 3 items
  // -------------------------------------------------------------------------
  // navItems para PACIENTE: Catálogo, Agendar Cita, Mis Citas.
  // Los items de ADMIN (Dashboard, Citas, Servicios, etc.) tienen
  // Role.PACIENTE ausente en su array de roles → quedan fuera del filtro.
  //
  // .should('not.exist') verifica que el elemento NO está en el DOM.
  // Esto es más estricto que .should('not.be.visible') porque el filtro
  // remueve los items del renderizado completamente (no los oculta con CSS).
  // -------------------------------------------------------------------------
  it('muestra solo Catálogo, Agendar Cita y Mis Citas para PACIENTE', () => {
    useAuthStore.setState({ isAuthenticated: true, user: makeUser(Role.PACIENTE) })

    mountSidebar(true, cy.stub(), '/catalog')

    // Items que SÍ debe ver
    cy.get('nav').contains('Catálogo').should('be.visible')
    cy.get('nav').contains('Agendar Cita').should('be.visible')
    cy.get('nav').contains('Mis Citas').should('be.visible')

    // Items que NO debe ver (no están en el DOM)
    cy.get('nav').contains('Dashboard').should('not.exist')
    // /^Citas$/ exact match: evita que 'Mis Citas' sea detectado como falso positivo
    cy.get('nav').contains(/^Citas$/).should('not.exist')
    cy.get('nav').contains('Servicios').should('not.exist')
    cy.get('nav').contains('Inventario').should('not.exist')
    cy.get('nav').contains('Usuarios').should('not.exist')
    cy.get('nav').contains('Horarios').should('not.exist')
    cy.get('nav').contains('Gestionar Catálogo').should('not.exist')
  })

  // -------------------------------------------------------------------------
  // TEST 3: CLIENTE ve los mismos items que PACIENTE
  // -------------------------------------------------------------------------
  // CLIENTE y PACIENTE tienen exactamente los mismos navItems.
  // Esto asegura que el negocio de manicura (con usuarios tipo CLIENTE) también
  // ve el menú correcto.
  // -------------------------------------------------------------------------
  it('muestra Catálogo, Agendar Cita y Mis Citas para CLIENTE', () => {
    useAuthStore.setState({ isAuthenticated: true, user: makeUser(Role.CLIENTE) })

    mountSidebar()

    cy.get('nav').contains('Catálogo').should('be.visible')
    cy.get('nav').contains('Agendar Cita').should('be.visible')
    cy.get('nav').contains('Mis Citas').should('be.visible')
    cy.get('nav').contains('Dashboard').should('not.exist')
  })

  // -------------------------------------------------------------------------
  // TEST 4: PROFESIONAL ve Catálogo, Citas y Gestionar Catálogo
  // -------------------------------------------------------------------------
  // PROFESIONAL tiene acceso a 3 items específicos.
  // No ve los items exclusivos de ADMIN ni los de PACIENTE/CLIENTE.
  // -------------------------------------------------------------------------
  it('muestra Catálogo, Citas y Gestionar Catálogo para PROFESIONAL', () => {
    useAuthStore.setState({ isAuthenticated: true, user: makeUser(Role.PROFESIONAL) })

    mountSidebar(true, cy.stub(), '/catalog')

    // Items que SÍ debe ver
    cy.get('nav').contains('Catálogo').should('be.visible')
    cy.get('nav').contains(/^Citas$/).should('be.visible')
    cy.get('nav').contains('Gestionar Catálogo').should('be.visible')

    // Items que NO debe ver
    cy.get('nav').contains('Dashboard').should('not.exist')
    cy.get('nav').contains('Servicios').should('not.exist')
    cy.get('nav').contains('Inventario').should('not.exist')
    cy.get('nav').contains('Usuarios').should('not.exist')
    cy.get('nav').contains('Horarios').should('not.exist')
    cy.get('nav').contains('Agendar Cita').should('not.exist')
    cy.get('nav').contains('Mis Citas').should('not.exist')
  })

  // -------------------------------------------------------------------------
  // TEST 5: RECEPCIONISTA ve Catálogo y Citas
  // -------------------------------------------------------------------------
  // RECEPCIONISTA tiene acceso a Catálogo (todos los roles) y Citas
  // (ADMIN, PROFESIONAL, RECEPCIONISTA).
  // -------------------------------------------------------------------------
  it('muestra Catálogo y Citas para RECEPCIONISTA', () => {
    useAuthStore.setState({ isAuthenticated: true, user: makeUser(Role.RECEPCIONISTA) })

    mountSidebar()

    cy.get('nav').contains('Catálogo').should('be.visible')
    cy.get('nav').contains(/^Citas$/).should('be.visible')

    cy.get('nav').contains('Dashboard').should('not.exist')
    cy.get('nav').contains('Gestionar Catálogo').should('not.exist')
    cy.get('nav').contains('Servicios').should('not.exist')
    cy.get('nav').contains('Agendar Cita').should('not.exist')
  })

  // -------------------------------------------------------------------------
  // TEST 6: Sin usuario logueado no se muestran items de navegación
  // -------------------------------------------------------------------------
  // Si user=null (estado sin sesión), el filtro `item.roles.includes(user.role)`
  // no se evalúa porque la condición `user &&` falla primero → filteredItems=[].
  // El nav queda vacío.
  // -------------------------------------------------------------------------
  it('no muestra ningún item de navegación si user es null', () => {
    useAuthStore.setState({ isAuthenticated: false, user: null })

    mountSidebar()

    // Con filteredItems=[], el nav no renderiza ningún NavLink
    cy.get('nav').find('a').should('not.exist')
  })

  // ===========================================================================
  // INFORMACIÓN DEL USUARIO EN EL FOOTER
  // ===========================================================================

  // -------------------------------------------------------------------------
  // TEST 7: El footer muestra el nombre y rol del usuario
  // -------------------------------------------------------------------------
  // El footer del Sidebar renderiza:
  //   - Avatar circular con la inicial del nombre (user?.name?.charAt(0))
  //   - Nombre completo: user?.name
  //   - Rol: user?.role
  //
  // Esto permite al usuario saber con qué cuenta está operando en todo momento.
  // -------------------------------------------------------------------------
  it('muestra el nombre y rol del usuario en el footer del sidebar', () => {
    const user = makeUser(Role.ADMIN, 'Ana García')
    useAuthStore.setState({ isAuthenticated: true, user })

    mountSidebar()

    // El nombre debe ser visible en el footer
    cy.get('aside').contains('Ana García').should('be.visible')

    // El rol también debe estar visible
    cy.get('aside').contains(Role.ADMIN).should('be.visible')

    // El avatar circular debe mostrar la inicial del nombre ('A')
    cy.get('aside').contains('A').should('be.visible')
  })

  // -------------------------------------------------------------------------
  // TEST 8: El avatar muestra la inicial en mayúscula
  // -------------------------------------------------------------------------
  // user?.name?.charAt(0).toUpperCase() → primera letra en mayúscula.
  // Probamos un nombre que empiece con minúscula para verificar la lógica.
  // -------------------------------------------------------------------------
  it('muestra la inicial del nombre en mayúscula en el avatar', () => {
    const user = makeUser(Role.PACIENTE, 'carlos paciente')
    useAuthStore.setState({ isAuthenticated: true, user })

    mountSidebar()

    // La 'C' debe aparecer como initial en el avatar
    cy.get('aside .rounded-full').should('contain.text', 'C')
  })

  // ===========================================================================
  // ESTADO VISUAL: ABIERTO / CERRADO (MOBILE)
  // ===========================================================================

  // -------------------------------------------------------------------------
  // TEST 9: Sidebar cerrado tiene clase -translate-x-full
  // -------------------------------------------------------------------------
  // Cuando la prop `open=false`, el <aside> recibe la clase `-translate-x-full`
  // (definida en el cn() condicional), lo que lo desplaza fuera de la pantalla.
  //
  // La clase CSS real en el componente:
  //   open ? 'translate-x-0' : '-translate-x-full'
  // -------------------------------------------------------------------------
  it('tiene la clase -translate-x-full cuando open es false (cerrado en mobile)', () => {
    useAuthStore.setState({ isAuthenticated: true, user: makeUser(Role.ADMIN) })

    mountSidebar(false) // open=false

    cy.get('aside').should('have.class', '-translate-x-full')
    cy.get('aside').should('not.have.class', 'translate-x-0')
  })

  // -------------------------------------------------------------------------
  // TEST 10: Sidebar abierto tiene clase translate-x-0
  // -------------------------------------------------------------------------
  // Cuando la prop `open=true`, el <aside> recibe la clase `translate-x-0`,
  // que lo hace visible deslizándolo desde la izquierda.
  // -------------------------------------------------------------------------
  it('tiene la clase translate-x-0 cuando open es true (abierto en mobile)', () => {
    useAuthStore.setState({ isAuthenticated: true, user: makeUser(Role.ADMIN) })

    mountSidebar(true) // open=true

    cy.get('aside').should('have.class', 'translate-x-0')
    cy.get('aside').should('not.have.class', '-translate-x-full')
  })

  // -------------------------------------------------------------------------
  // TEST 11: El botón X llama a onToggle (cierra el sidebar)
  // -------------------------------------------------------------------------
  // Dentro del sidebar hay un botón con el ícono <X> (solo visible en mobile).
  // Al hacer click, debe llamar al callback onToggle para que el componente
  // padre (AppLayout) cambie el estado sidebarOpen a false.
  //
  // Usamos cy.stub().as('onToggle') para espiar la llamada.
  // -------------------------------------------------------------------------
  it('llama a onToggle al hacer click en el botón X de cierre', () => {
    // El botón X tiene la clase `md:hidden` de Tailwind.
    // En un viewport ≥768px (breakpoint md) Tailwind aplica `display:none`,
    // lo que impide hacer click. Necesitamos simular un viewport mobile
    // (<768px) para que `md:hidden` no tenga efecto y el botón sea visible.
    cy.viewport(375, 812)

    useAuthStore.setState({ isAuthenticated: true, user: makeUser(Role.ADMIN) })

    const onToggle = cy.stub().as('onToggle')
    mountSidebar(true, onToggle)

    // Con viewport 375px, el botón X del header del aside es visible y clickeable
    cy.get('aside button').first().should('be.visible').click()

    // onToggle debe haber sido llamado exactamente una vez
    cy.get('@onToggle').should('have.been.calledOnce')
  })

  // -------------------------------------------------------------------------
  // TEST 12: El backdrop llama a onToggle cuando está visible
  // -------------------------------------------------------------------------
  // Cuando open=true, se renderiza el div de backdrop (bg-black/50).
  // Al hacer click en él, debe llamar a onToggle para cerrar el sidebar.
  // -------------------------------------------------------------------------
  it('llama a onToggle al hacer click en el backdrop', () => {
    useAuthStore.setState({ isAuthenticated: true, user: makeUser(Role.ADMIN) })

    const onToggle = cy.stub().as('onToggle')
    mountSidebar(true, onToggle)

    // El backdrop solo existe cuando open=true
    cy.get('.fixed.inset-0.bg-black\\/50').should('exist')
    cy.get('.fixed.inset-0.bg-black\\/50').click({ force: true })

    cy.get('@onToggle').should('have.been.calledOnce')
  })

  // -------------------------------------------------------------------------
  // TEST 13: El backdrop NO existe cuando el sidebar está cerrado
  // -------------------------------------------------------------------------
  // Cuando open=false, el componente no renderiza el backdrop en absoluto
  // (está en una condición JSX: `{open && <div ...>}`).
  // -------------------------------------------------------------------------
  it('no renderiza el backdrop cuando open es false', () => {
    useAuthStore.setState({ isAuthenticated: true, user: makeUser(Role.ADMIN) })

    mountSidebar(false) // open=false → backdrop no debe existir

    cy.get('.fixed.inset-0.bg-black\\/50').should('not.exist')
  })

  // ===========================================================================
  // NAVLINK ACTIVO
  // ===========================================================================

  // -------------------------------------------------------------------------
  // TEST 14: El NavLink de la ruta activa tiene la clase bg-primary
  // -------------------------------------------------------------------------
  // react-router inyecta `isActive=true` al NavLink cuyo `to` coincide con
  // la URL del MemoryRouter (initialEntries).
  //
  // En el callback className del NavLink:
  //   isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground ...'
  //
  // Pasamos initialEntries=['/catalog'] para que el NavLink "Catálogo" quede activo.
  // -------------------------------------------------------------------------
  it('aplica la clase bg-primary al NavLink de la ruta actualmente activa', () => {
    useAuthStore.setState({ isAuthenticated: true, user: makeUser(Role.ADMIN) })

    mountSidebar(true, cy.stub(), '/catalog') // URL activa: /catalog

    // El NavLink de Catálogo debe tener la clase activa
    cy.get('nav').contains('a', 'Catálogo')
      .invoke('attr', 'class')
      .should('include', 'bg-primary')

    // El NavLink de Dashboard (ruta inactiva) NO debe tener la clase activa
    cy.get('nav').contains('a', 'Dashboard')
      .invoke('attr', 'class')
      .should('not.include', 'bg-primary')
  })

  // -------------------------------------------------------------------------
  // TEST 15: El NavLink activo también tiene la clase text-primary-foreground
  // -------------------------------------------------------------------------
  // El estilo activo completo es 'bg-primary text-primary-foreground'.
  // Verificamos ambas clases para confirmar la combinación visual completa.
  // -------------------------------------------------------------------------
  it('el NavLink activo tiene texto de color primary-foreground', () => {
    useAuthStore.setState({ isAuthenticated: true, user: makeUser(Role.ADMIN) })

    mountSidebar(true, cy.stub(), '/dashboard') // URL activa: /dashboard

    cy.get('nav').contains('a', 'Dashboard')
      .invoke('attr', 'class')
      .should('include', 'text-primary-foreground')

    // Los NavLinks inactivos tienen text-muted-foreground
    cy.get('nav').contains('a', 'Catálogo')
      .invoke('attr', 'class')
      .should('include', 'text-muted-foreground')
  })
})
