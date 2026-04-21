// cypress/e2e/11-navigation.cy.js

// =============================================================================
// PRUEBAS DE NAVEGACIÓN Y AUTORIZACIÓN POR ROL
// =============================================================================
//
// Estas pruebas verifican:
// 1. Que la sidebar muestra los items de navegación correctos según el rol
// 2. Que las rutas protegidas redirigen correctamente
// 3. Que un usuario sin sesión no puede acceder a páginas protegidas
//
// La sidebar se configura dinámicamente según el rol del usuario:
//
// | Ruta              | ADMIN | PROFESIONAL | RECEPCIONISTA | PACIENTE/CLIENTE |
// |-------------------|-------|-------------|---------------|------------------|
// | /dashboard        |   ✓   |             |               |                  |
// | /catalog          |   ✓   |      ✓      |       ✓      |        ✓         |
// | /book             |       |             |               |        ✓         |
// | /my-appointments  |       |             |               |        ✓         |
// | /appointments     |   ✓   |      ✓      |       ✓       |                  |
// | /portfolio-manage |   ✓   |      ✓      |               |                  |
// | /schedule-manage  |   ✓   |             |               |                  |
// | /services         |   ✓   |             |               |                  |
// | /products         |   ✓   |             |               |                  |
// | /users            |   ✓   |             |               |                  |
//
// CONCEPTOS DE CYPRESS QUE SE USAN:
// - Verificar presencia/ausencia de elementos con .should('exist') / .should('not.exist')
// - cy.url().should('include', ...) para verificar redirecciones
// - cy.contains() para buscar texto en la sidebar
// - Testear la misma funcionalidad desde diferentes roles
// =============================================================================

describe('Navegación y Autorización por Rol', () => {
  let testData;

  before(() => {
    cy.fixture('test-data').then((data) => {
      testData = data;
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Sidebar del ADMIN
  // ---------------------------------------------------------------------------
  // Un ADMIN tiene acceso a TODAS las secciones de la app.
  // Su sidebar debería mostrar todos los links de navegación.
  // ---------------------------------------------------------------------------
  context('Sidebar del ADMIN', () => {
    beforeEach(() => {
      cy.loginByApi(testData.dental.users.admin.phone, testData.password);
      cy.visit('/dashboard');
    });

    /**
     * TEST: La sidebar del ADMIN muestra todos los links
     *
     * ¿Qué prueba?
     * - Que el ADMIN ve: Dashboard, Catálogo, Citas, Gestionar Catálogo,
     *   Horarios, Servicios, Inventario, Usuarios
     * - No debería ver: Agendar Cita, Mis Citas (que son solo para pacientes)
     *
     * cy.contains('nav ...', 'texto') busca el texto dentro de un elemento <nav>.
     * Usamos esto para asegurarnos de que buscamos EN la sidebar, no en el contenido.
     *
     * NOTA: Buscamos los textos de la sidebar, no los paths de las rutas.
     */
    it('debería mostrar todos los links de navegación para ADMIN', () => {
      // Links que SÍ debe ver el ADMIN
      // Usamos cy.get('nav') para buscar solo dentro de la sidebar y evitar
      // que cy.contains('Citas') también encuentre 'SistemaCitas' en el header móvil
      cy.get('nav').within(() => {
        cy.contains('Dashboard').should('be.visible');
        cy.contains('Catálogo').should('be.visible');
        cy.contains('Citas').should('be.visible');
        cy.contains('Gestionar Catálogo').should('be.visible');
        cy.contains('Horarios').should('be.visible');
        cy.contains('Servicios').should('be.visible');
        cy.contains('Inventario').should('be.visible');
        cy.contains('Usuarios').should('be.visible');
      });
    });

    /**
     * TEST: El nombre del usuario y el botón de cerrar sesión se muestran
     *
     * ¿Qué prueba?
     * - Que la sidebar muestra el nombre del usuario logueado
     * - Que el botón "Cerrar sesión" está visible
     */
    it('debería mostrar el nombre del usuario y el botón de cerrar sesión', () => {
      cy.contains(testData.dental.users.admin.name).should('be.visible');
      cy.contains('Cerrar sesión').should('be.visible');
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Sidebar del PACIENTE / CLIENTE
  // ---------------------------------------------------------------------------
  // Un PACIENTE solo tiene acceso a: Catálogo, Agendar Cita, Mis Citas.
  // NO debería ver: Dashboard, Servicios, Inventario, Usuarios, etc.
  // ---------------------------------------------------------------------------
  context('Sidebar del PACIENTE', () => {
    beforeEach(() => {
      cy.loginByApi(testData.dental.users.paciente1.phone, testData.password);
      cy.visit('/catalog');
    });

    /**
     * TEST: La sidebar del PACIENTE muestra solo sus links
     *
     * ¿Qué prueba?
     * - Que el paciente ve: Catálogo, Agendar Cita, Mis Citas
     * - Que NO ve: Dashboard, Servicios, Inventario, Usuarios, Horarios
     *
     * .should('not.exist') verifica que un elemento NO existe en el DOM.
     * Es lo opuesto a .should('exist').
     *
     * IMPORTANTE: .should('not.exist') vs .should('not.be.visible'):
     * - not.exist → El elemento NO ESTÁ en el HTML
     * - not.be.visible → El elemento ESTÁ en el HTML pero no se ve (display:none, etc.)
     * - Usamos not.exist porque la sidebar no renderiza los links que no corresponden al rol
     */
    it('debería mostrar solo los links permitidos para PACIENTE', () => {
      // Links que SÍ debe ver
      cy.contains('Catálogo').should('be.visible');
      cy.contains('Agendar Cita').should('be.visible');
      cy.contains('Mis Citas').should('be.visible');
    });

    /**
     * TEST: El paciente NO ve los links de administración
     *
     * ¿Qué prueba?
     * - Que los links de admin no aparecen en la sidebar del paciente
     * - Dashboard, Servicios, Inventario, Horarios, Usuarios NO están
     */
    it('no debería mostrar los links de administración para PACIENTE', () => {
      cy.contains('a', 'Dashboard').should('not.exist');
      cy.contains('a', 'Servicios').should('not.exist');
      cy.contains('a', 'Inventario').should('not.exist');
      cy.contains('a', 'Horarios').should('not.exist');
      cy.contains('a', 'Usuarios').should('not.exist');
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Sidebar del PROFESIONAL
  // ---------------------------------------------------------------------------
  context('Sidebar del PROFESIONAL', () => {
    beforeEach(() => {
      cy.loginByApi(testData.dental.users.profesional1.phone, testData.password);
      cy.visit('/appointments');
    });

    /**
     * TEST: La sidebar del PROFESIONAL muestra sus links
     *
     * ¿Qué prueba?
     * - Que el profesional ve: Catálogo, Citas, Gestionar Catálogo
     * - No ve: Dashboard, Servicios, Inventario, Horarios, Usuarios
     */
    it('debería mostrar los links correctos para PROFESIONAL', () => {
      cy.get('nav').within(() => {
        cy.contains('Catálogo').should('be.visible');
        cy.contains('Citas').should('be.visible');
        cy.contains('Gestionar Catálogo').should('be.visible');
      });
    });

    it('no debería mostrar links de admin para PROFESIONAL', () => {
      cy.contains('a', 'Dashboard').should('not.exist');
      cy.contains('a', 'Servicios').should('not.exist');
      cy.contains('a', 'Inventario').should('not.exist');
      cy.contains('a', 'Usuarios').should('not.exist');
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Redirecciones de Rutas Protegidas
  // ---------------------------------------------------------------------------
  // Estas pruebas verifican que las rutas protegidas redirigen correctamente
  // cuando un usuario no tiene permiso para acceder.
  // ---------------------------------------------------------------------------
  context('Rutas Protegidas — Sin Autenticación', () => {
    /**
     * TEST: Páginas protegidas redirigen a /login sin sesión
     *
     * ¿Qué prueba?
     * - Que TODAS las rutas protegidas redirigen a /login si no hay sesión activa
     * - Probamos varias rutas para ser exhaustivos
     *
     * Este es un test parametrizado: usamos un array de rutas y verificamos
     * cada una. Es una técnica común para evitar repetir el mismo test.
     *
     * NOTA: En Cypress, podemos usar forEach para iterar sobre datos y
     * crear tests dinámicos. Cada iteración crea un test independiente.
     */
    const protectedRoutes = [
      '/dashboard',
      '/appointments',
      '/services',
      '/products',
      '/users',
      '/schedule-manage',
      '/portfolio-manage',
      '/book',
      '/my-appointments',
      '/catalog',
    ];

    protectedRoutes.forEach((route) => {
      it(`debería redirigir ${route} a /login sin sesión activa`, () => {
        cy.visit(route);
        cy.url().should('include', '/login');
      });
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Redirecciones de Rutas Protegidas — Rol Incorrecto
  // ---------------------------------------------------------------------------
  context('Rutas Protegidas — Rol Incorrecto', () => {
    /**
     * TEST: Un PACIENTE que intenta acceder a /services es redirigido a /catalog
     *
     * ¿Qué prueba?
     * - Que la app redirige a /catalog cuando el rol no tiene permiso
     * - /services es solo para ADMIN
     * - El paciente es redirigido a /catalog (la página "segura" para su rol)
     *
     * La lógica está en ProtectedRoute.tsx:
     * - Si no está autenticado → /login
     * - Si el rol no está en allowedRoles → /catalog
     */
    it('debería redirigir a /catalog si un PACIENTE intenta acceder a /services', () => {
      cy.loginByApi(testData.dental.users.paciente1.phone, testData.password);
      cy.visit('/services');
      cy.url().should('include', '/catalog');
    });

    /**
     * TEST: Un RECEPCIONISTA que intenta acceder a /products es redirigido
     *
     * ¿Qué prueba?
     * - /products es solo para ADMIN
     * - Un RECEPCIONISTA no tiene acceso y es redirigido
     */
    it('debería redirigir a /catalog si un RECEPCIONISTA intenta acceder a /products', () => {
      cy.loginByApi(testData.dental.users.recepcionista.phone, testData.password);
      cy.visit('/products');
      cy.url().should('include', '/catalog');
    });

    /**
     * TEST: Un PROFESIONAL que intenta acceder a /dashboard es redirigido
     *
     * ¿Qué prueba?
     * - /dashboard es solo para ADMIN
     * - Un PROFESIONAL es redirigido a /catalog
     */
    it('debería redirigir a /catalog si un PROFESIONAL intenta acceder a /dashboard', () => {
      cy.loginByApi(testData.dental.users.profesional1.phone, testData.password);
      cy.visit('/dashboard');
      cy.url().should('include', '/catalog');
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Navegación entre páginas
  // ---------------------------------------------------------------------------
  context('Navegación entre Páginas', () => {
    /**
     * TEST: Navegar entre páginas usando la sidebar
     *
     * ¿Qué prueba?
     * - Que al hacer click en un link de la sidebar, la página cambia
     * - Que la URL se actualiza correctamente
     * - Que el contenido de la nueva página se muestra
     *
     * Este test simula la navegación real del usuario:
     * Click en "Servicios" → ver la página de servicios
     * Click en "Inventario" → ver la página de inventario
     */
    it('debería navegar correctamente entre páginas desde la sidebar', () => {
      cy.loginByApi(testData.dental.users.admin.phone, testData.password);
      cy.visit('/dashboard');

      // Navegar a Servicios
      cy.contains('a', 'Servicios').click();
      cy.url().should('include', '/services');
      cy.contains('h1', 'Servicios').should('be.visible');

      // Navegar a Inventario
      cy.contains('a', 'Inventario').click();
      cy.url().should('include', '/products');
      cy.contains('h1', 'Inventario').should('be.visible');

      // Navegar a Usuarios
      cy.contains('a', 'Usuarios').click();
      cy.url().should('include', '/users');
      cy.contains('h1', 'Usuarios').should('be.visible');

      // Volver al Dashboard
      cy.contains('a', 'Dashboard').click();
      cy.url().should('include', '/dashboard');
      cy.contains('h1', 'Dashboard').should('be.visible');
    });
  });
});
