// cypress/e2e/03-services.cy.js

// =============================================================================
// PRUEBAS DE GESTIÓN DE SERVICIOS
// =============================================================================
//
// Los servicios son lo que el negocio ofrece a sus clientes.
// Ejemplos: "Limpieza dental" ($80, 45 min), "Manicure gel" ($45, 45 min).
//
// Solo los ADMIN pueden crear, editar y eliminar servicios.
// Esta página se accede desde /services en la sidebar.
//
// CONCEPTOS DE CYPRESS QUE SE USAN:
// - cy.intercept()         → Interceptar peticiones HTTP de la app
// - cy.wait('@alias')      → Esperar a que una petición interceptada se complete
// - .first() / .last()     → Seleccionar el primer o último elemento de una lista
// - .within()              → Ejecutar comandos dentro de un elemento específico
// - .clear()               → Limpiar el contenido de un input
// - .should('contain', ..) → Verificar que un elemento contiene cierto texto
// =============================================================================

describe('Gestión de Servicios (Admin)', () => {
  let testData;

  before(() => {
    cy.fixture('test-data').then((data) => {
      testData = data;
    });
  });

  /**
   * beforeEach: Antes de cada test:
   * 1. Login como admin via API (rápido)
   * 2. Interceptar la petición GET /services para saber cuándo la lista cargó
   * 3. Visitar la página de servicios
   * 4. Esperar a que la lista de servicios se cargue
   *
   * cy.intercept() es MUY IMPORTANTE en Cypress:
   * - Intercepta peticiones HTTP que hace la aplicación al backend
   * - .as('alias') le da un nombre para poder esperarla con cy.wait()
   * - cy.wait('@getServices') espera a que la petición termine antes de continuar
   * - Sin esto, los tests podrían fallar porque intentan interactuar con elementos
   *   que aún no se han cargado (la lista de servicios viene del servidor)
   */
  beforeEach(() => {
    cy.loginByApi(testData.dental.users.admin.phone, testData.password);

    // Interceptar la petición que carga la lista de servicios
    // Cuando la app hace GET /api/services, Cypress la "atrapa" y le pone el nombre 'getServices'
    cy.intercept('GET', '**/services').as('getServices');

    cy.visit('/services');

    // Esperar a que la lista de servicios se cargue desde el backend
    cy.wait('@getServices');
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Visualización de la lista de servicios
  // ---------------------------------------------------------------------------
  context('Visualización de Servicios', () => {
    /**
     * TEST: La página muestra el título correcto
     *
     * ¿Qué prueba?
     * - Que la página de servicios cargó correctamente
     * - Que el h1 dice "Servicios"
     */
    it('debería mostrar el título "Servicios"', () => {
      cy.contains('h1', 'Servicios').should('be.visible');
    });

    /**
     * TEST: El botón para crear un nuevo servicio existe
     *
     * ¿Qué prueba?
     * - Que el botón "Nuevo Servicio" está visible
     * - Este botón abre el modal/formulario para crear un servicio
     */
    it('debería mostrar el botón "Nuevo Servicio"', () => {
      cy.contains('button', 'Nuevo Servicio').should('be.visible');
    });

    /**
     * TEST: Los servicios del seed se muestran en la lista
     *
     * ¿Qué prueba?
     * - Que los servicios creados por el seed aparecen en la lista
     * - Verificamos el primer servicio del seed: "Limpieza dental"
     * - Esto confirma que la lista se cargó correctamente desde el backend
     */
    it('debería mostrar los servicios existentes del negocio', () => {
      // Verificar que al menos el primer servicio del seed aparece
      cy.contains(testData.dental.services[0].name).should('be.visible');
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: CRUD de Servicios (Crear, Leer, Actualizar, Eliminar)
  // ---------------------------------------------------------------------------
  context('Crear, Editar y Eliminar Servicios', () => {
    /**
     * TEST: Crear un nuevo servicio
     *
     * ¿Qué prueba?
     * - Que al hacer click en "Nuevo Servicio", se abre un formulario/modal
     * - Que podemos llenar nombre, precio y duración
     * - Que al guardar, el servicio aparece en la lista
     *
     * Pasos:
     * 1. Click en "Nuevo Servicio" para abrir el formulario
     * 2. Llenar los campos: name, price, duration
     * 3. Click en "Guardar"
     * 4. Verificar que el nuevo servicio aparece en la lista
     *
     * cy.intercept('POST', ...) intercepta la petición de creación para
     * esperar a que el servidor responda antes de verificar la lista.
     */
    it('debería crear un nuevo servicio correctamente', () => {
      const serviceName = `Servicio Test ${Date.now()}`;

      // Interceptar la petición POST que crea el servicio
      cy.intercept('POST', '**/services').as('createService');

      // Abrir el formulario de nuevo servicio
      cy.contains('button', 'Nuevo Servicio').click();

      // Llenar el formulario
      // cy.getByName() es nuestro comando personalizado — equivale a cy.get('[name="..."]')
      cy.getByName('name').type(serviceName);
      cy.getByName('description').type('Testing description for cypress');
      cy.getByName('price').type('200');
      cy.getByName('duration').type('45');

      // Guardar el servicio
      cy.contains('button', 'Guardar').click();

      // Esperar a que la petición de creación se complete
      cy.wait('@createService');

      // Verificar que el nuevo servicio aparece en la lista
      cy.contains(serviceName).should('be.visible');
    });

    /**
     * TEST: Editar un servicio existente
     *
     * ¿Qué prueba?
     * - Que al hacer click en el ícono de editar (lápiz), se abre el formulario con datos
     * - Que podemos modificar el nombre
     * - Que al guardar, el cambio se refleja en la lista
     *
     * Nota sobre selectores:
     * - Usamos cy.contains() para encontrar la fila del servicio
     * - Luego .parent() o selectores relativos para encontrar el botón de editar
     * - Los íconos de edición son SVGs de Lucide React (Pencil icon)
     */
    it('debería editar un servicio existente', () => {
      const originalName = testData.dental.services[0].name; // "Limpieza dental"
      const updatedName = `${originalName} Editado`;

      cy.intercept('PATCH', '**/services/**').as('updateService');

      // Encontrar el servicio en la lista y hacer click en el botón de editar
      // Buscamos la fila que contiene el nombre del servicio y luego el botón de editar dentro
      cy.contains(originalName)
        .parents('tr, .rounded-xl') // Funciona tanto en tabla (tr) como en card (.rounded-xl)
        .first()
        .find('button')
        .first() // El primer botón en la fila es el de editar
        .click();

      // Limpiar el campo name y escribir el nuevo nombre
      // .clear() borra todo el contenido actual del input
      cy.getByName('name').clear().type(updatedName);

      // Guardar los cambios
      cy.contains('button', 'Guardar').click();

      // Esperar la respuesta del servidor
      cy.wait('@updateService');

      // Verificar que el nombre actualizado aparece en la lista
      cy.contains(updatedName).should('be.visible');

      // CLEANUP: Restaurar el nombre original para no afectar otros tests
      cy.intercept('PATCH', '**/services/**').as('restoreService');
      cy.contains(updatedName)
        .parents('tr, .rounded-xl')
        .first()
        .find('button')
        .first()
        .click();
      cy.getByName('name').clear().type(originalName);
      cy.contains('button', 'Guardar').click();
      cy.wait('@restoreService');
    });

    /**
     * TEST: Eliminar un servicio
     *
     * ¿Qué prueba?
     * - Que podemos crear un servicio temporal y luego eliminarlo
     * - Que después de eliminarlo, ya no aparece en la lista
     *
     * Estrategia:
     * - Primero creamos un servicio temporal (para no eliminar datos del seed)
     * - Luego lo eliminamos
     * - Verificamos que desapareció de la lista
     *
     * .should('not.exist') verifica que un elemento NO existe en el DOM.
     * Es lo opuesto a .should('exist') o .should('be.visible').
     */
    it('debería eliminar un servicio', () => {
      const tempServiceName = `Temporal Para Borrar ${Date.now()}`;

      // Primero crear un servicio temporal
      cy.intercept('POST', '**/services').as('createTemp');
      cy.contains('button', 'Nuevo Servicio').click();
      cy.getByName('name').type(tempServiceName);
      cy.getByName('description').type('Testing description for cypress para eliminarlo');
      cy.getByName('price').type('10');
      cy.getByName('duration').type('15');
      cy.contains('button', 'Guardar').click();
      cy.wait('@createTemp');

      // Verificar que se creó
      cy.contains(tempServiceName).should('be.visible');

      // Ahora eliminarlo — click en el botón de eliminar (trash icon)
      cy.intercept('DELETE', '**/services/**').as('deleteService');
      cy.contains(tempServiceName)
        .parents('tr, .rounded-xl')
        .first()
        .find('button')
        .last() // El último botón en la fila es el de eliminar
        .click();

      cy.wait('@deleteService');

      // Verificar que ya no aparece en la lista
      cy.contains(tempServiceName).should('not.exist');
    });
  });
});
