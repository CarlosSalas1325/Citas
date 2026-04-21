// cypress/e2e/06-users.cy.js

// =============================================================================
// PRUEBAS DE VISUALIZACIÓN DE USUARIOS
// =============================================================================
//
// La página de usuarios (/users) es de SOLO LECTURA para los ADMIN.
// Muestra una tabla con todos los usuarios registrados en el negocio.
//
// No se pueden crear ni editar usuarios desde esta página.
// Los usuarios se crean al registrarse desde el enlace del negocio.
//
// CONCEPTOS DE CYPRESS QUE SE USAN:
// - cy.get('table')          → Seleccionar una tabla HTML
// - .within(() => {})        → Ejecutar comandos DENTRO de un elemento
// - cy.get('th')             → Seleccionar headers de tabla
// - .should('have.length.at.least', N) → Verificar cantidad mínima de elementos
// =============================================================================

describe('Visualización de Usuarios (Admin)', () => {
  let testData;

  before(() => {
    cy.fixture('test-data').then((data) => {
      testData = data;
    });
  });

  beforeEach(() => {
    cy.loginByApi(testData.dental.users.admin.phone, testData.password);
    cy.intercept('GET', '**/users').as('getUsers');
    cy.visit('/users');
    cy.wait('@getUsers');
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Tabla de Usuarios
  // ---------------------------------------------------------------------------
  context('Tabla de Usuarios', () => {
    /**
     * TEST: El título "Usuarios" se muestra
     *
     * ¿Qué prueba?
     * - Que la página cargó correctamente
     */
    it('debería mostrar el título "Usuarios"', () => {
      cy.contains('h1', 'Usuarios').should('be.visible');
    });

    /**
     * TEST: Los usuarios del seed se muestran
     *
     * ¿Qué prueba?
     * - Que la lista contiene los usuarios del negocio
     * - Verificamos que aparecen nombres del seed
     *
     * El seed crea 6 usuarios para la clínica dental:
     * Admin Dental, Dra. María López, Dr. Juan Pérez,
     * Ana Recepción, Carlos Paciente, Laura Paciente
     */
    it('debería mostrar los usuarios del negocio', () => {
      const admin = testData.dental.users.admin;
      const profesional = testData.dental.users.profesional1;

      cy.contains(admin.name).scrollIntoView().should('be.visible');
      cy.contains(profesional.name).scrollIntoView().should('be.visible');
    });

    /**
     * TEST: Se muestra el teléfono de los usuarios
     *
     * ¿Qué prueba?
     * - Que la información de teléfono se muestra en la tabla
     * - Verificamos el teléfono del admin que conocemos del seed
     */
    it('debería mostrar el teléfono de los usuarios', () => {
      cy.contains(testData.dental.users.admin.phone).scrollIntoView().should('be.visible');
    });

    /**
     * TEST: Se muestran los roles de los usuarios
     *
     * ¿Qué prueba?
     * - Que los badges de rol se muestran para cada usuario
     * - Verificamos que existen badges con texto "ADMIN", "PROFESIONAL", etc.
     *
     * Los roles se muestran como badges con colores:
     * - ADMIN: morado (bg-purple-100)
     * - Otros: gris (bg-gray-100)
     */
    it('debería mostrar los roles de cada usuario', () => {
      cy.contains('ADMIN').should('be.visible');
      cy.contains('PROFESIONAL').scrollIntoView().should('be.visible');
    });

    /**
     * TEST: Se muestra el estado de verificación
     *
     * ¿Qué prueba?
     * - Que la columna de "Verificado" muestra "Sí" o "No" para cada usuario
     * - Los usuarios del seed deberían estar marcados de alguna manera
     *
     * Los badges de verificación son:
     * - Verificado: verde (bg-green-100)
     * - No verificado: amarillo (bg-yellow-100)
     */
    it('debería mostrar el estado de verificación de cada usuario', () => {
      // Verificar que al menos uno de los textos existe (Sí o No)
      cy.get('.bg-green-100, .bg-yellow-100').should('have.length.at.least', 1);
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Control de Acceso
  // ---------------------------------------------------------------------------
  context('Control de Acceso', () => {
    /**
     * TEST: Un paciente no puede acceder a la lista de usuarios
     *
     * ¿Qué prueba?
     * - Que si un paciente intenta ir a /users, es redirigido
     * - Solo ADMIN puede ver la lista de usuarios
     */
    it('debería redirigir si un paciente intenta acceder', () => {
      cy.loginByApi(testData.dental.users.paciente1.phone, testData.password);
      cy.visit('/users');

      // El paciente debería ser redirigido al catálogo
      cy.url().should('include', '/catalog');
    });
  });
});
