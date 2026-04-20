// cypress/e2e/02-dashboard.cy.js

// =============================================================================
// PRUEBAS DEL DASHBOARD
// =============================================================================
//
// El Dashboard es la página principal para los administradores.
// Muestra un resumen del día: citas, ingresos, productos con stock bajo,
// y el enlace/QR para compartir con los clientes.
//
// Solo los usuarios con rol ADMIN pueden acceder al dashboard.
// Los demás roles son redirigidos a otras páginas.
//
// CONCEPTOS DE CYPRESS QUE SE USAN:
// - cy.loginByApi()         → Login rápido via API (comando personalizado)
// - cy.contains()           → Buscar texto en la página
// - .should('be.visible')   → Verificar que un elemento es visible
// - .should('exist')        → Verificar que un elemento existe en el DOM
// - cy.url()                → Obtener la URL actual
// - .should('include', ...) → Verificar que la URL contiene un string
// =============================================================================

describe('Dashboard del Administrador', () => {
  let testData;

  before(() => {
    cy.fixture('test-data').then((data) => {
      testData = data;
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Contenido del Dashboard
  // ---------------------------------------------------------------------------
  // Estos tests verifican que todas las secciones del dashboard se renderizan
  // correctamente cuando un admin accede.
  // ---------------------------------------------------------------------------
  context('Visualización del Dashboard (Admin)', () => {
    /**
     * beforeEach: Antes de cada test, hacemos login como admin y visitamos el dashboard.
     *
     * ¿Por qué usamos cy.loginByApi() en vez de cy.loginByUI()?
     * - Porque aquí NO estamos probando el login, sino el dashboard.
     * - cy.loginByApi() es más rápido porque no interactúa con la UI.
     * - Es una buena práctica: usar loginByApi() para setup y loginByUI() solo
     *   cuando estamos probando específicamente el formulario de login.
     */
    beforeEach(() => {
      cy.loginByApi(testData.dental.users.admin.phone, testData.password);
      cy.visit('/dashboard');
    });

    /**
     * TEST: El título "Dashboard" se muestra correctamente
     *
     * ¿Qué prueba?
     * - Que la página cargó correctamente
     * - Que el h1 con "Dashboard" es visible
     *
     * Este es el test más básico: si el título no se muestra,
     * algo fundamental está roto.
     */
    it('debería mostrar el título "Dashboard"', () => {
      cy.contains('h1', 'Dashboard').should('be.visible');
    });

    /**
     * TEST: Las tarjetas de métricas se muestran
     *
     * ¿Qué prueba?
     * - Que existen las 3 tarjetas de métricas: "Citas Hoy", "Ingresos Hoy", "Stock Bajo"
     * - No verificamos los valores exactos porque dependen de los datos en la BD
     * - Solo verificamos que las tarjetas EXISTEN y son visibles
     *
     * cy.contains('Citas Hoy') busca CUALQUIER elemento que contenga ese texto.
     * No necesitamos saber si es un <span>, <p> o <div>.
     */
    it('debería mostrar las tarjetas de métricas del día', () => {
      cy.contains('Citas Hoy').should('be.visible');
      cy.contains('Ingresos Hoy').should('be.visible');
      cy.contains('Stock Bajo').should('be.visible');
    });

    /**
     * TEST: La sección "Citas de Hoy" se muestra
     *
     * ¿Qué prueba?
     * - Que existe la sección con el encabezado "Citas de Hoy"
     * - Esta sección muestra la lista de citas programadas para el día actual
     */
    it('debería mostrar la sección "Citas de Hoy"', () => {
      cy.contains('h2', 'Citas de Hoy').should('be.visible');
    });

    /**
     * TEST: El enlace del negocio y el botón de copiar se muestran
     *
     * ¿Qué prueba?
     * - Que existe la sección "Enlace de tu Negocio"
     * - Que el botón "Copiar enlace" está presente
     * - Esta sección permite al admin compartir el enlace para que sus clientes
     *   se registren en su negocio
     *
     * cy.contains('button', 'Copiar enlace') busca específicamente un <button>
     * que contenga el texto 'Copiar enlace'. Esto es más preciso que solo
     * cy.contains('Copiar enlace') que podría encontrar cualquier elemento.
     */
    it('debería mostrar la sección "Enlace de tu Negocio" con botón de copiar', () => {
      cy.contains('h2', 'Enlace de tu Negocio').should('be.visible');
      cy.contains('button', 'Copiar enlace').should('be.visible');
    });

    /**
     * TEST: La sección de productos con stock bajo se muestra
     *
     * ¿Qué prueba?
     * - Que existe la sección "Productos con Stock Bajo"
     * - Esta sección alerta al admin sobre productos que necesitan reabastecimiento
     */
    it('debería mostrar la sección de productos con stock bajo', () => {
      cy.contains('h2', 'Productos con Stock Bajo').should('be.visible');
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Control de Acceso por Rol
  // ---------------------------------------------------------------------------
  // Estos tests verifican que solo los ADMIN pueden ver el dashboard.
  // Los demás roles son redirigidos automáticamente.
  // ---------------------------------------------------------------------------
  context('Control de Acceso por Rol', () => {
    /**
     * TEST: Un PACIENTE no puede acceder al dashboard
     *
     * ¿Qué prueba?
     * - Que si un paciente intenta ir a /dashboard, es redirigido a /catalog
     * - Esto lo hace el componente ProtectedRoute de la app
     *
     * ¿Por qué es importante?
     * - Seguridad: los pacientes no deberían ver información administrativa
     * - La app usa "guards" de ruta que verifican el rol del usuario
     */
    it('debería redirigir a un paciente al catálogo si intenta acceder al dashboard', () => {
      cy.loginByApi(testData.dental.users.paciente1.phone, testData.password);
      cy.visit('/dashboard');

      // El paciente debería ser redirigido al catálogo
      cy.url().should('include', '/catalog');

      // Y NO debería ver el dashboard
      cy.contains('h1', 'Dashboard').should('not.exist');
    });

    /**
     * TEST: Un RECEPCIONISTA no puede acceder al dashboard
     *
     * ¿Qué prueba?
     * - Similar al test anterior pero con rol RECEPCIONISTA
     * - Solo ADMIN tiene acceso al dashboard
     */
    it('debería redirigir a un recepcionista si intenta acceder al dashboard', () => {
      cy.loginByApi(testData.dental.users.recepcionista.phone, testData.password);
      cy.visit('/dashboard');

      cy.url().should('include', '/catalog');
    });

    /**
     * TEST: Un usuario no autenticado no puede acceder al dashboard
     *
     * ¿Qué prueba?
     * - Que si alguien sin sesión intenta ir a /dashboard, va a /login
     * - Es la protección más básica: rutas protegidas requieren autenticación
     */
    it('debería redirigir al login si no hay sesión activa', () => {
      // No hacemos login — simplemente visitamos el dashboard directamente
      cy.visit('/dashboard');

      // Debería redigirnos al login
      cy.url().should('include', '/login');
    });
  });
});
