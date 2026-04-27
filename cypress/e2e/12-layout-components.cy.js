// cypress/e2e/12-layout-components.cy.js

// =============================================================================
// PRUEBAS DE COMPONENTES DE LAYOUT
// =============================================================================
//
// Este archivo prueba los tres componentes que conforman el layout principal
// de la aplicación:
//
//  1. ProtectedRoute  — Guardia de rutas basada en autenticación y rol.
//     Archivo: src/components/layout/ProtectedRoute.tsx
//     Lógica:
//       - Si el usuario NO está autenticado → redirige a /login
//       - Si el usuario NO tiene el rol requerido → redirige a /catalog
//       - Si el usuario SÍ tiene el rol → renderiza el <Outlet> (contenido)
//
//  2. AppLayout  — Estructura visual principal: sidebar + área de contenido.
//     Archivo: src/components/layout/AppLayout.tsx
//     Lógica:
//       - Renderiza <Sidebar> y un <main> que contiene el <Outlet>
//       - Maneja el estado `sidebarOpen` (boolean) para mostrar/ocultar
//         el sidebar en dispositivos móviles
//       - En desktop (md+) el sidebar es siempre visible vía CSS
//
//  3. Sidebar  — Menú lateral de navegación filtrado por rol.
//     Archivo: src/components/layout/Sidebar.tsx
//     Lógica:
//       - Filtra los navItems según el rol del usuario logueado
//       - Marca el NavLink activo con clase `bg-primary` (react-router isActive)
//       - Botón "Cerrar sesión" limpia el store de Zustand y navega a /login
//       - En móvil: header fijo con botón hamburguesa <Menu> y backdrop oscuro
//
// ESTRATEGIA DE TESTING:
//   Probamos estos componentes mediante E2E completo porque dependen del
//   router, del store de Zustand y del renderizado real del DOM.
//   Esto nos da mayor confianza que tests unitarios con mocks.
//
// HERRAMIENTAS USADAS:
//   - cy.loginByApi()     → Login vía API sin interactuar con la UI (más rápido)
//   - cy.logout()         → Limpia localStorage y visita /login
//   - cy.fixture()        → Carga datos de cypress/fixtures/test-data.json
//   - cy.viewport()       → Cambia el tamaño de la ventana para tests móviles
//   - .should()           → Aserción sobre un elemento o valor
//   - .invoke('attr')     → Lee un atributo HTML de un elemento
// =============================================================================

describe('Componentes de Layout', () => {
  /**
   * Cargamos los datos de prueba una sola vez antes de todos los tests.
   * cy.fixture() lee cypress/fixtures/test-data.json y lo devuelve como objeto.
   * Guardamos la referencia en `testData` para usarla en todos los contextos.
   */
  let testData;

  before(() => {
    cy.fixture('test-data').then((data) => {
      testData = data;
    });
  });

  // ===========================================================================
  // 1. PROTECTEDROUTE — Guardia de acceso por autenticación y rol
  // ===========================================================================
  //
  // ProtectedRoute es un componente que envuelve rutas para protegerlas.
  // Lee el estado de Zustand (isAuthenticated, user.role) y decide:
  //   a) Si no hay sesión → <Navigate to="/login" replace />
  //   b) Si el rol no está en allowedRoles → <Navigate to="/catalog" replace />
  //   c) En caso contrario → <Outlet /> (renderiza la ruta hija)
  //
  // IMPORTANTE: Usamos /dashboard como ruta de prueba porque en App.tsx está
  // protegida con allowedRoles={[Role.ADMIN]}, lo que nos permite probar
  // los tres escenarios con la misma ruta.
  // ===========================================================================
  context('ProtectedRoute — Guardia de rutas', () => {

    // -------------------------------------------------------------------------
    // TEST 1: Acceso sin autenticación
    // -------------------------------------------------------------------------
    // Cuando un usuario no autenticado intenta acceder a una ruta protegida,
    // debe ser redirigido automáticamente a /login.
    //
    // cy.clearLocalStorage() garantiza que no queden tokens residuales de
    // tests anteriores, simulando un navegador limpio.
    // -------------------------------------------------------------------------
    it('redirige a /login cuando el usuario NO está autenticado', () => {
      // Limpiamos cualquier sesión previa para simular usuario no logueado
      cy.clearLocalStorage();

      // Intentamos acceder directamente a una ruta protegida
      cy.visit('/dashboard');

      // ProtectedRoute detecta isAuthenticated=false y ejecuta <Navigate to="/login">
      cy.url().should('include', '/login');

      // Verificamos que estamos en la pantalla de login (no en un error 404)
      cy.contains('Iniciar sesión').should('be.visible');
    });

    // -------------------------------------------------------------------------
    // TEST 2: Acceso con rol incorrecto (autorización insuficiente)
    // -------------------------------------------------------------------------
    // Un PACIENTE intenta acceder a /dashboard, que solo permite ADMIN.
    // ProtectedRoute lee allowedRoles=[Role.ADMIN] y, como el rol del usuario
    // es PACIENTE (no está en la lista), redirige a /catalog.
    //
    // Esto prueba la lógica:
    //   if (allowedRoles && !allowedRoles.includes(user.role)) {
    //     return <Navigate to="/catalog" replace />;
    //   }
    // -------------------------------------------------------------------------
    it('redirige a /catalog cuando el usuario NO tiene el rol requerido (PACIENTE → /dashboard)', () => {
      // Hacemos login como PACIENTE (rol sin acceso a /dashboard)
      cy.loginByApi(testData.dental.users.paciente1.phone, testData.password);

      // Intentamos entrar a la ruta exclusiva de ADMIN
      cy.visit('/dashboard');

      // ProtectedRoute detecta que PACIENTE no está en allowedRoles=[ADMIN]
      // y ejecuta <Navigate to="/catalog" replace />
      cy.url().should('include', '/catalog');

      // Verificamos que el catálogo se muestra correctamente (no un error)
      cy.contains('Catálogo').should('be.visible');
    });

    // -------------------------------------------------------------------------
    // TEST 3: Acceso con el rol correcto
    // -------------------------------------------------------------------------
    // Un ADMIN visita /dashboard. Su rol SÍ está en allowedRoles=[Role.ADMIN],
    // por lo que ProtectedRoute renderiza el <Outlet> con el contenido real.
    //
    // Verificamos que NO se produce una redirección y que el contenido
    // del Dashboard es visible.
    // -------------------------------------------------------------------------
    it('renderiza el contenido cuando el usuario SÍ tiene el rol requerido (ADMIN → /dashboard)', () => {
      // Hacemos login como ADMIN (rol con acceso completo)
      cy.loginByApi(testData.dental.users.admin.phone, testData.password);
      cy.visit('/dashboard');

      // La URL debe permanecer en /dashboard (sin redirección)
      cy.url().should('include', '/dashboard');

      // El contenido del dashboard debe estar visible
      cy.contains('h1', 'Dashboard').should('be.visible');
    });
  });

  // ===========================================================================
  // 2. APPLAYOUT — Estructura principal: sidebar + área de contenido
  // ===========================================================================
  //
  // AppLayout es el contenedor visual que envuelve todas las rutas protegidas.
  // Su estructura HTML es:
  //
  //   <div class="flex h-screen">
  //     <Sidebar open={sidebarOpen} onToggle={...} />
  //     <main class="flex-1 overflow-auto ...">
  //       <div class="p-4 sm:p-6">
  //         <Outlet />   ← aquí se renderiza la página activa
  //       </div>
  //     </main>
  //   </div>
  //
  // En mobile, el Sidebar se oculta con CSS (-translate-x-full) y se muestra
  // con el botón hamburguesa que cambia el estado `sidebarOpen`.
  // ===========================================================================
  context('AppLayout — Estructura visual principal', () => {

    // Hacemos login como admin antes de cada test de este contexto
    beforeEach(() => {
      cy.loginByApi(testData.dental.users.admin.phone, testData.password);
    });

    // -------------------------------------------------------------------------
    // TEST 4: El sidebar existe en el DOM (desktop)
    // -------------------------------------------------------------------------
    // En desktop (viewport por defecto: 1280x720), el sidebar siempre se
    // renderiza con display visible. Verificamos que el tag <aside> existe.
    //
    // Usamos el selector de tag `aside` porque es el elemento semántico
    // que usa el componente Sidebar.
    // -------------------------------------------------------------------------
    it('renderiza el <aside> del sidebar en viewport desktop', () => {
      cy.visit('/dashboard');

      // El <aside> del Sidebar debe estar en el DOM
      cy.get('aside').should('exist');

      // Y debe ser visible en desktop (md:static → no tiene transform)
      cy.get('aside').should('be.visible');
    });

    // -------------------------------------------------------------------------
    // TEST 5: El área main renderiza el contenido del Outlet
    // -------------------------------------------------------------------------
    // AppLayout envuelve el <Outlet> en un <main>. Verificamos que al
    // navegar a distintas rutas, el contenido cambia dentro del <main>,
    // lo que confirma que el <Outlet> funciona correctamente.
    // -------------------------------------------------------------------------
    it('renderiza el contenido de la ruta activa dentro del área <main>', () => {
      cy.visit('/catalog');

      // El tag <main> debe existir (es el contenedor del Outlet)
      cy.get('main').should('exist');

      // El contenido de la página Catalog debe estar dentro del <main>
      cy.get('main').contains('Catálogo').should('be.visible');
    });

    // -------------------------------------------------------------------------
    // TEST 6: Header fijo visible en viewport móvil
    // -------------------------------------------------------------------------
    // En mobile, AppLayout muestra un header fijo en la parte superior con:
    //   - Botón hamburguesa (<Menu> de lucide-react)
    //   - Logo de la app
    //   - Nombre "SistemaCitas"
    //
    // Este header tiene la clase `md:hidden`, por lo que SOLO es visible
    // en viewports menores a 768px (breakpoint md de Tailwind).
    //
    // cy.viewport(375, 812) simula un iPhone SE/12.
    // -------------------------------------------------------------------------
    it('muestra el header móvil con botón hamburguesa en viewport móvil (375px)', () => {
      cy.viewport(375, 812);
      cy.visit('/dashboard');

      // El header fijo superior (md:hidden) debe ser visible en mobile
      // Buscamos el botón hamburguesa que llama a onToggle
      // El componente usa <Menu className="h-5 w-5" /> dentro de un <button>
      cy.get('button').find('svg').should('exist');

      // El nombre de la app debe ser visible en el header móvil
      cy.contains('SistemaCitas').should('be.visible');
    });

    // -------------------------------------------------------------------------
    // TEST 7: Clic en hamburguesa abre el sidebar (móvil)
    // -------------------------------------------------------------------------
    // En mobile, el sidebar inicia oculto (-translate-x-full) porque
    // `sidebarOpen` arranca en `false`.
    //
    // Al hacer click en el botón hamburguesa, se ejecuta
    // `setSidebarOpen((v) => !v)`, cambiando el estado a `true`.
    //
    // React re-renderiza el <aside> con la clase `translate-x-0`,
    // lo que hace que el sidebar deslice hacia adentro visualmente.
    //
    // Verificamos la presencia de `translate-x-0` en el className del aside.
    // -------------------------------------------------------------------------
    it('abre el sidebar al hacer clic en el botón hamburguesa (móvil)', () => {
      cy.viewport(375, 812);
      cy.visit('/dashboard');

      // El header fijo tiene el único botón visible en la parte superior en mobile
      // Hacemos click en el primer botón del header (hamburguesa)
      cy.get('.fixed.top-0 button').first().click();

      // Después del click, sidebarOpen=true, el <aside> recibe la clase translate-x-0
      // (la clase -translate-x-full es reemplazada por translate-x-0)
      cy.get('aside').should('have.class', 'translate-x-0');
    });

    // -------------------------------------------------------------------------
    // TEST 8: Clic en el backdrop cierra el sidebar (móvil)
    // -------------------------------------------------------------------------
    // Cuando el sidebar está abierto (sidebarOpen=true), se renderiza un
    // <div class="fixed inset-0 z-40 bg-black/50 md:hidden"> (backdrop).
    //
    // Al hacer click en este backdrop, se ejecuta `onToggle` que cambia
    // `sidebarOpen` de true a false, devolviendo la clase `-translate-x-full`
    // al <aside>.
    //
    // .force: true es necesario porque el backdrop cubre toda la pantalla
    // y Cypress a veces lo considera "detrás" de otros elementos.
    // -------------------------------------------------------------------------
    it('cierra el sidebar al hacer clic en el backdrop (móvil)', () => {
      cy.viewport(375, 812);
      cy.visit('/dashboard');

      // Primero abrimos el sidebar
      cy.get('.fixed.top-0 button').first().click();
      cy.get('aside').should('have.class', 'translate-x-0');

      // El backdrop es el div semitransparente con bg-black/50
      cy.get('.fixed.inset-0.bg-black\\/50').click({ force: true });

      // Después del click en el backdrop, sidebarOpen vuelve a false
      // El <aside> recupera la clase -translate-x-full
      cy.get('aside').should('have.class', '-translate-x-full');
    });
  });

  // ===========================================================================
  // 3. SIDEBAR — Menú de navegación filtrado por rol
  // ===========================================================================
  //
  // Sidebar es el componente más complejo del layout. Sus responsabilidades:
  //
  //   a) Filtrar navItems por el rol del usuario logueado:
  //      const filteredItems = navItems.filter(
  //        (item) => user && item.roles.includes(user.role)
  //      );
  //
  //   b) Renderizar NavLinks con estilos active/inactive (react-router isActive)
  //
  //   c) Mostrar nombre y rol del usuario en el footer del sidebar
  //
  //   d) Botón "Cerrar sesión": llama a logout() del store y navega a /login
  //
  // Roles y sus navItems:
  //   ADMIN      → Dashboard, Catálogo, Citas, Gestionar Catálogo, Horarios,
  //                Servicios, Inventario, Usuarios
  //   PROFESIONAL → Catálogo, Citas, Gestionar Catálogo
  //   RECEPCIONISTA → Catálogo, Citas
  //   PACIENTE/CLIENTE → Catálogo, Agendar Cita, Mis Citas
  // ===========================================================================
  context('Sidebar — Navegación filtrada por rol', () => {

    // -------------------------------------------------------------------------
    // TEST 9: ADMIN ve todos los items de navegación disponibles
    // -------------------------------------------------------------------------
    // El rol ADMIN es el único que tiene acceso a TODOS los navItems.
    // Verificamos que los 8 items definidos para ADMIN se muestran.
    //
    // Usamos `cy.get('nav')` para acotar la búsqueda al área de navegación
    // y evitar falsos positivos con texto en el contenido de la página.
    // -------------------------------------------------------------------------
    it('muestra todos los items de navegación para el rol ADMIN', () => {
      cy.loginByApi(testData.dental.users.admin.phone, testData.password);
      cy.visit('/dashboard');

      // Verificamos cada item que el rol ADMIN debe ver
      cy.get('nav').contains('Dashboard').should('be.visible');
      cy.get('nav').contains('Catálogo').should('be.visible');
      // /^Citas$/ exacto: evita match parcial con 'Mis Citas'
      cy.get('nav').contains(/^Citas$/).should('be.visible');
      cy.get('nav').contains('Gestionar Catálogo').should('be.visible');
      cy.get('nav').contains('Horarios').should('be.visible');
      cy.get('nav').contains('Servicios').should('be.visible');
      cy.get('nav').contains('Inventario').should('be.visible');
      cy.get('nav').contains('Usuarios').should('be.visible');
    });

    // -------------------------------------------------------------------------
    // TEST 10: PACIENTE solo ve sus items correspondientes
    // -------------------------------------------------------------------------
    // El rol PACIENTE solo tiene acceso a 3 items: Catálogo, Agendar Cita
    // y Mis Citas. El filtro `item.roles.includes(user.role)` excluye
    // todos los demás items (Dashboard, Citas, Servicios, etc.).
    //
    // Verificamos POSITIVAMENTE los que SÍ debe ver y NEGATIVAMENTE
    // los que NO debe ver.
    //
    // .should('not.exist') verifica que el elemento NO está en el DOM,
    // no solo que está oculto. Esto es más estricto y correcto aquí
    // porque el filtro elimina los items del renderizado completamente.
    // -------------------------------------------------------------------------
    it('muestra solo Catálogo, Agendar Cita y Mis Citas para el rol PACIENTE', () => {
      cy.loginByApi(testData.dental.users.paciente1.phone, testData.password);
      cy.visit('/catalog');

      // Items que SÍ debe ver el PACIENTE
      cy.get('nav').contains('Catálogo').should('be.visible');
      cy.get('nav').contains('Agendar Cita').should('be.visible');
      cy.get('nav').contains('Mis Citas').should('be.visible');

      // Items que NO debe ver el PACIENTE (no están en el DOM)
      cy.get('nav').contains('Dashboard').should('not.exist');
      cy.get('nav').contains('Servicios').should('not.exist');
      cy.get('nav').contains('Inventario').should('not.exist');
      cy.get('nav').contains('Usuarios').should('not.exist');
      cy.get('nav').contains('Horarios').should('not.exist');
    });

    // -------------------------------------------------------------------------
    // TEST 11: PROFESIONAL ve solo sus items correspondientes
    // -------------------------------------------------------------------------
    // El rol PROFESIONAL tiene acceso a: Catálogo, Citas y Gestionar Catálogo.
    // No tiene acceso a las rutas exclusivas de ADMIN.
    // -------------------------------------------------------------------------
    it('muestra Catálogo, Citas y Gestionar Catálogo para el rol PROFESIONAL', () => {
      cy.loginByApi(testData.dental.users.profesional1.phone, testData.password);
      cy.visit('/catalog');

      // Items que SÍ debe ver el PROFESIONAL
      cy.get('nav').contains('Catálogo').should('be.visible');
      // /^Citas$/ exacto: evita match parcial con 'Mis Citas'
      cy.get('nav').contains(/^Citas$/).should('be.visible');
      cy.get('nav').contains('Gestionar Catálogo').should('be.visible');

      // Items que NO debe ver el PROFESIONAL (solo ADMIN)
      cy.get('nav').contains('Dashboard').should('not.exist');
      cy.get('nav').contains('Servicios').should('not.exist');
      cy.get('nav').contains('Inventario').should('not.exist');
      cy.get('nav').contains('Usuarios').should('not.exist');
      cy.get('nav').contains('Horarios').should('not.exist');

      // Tampoco ve los items de PACIENTE/CLIENTE
      cy.get('nav').contains('Agendar Cita').should('not.exist');
      cy.get('nav').contains('Mis Citas').should('not.exist');
    });

    // -------------------------------------------------------------------------
    // TEST 12: El botón "Cerrar sesión" cierra la sesión y redirige a /login
    // -------------------------------------------------------------------------
    // El handler `handleLogout` en Sidebar hace dos cosas:
    //   1. logout() → limpia el store de Zustand (isAuthenticated=false, user=null)
    //   2. navigate('/login') → redirige al usuario a la pantalla de login
    //
    // Verificamos que:
    //   a) La URL cambia a /login
    //   b) Se muestra el formulario de login
    //   c) El localStorage ya no tiene la clave 'auth-storage' con sesión activa
    // -------------------------------------------------------------------------
    it('cierra la sesión y redirige a /login al hacer clic en "Cerrar sesión"', () => {
      cy.loginByApi(testData.dental.users.admin.phone, testData.password);
      cy.visit('/dashboard');

      // Verificamos que estamos logueados y en el dashboard
      cy.url().should('include', '/dashboard');

      // Hacemos click en el botón de logout
      // Usamos cy.contains() porque el botón tiene texto + ícono SVG
      cy.contains('button', 'Cerrar sesión').click();

      // Después del logout, debemos estar en /login
      cy.url().should('include', '/login');

      // La pantalla de login debe ser visible
      cy.contains('Iniciar sesión').should('be.visible');

      // El localStorage ya no debe tener la sesión activa
      cy.window().then((win) => {
        const rawStorage = win.localStorage.getItem('auth-storage');
        // Si no existe la clave, rawStorage será null → la sesión fue limpiada
        if (rawStorage) {
          const stored = JSON.parse(rawStorage);
          // Si existe la clave, isAuthenticated debe ser false
          expect(stored.state.isAuthenticated).to.equal(false);
        }
        // Si rawStorage es null, el test también pasa (sesión completamente limpia)
      });
    });

    // -------------------------------------------------------------------------
    // TEST 13: El NavLink de la ruta activa tiene estilos de "activo"
    // -------------------------------------------------------------------------
    // react-router inyecta `isActive=true` al NavLink cuando su `to` coincide
    // con la URL actual. En Sidebar, cuando isActive=true se aplica la clase
    // `bg-primary text-primary-foreground`.
    //
    // Navegamos a /catalog y verificamos que el NavLink "Catálogo" tiene
    // la clase `bg-primary`.
    //
    // Usamos .invoke('attr', 'class') para inspeccionar las clases CSS del
    // elemento y verificar que contiene 'bg-primary'.
    // -------------------------------------------------------------------------
    it('aplica la clase bg-primary al NavLink de la ruta activa', () => {
      cy.loginByApi(testData.dental.users.admin.phone, testData.password);

      // Visitamos /catalog para activar ese NavLink
      cy.visit('/catalog');

      // Buscamos el NavLink de "Catálogo" dentro del nav del sidebar
      // y verificamos que tiene la clase bg-primary (estado activo)
      cy.get('nav').contains('a', 'Catálogo')
        .invoke('attr', 'class')
        .should('include', 'bg-primary');

      // Y verificamos que el NavLink de "Dashboard" NO tiene la clase activa
      // porque no estamos en esa ruta
      cy.get('nav').contains('a', 'Dashboard')
        .invoke('attr', 'class')
        .should('not.include', 'bg-primary');
    });

    // -------------------------------------------------------------------------
    // TEST 14: El footer del sidebar muestra el nombre y rol del usuario
    // -------------------------------------------------------------------------
    // El footer del Sidebar renderiza:
    //   - Avatar circular con la inicial del nombre (user?.name?.charAt(0))
    //   - Nombre completo del usuario (user?.name)
    //   - Rol del usuario (user?.role)
    //
    // Esto es importante para que el usuario sepa con qué cuenta está operando.
    // -------------------------------------------------------------------------
    it('muestra el nombre y rol del usuario en el footer del sidebar', () => {
      cy.loginByApi(testData.dental.users.admin.phone, testData.password);
      cy.visit('/dashboard');

      // El nombre del admin debe aparecer en el footer del sidebar
      cy.get('aside').contains(testData.dental.users.admin.name).should('be.visible');

      // El rol también debe estar visible
      cy.get('aside').contains(testData.dental.users.admin.role).should('be.visible');
    });
  });
});
