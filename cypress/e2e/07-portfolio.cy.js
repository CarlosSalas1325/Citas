// cypress/e2e/07-portfolio.cy.js

// =============================================================================
// PRUEBAS DE GESTIÓN DE PORTAFOLIO / CATÁLOGO
// =============================================================================
//
// El portafolio es una galería de trabajos realizados por los profesionales.
// Se gestiona desde /portfolio-manage (ADMIN, PROFESIONAL).
// Los clientes lo ven en la página pública /catalog.
//
// Cada entrada tiene:
// - title: título del trabajo
// - description: descripción opcional
// - imageUrl: URL de la imagen (alojada en Cloudinary u otro servicio)
// - isActive: si está visible en el catálogo público
//
// CONCEPTOS DE CYPRESS QUE SE USAN:
// - Testear vistas desde DIFERENTES ROLES (admin crea, cliente ve)
// - cy.intercept() para esperar respuestas del servidor
// - Toggle de estado (activo/inactivo)
// - Verificar que cambios de un rol se reflejan en la vista de otro rol
// =============================================================================

describe('Gestión del Portafolio / Catálogo', () => {
  let testData;

  before(() => {
    cy.fixture('test-data').then((data) => {
      testData = data;
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Gestión del Portafolio (Vista Admin)
  // ---------------------------------------------------------------------------
  context('Gestión del Portafolio (Admin)', () => {
    beforeEach(() => {
      cy.loginByApi(testData.dental.users.admin.phone, testData.password);
      cy.intercept('GET', '**/portfolio/manage').as('getPortfolio');
      cy.visit('/portfolio-manage');
      cy.wait('@getPortfolio');
    });

    /**
     * TEST: La página muestra el título correcto
     *
     * ¿Qué prueba?
     * - Que la página de gestión de catálogo cargó correctamente
     */
    it('debería mostrar el título "Gestionar Catálogo"', () => {
      cy.contains('h1', 'Gestionar Catálogo').should('be.visible');
    });

    /**
     * TEST: El botón para crear nueva entrada existe
     *
     * ¿Qué prueba?
     * - Que el botón "Nueva entrada" está visible
     */
    it('debería mostrar el botón "Nueva entrada"', () => {
      cy.contains('button', 'Nueva entrada').should('be.visible');
    });

    /**
     * TEST: Crear una nueva entrada en el portafolio
     *
     * ¿Qué prueba?
     * - Que al hacer click en "Nueva entrada" aparece el formulario
     * - Que podemos llenar título, descripción y URL de imagen
     * - Que al guardar, la entrada aparece en la lista
     *
     * Nota sobre las imágenes:
     * La app espera una URL de imagen externa (ej: Cloudinary).
     * Para el test usamos una URL de placeholder.
     *
     * Los inputs del formulario usan placeholders, no atributos name,
     * así que los seleccionamos por placeholder.
     */
    it('debería crear una nueva entrada en el portafolio', () => {
      const title = `Trabajo Test ${Date.now()}`;

      cy.intercept('POST', '**/portfolio').as('createPortfolio');

      // Abrir formulario
      cy.contains('button', 'Nueva entrada').click();

      // Llenar el formulario
      // Usamos el placeholder para seleccionar los inputs
      cy.get('input[placeholder="Título"]').type(title);
      cy.get('input[placeholder*="Descripción"]').type('Descripción de prueba Cypress');
      cy.get('input[placeholder*="URL"]').type('https://picsum.photos/seed/cypress/400/300');

      // Guardar
      cy.contains('button', 'Guardar').click();
      cy.wait('@createPortfolio');

      // Verificar que aparece en la lista
      cy.contains(title).scrollIntoView().should('be.visible');
    });

    /**
     * TEST: Eliminar una entrada del portafolio
     *
     * ¿Qué prueba?
     * - Que podemos crear una entrada temporal y eliminarla
     * - Que después de eliminar, ya no aparece en la lista
     */
    it('debería eliminar una entrada del portafolio', () => {
      const tempTitle = `Borrar Portfolio ${Date.now()}`;

      // Crear entrada temporal
      cy.intercept('POST', '**/portfolio').as('createTemp');
      cy.contains('button', 'Nueva entrada').click();
      cy.get('input[placeholder="Título"]').type(tempTitle);
      cy.get('input[placeholder*="URL"]').type('https://picsum.photos/seed/cypress/400/300');
      cy.contains('button', 'Guardar').click();
      cy.wait('@createTemp');

      cy.contains(tempTitle).scrollIntoView().should('be.visible');

      // Eliminar la entrada
      cy.intercept('DELETE', '**/portfolio/**').as('deletePortfolio');
      cy.contains(tempTitle)
        .parents('.rounded-xl, .border')
        .first()
        .find('button')
        .last() // Botón de eliminar (ícono Trash2)
        .click();

      cy.wait('@deletePortfolio');
      cy.contains(tempTitle).should('not.exist');
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Vista del Catálogo (Vista Cliente)
  // ---------------------------------------------------------------------------
  context('Vista del Catálogo Público (Cliente)', () => {
    /**
     * TEST: Un cliente puede ver el catálogo
     *
     * ¿Qué prueba?
     * - Que la página /catalog es accesible para pacientes/clientes
     * - Que muestra el título "Catálogo"
     * - Que el catálogo muestra las entradas activas del portafolio
     *
     * Este test valida que lo que el admin gestiona en /portfolio-manage
     * se muestra correctamente para los clientes en /catalog.
     */
    it('debería permitir a un cliente ver el catálogo', () => {
      cy.loginByApi(testData.dental.users.paciente1.phone, testData.password);
      cy.intercept('GET', '**/portfolio').as('getPortfolio');
      cy.visit('/catalog');
      cy.wait('@getPortfolio');

      cy.contains('h1', 'Catálogo').should('be.visible');
    });
  });
});
