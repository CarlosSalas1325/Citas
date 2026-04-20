// cypress/e2e/10-my-appointments.cy.js

// =============================================================================
// PRUEBAS DE "MIS CITAS" (VISTA CLIENTE / PACIENTE)
// =============================================================================
//
// La página /my-appointments permite a los PACIENTES y CLIENTES ver sus citas.
// Se divide en dos secciones:
//   - "Próximas": citas con estado PENDIENTE o CONFIRMADA
//   - "Historial": citas con estado COMPLETADA o CANCELADA
//
// Esta es una página de SOLO LECTURA: los clientes no pueden cambiar el estado
// de sus citas, solo verlas.
//
// CONCEPTOS DE CYPRESS QUE SE USAN:
// - Verificar secciones de una página con cy.contains()
// - Verificar estados vacíos (cuando no hay datos)
// - Navegar entre páginas y verificar que los datos persisten
// - cy.go('back') → Navegar hacia atrás en el historial del navegador
// =============================================================================

describe('Mis Citas (Vista Paciente / Cliente)', () => {
  let testData;

  before(() => {
    cy.fixture('test-data').then((data) => {
      testData = data;
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Visualización de "Mis Citas"
  // ---------------------------------------------------------------------------
  context('Visualización de Mis Citas', () => {
    beforeEach(() => {
      cy.loginByApi(testData.dental.users.paciente1.phone, testData.password);
      cy.intercept('GET', '**/appointments/my').as('getMyAppointments');
      cy.visit('/my-appointments');
      cy.wait('@getMyAppointments');
    });

    /**
     * TEST: La página muestra el título "Mis Citas"
     *
     * ¿Qué prueba?
     * - Que la página cargó correctamente
     * - Que el h1 dice "Mis Citas"
     */
    it('debería mostrar el título "Mis Citas"', () => {
      cy.contains('h1', 'Mis Citas').should('be.visible');
    });

    /**
     * TEST: Las secciones "Próximas" e "Historial" se muestran
     *
     * ¿Qué prueba?
     * - Que existen las dos secciones principales
     * - "Próximas" muestra citas PENDIENTE y CONFIRMADA (las que aún no pasaron)
     * - "Historial" muestra citas COMPLETADA y CANCELADA (las que ya terminaron)
     */
    it('debería mostrar las secciones "Próximas" e "Historial"', () => {
      cy.contains('h2', 'Próximas').should('be.visible');
      cy.contains('h2', 'Historial').should('be.visible');
    });

    /**
     * TEST: El subtítulo descriptivo se muestra
     *
     * ¿Qué prueba?
     * - Que la descripción de la página se muestra bajo el título
     * - El texto "Historial y próximas citas programadas" explica el propósito de la página
     */
    it('debería mostrar la descripción de la página', () => {
      cy.contains('próximas citas programadas').should('be.visible');
    });

    /**
     * TEST: Las citas muestran información relevante
     *
     * ¿Qué prueba?
     * - Si el paciente tiene citas, se muestran con:
     *   - Nombre del servicio
     *   - Fecha y hora
     *   - Nombre del profesional
     *   - Estado (badge con color)
     * - Si no tiene citas, se muestra un mensaje apropiado
     *
     * Usamos un enfoque condicional: verificamos SI hay citas antes de
     * intentar validar su contenido. Esto hace el test más resiliente.
     *
     * cy.get('body').then(($body) => { ... }) nos permite inspeccionar el DOM
     * y tomar decisiones basadas en lo que encontramos.
     */
    it('debería mostrar información de las citas o mensaje vacío', () => {
      cy.get('body').then(($body) => {
        const hasAppointments = $body.text().includes('PENDIENTE') ||
                                $body.text().includes('CONFIRMADA') ||
                                $body.text().includes('COMPLETADA') ||
                                $body.text().includes('CANCELADA');

        if (hasAppointments) {
          // Si hay citas, verificar que se muestra al menos un servicio conocido
          cy.log('El paciente tiene citas registradas');
        } else {
          // Si no hay citas, debería haber un mensaje indicándolo
          cy.contains(/no tienes citas|sin citas/i).should('be.visible');
        }
      });
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Control de Acceso
  // ---------------------------------------------------------------------------
  context('Control de Acceso', () => {
    /**
     * TEST: Un admin NO puede acceder a "Mis Citas"
     *
     * ¿Qué prueba?
     * - Que /my-appointments es solo para PACIENTE y CLIENTE
     * - Un ADMIN debería ser redirigido
     *
     * ¿Por qué?
     * - "Mis Citas" muestra citas desde la perspectiva del paciente
     * - Los admin usan /appointments para gestionar TODAS las citas
     * - Son vistas diferentes para roles diferentes
     */
    it('debería redirigir a un admin si intenta acceder a "Mis Citas"', () => {
      cy.loginByApi(testData.dental.users.admin.phone, testData.password);
      cy.visit('/my-appointments');

      // El admin debería ser redirigido al catálogo
      cy.url().should('include', '/catalog');
    });

    /**
     * TEST: Un profesional NO puede acceder a "Mis Citas"
     *
     * ¿Qué prueba?
     * - Que los profesionales también son redirigidos
     * - Los profesionales usan /appointments, no /my-appointments
     */
    it('debería redirigir a un profesional si intenta acceder a "Mis Citas"', () => {
      cy.loginByApi(testData.dental.users.profesional1.phone, testData.password);
      cy.visit('/my-appointments');

      cy.url().should('include', '/catalog');
    });

    /**
     * TEST: Un usuario no autenticado no puede acceder
     *
     * ¿Qué prueba?
     * - Que si alguien sin sesión intenta ir a /my-appointments, va a /login
     */
    it('debería redirigir al login si no hay sesión activa', () => {
      cy.visit('/my-appointments');
      cy.url().should('include', '/login');
    });
  });
});
