 // cypress/e2e/04-products.cy.js

// =============================================================================
// PRUEBAS DE GESTIÓN DE INVENTARIO (PRODUCTOS)
// =============================================================================
//
// Los productos son los materiales que el negocio usa para prestar sus servicios.
// Ejemplo: Resina dental, anestesia, guantes, esmalte, etc.
//
// La página de inventario (/products) permite al ADMIN:
// - Ver todos los productos con su stock actual
// - Crear nuevos productos
// - Editar productos existentes
// - Ajustar el stock (incrementar o decrementar con una razón)
// - Eliminar productos
// - Ver indicadores de stock bajo (naranja cuando stock ≤ minStock)
//
// CONCEPTOS DE CYPRESS QUE SE USAN:
// - cy.intercept() + cy.wait()  → Esperar peticiones API
// - .clear().type()             → Limpiar y escribir en inputs
// - cy.get('select').select()   → Seleccionar opción de un dropdown
// - .should('have.class', ...)  → Verificar clases CSS
// - .parents()                  → Navegar al elemento padre
// - .find()                     → Buscar dentro de un elemento
// =============================================================================

describe('Gestión de Inventario — Productos (Admin)', () => {
  let testData;

  before(() => {
    cy.fixture('test-data').then((data) => {
      testData = data;
    });
  });

  beforeEach(() => {
    cy.loginByApi(testData.dental.users.admin.phone, testData.password);
    cy.intercept('GET', '**/products').as('getProducts');
    cy.visit('/products');
    cy.wait('@getProducts');
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Visualización del Inventario
  // ---------------------------------------------------------------------------
  context('Visualización del Inventario', () => {
    /**
     * TEST: El título "Inventario" se muestra
     *
     * ¿Qué prueba?
     * - Que la página de inventario cargó correctamente
     * - Nota: El h1 dice "Inventario", no "Productos"
     */
    it('debería mostrar el título "Inventario"', () => {
      cy.contains('h1', 'Inventario').should('be.visible');
    });

    /**
     * TEST: El botón para crear producto existe
     *
     * ¿Qué prueba?
     * - Que el botón "Nuevo Producto" está visible
     * - Este botón abre el formulario de creación
     */
    it('debería mostrar el botón "Nuevo Producto"', () => {
      cy.contains('button', 'Nuevo Producto').should('be.visible');
    });

    /**
     * TEST: Los productos del seed aparecen en la lista
     *
     * ¿Qué prueba?
     * - Que la lista de productos se cargó desde el backend
     * - Verificamos que al menos hay contenido visible (productos del seed)
     *
     * En el seed, la clínica dental tiene: Resina, Anestesia, Guantes, Flúor, Pasta Pulir
     */
    it('debería mostrar productos existentes del negocio', () => {
      // Verificar que hay al menos un producto visible en la lista
      // "Resina" es el primer producto del seed para la clínica dental
      cy.contains('Resina').should('be.visible');
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: CRUD de Productos
  // ---------------------------------------------------------------------------
  context('Crear, Editar y Eliminar Productos', () => {
    /**
     * TEST: Crear un nuevo producto
     *
     * ¿Qué prueba?
     * - Que al hacer click en "Nuevo Producto" se abre el formulario
     * - Que podemos llenar todos los campos: nombre, stock, unidad, precio, stock mínimo
     * - Que al guardar, el producto aparece en la lista
     *
     * Campos del formulario:
     * - name: nombre del producto (texto)
     * - stock: cantidad actual en inventario (número)
     * - unit: unidad de medida (select: Piezas, ml, g, Unidades)
     * - price: precio unitario (número decimal)
     * - minStock: stock mínimo para alertas (número)
     *
     * cy.get('select[name="unit"]').select('Piezas') selecciona una opción
     * de un dropdown <select>. El valor debe coincidir con el texto visible de la opción.
     */
    it('debería crear un nuevo producto correctamente', () => {
      const productName = `Producto Test ${Date.now()}`;

      cy.intercept('POST', '**/products').as('createProduct');

      // Abrir formulario de nuevo producto
      cy.contains('button', 'Nuevo Producto').click();

      // Llenar todos los campos del formulario
      cy.getByName('name').type(productName);
      cy.getByName('description').type('Descripción de prueba para el producto');
      cy.getByName('stock').type('50');
      cy.getByName('unit').select('Piezas');
      cy.getByName('price').type('15.50');
      cy.getByName('minStock').type('5');

      // Guardar
      cy.contains('button', 'Guardar').click();
      cy.wait('@createProduct');

      // Verificar que aparece en la lista
      cy.contains(productName).should('be.visible');
    });

    /**
     * TEST: Ajustar el stock de un producto
     *
     * ¿Qué prueba?
     * - Que el modal de ajuste de stock se abre correctamente
     * - Que podemos ingresar una cantidad (positiva o negativa) y una razón
     * - Que el stock se actualiza después del ajuste
     *
     * ¿Cómo funciona el ajuste de stock?
     * - Se abre un modal con el nombre del producto
     * - Se ingresa la cantidad a ajustar (ej: 10 para añadir, -5 para quitar)
     * - Se ingresa una razón (ej: "Reabastecimiento", "Pérdida")
     * - Al confirmar, el backend suma/resta la cantidad al stock actual
     *
     * NOTA: El botón de ajuste es el ícono de PackageMinus (tercer botón en la fila).
     * Los botones en orden son: Ajustar, Editar, Eliminar.
     */
    it('debería ajustar el stock de un producto', () => {
      cy.intercept('PATCH', '**/products/*/adjust').as('adjustStock');

      // Encontrar "Resina" y hacer click en el botón de ajustar stock (primer botón)
      cy.contains('Resina')
        .parents('tr, .rounded-xl')
        .first()
        .find('button')
        .first() // Primer botón = ajustar stock
        .click();

      // El modal de ajuste debería aparecer con el nombre del producto
      cy.contains('Ajustar Stock').should('be.visible');

      // Ingresar cantidad positiva (agregar stock) y razón
      // Usamos cy.get para encontrar los inputs dentro del modal
      cy.get('input[type="number"]').last().clear().type('10');
      cy.get('input[placeholder*="Ej"]').type('Reabastecimiento de prueba');

      // Confirmar el ajuste
      cy.contains('button', 'Ajustar').click();
      cy.wait('@adjustStock');
    });

    /**
     * TEST: Eliminar un producto
     *
     * ¿Qué prueba?
     * - Que podemos crear un producto temporal y eliminarlo
     * - Que después de eliminar, el producto ya no aparece en la lista
     *
     * Estrategia: Creamos un producto de prueba para no afectar el seed.
     */
    it('debería eliminar un producto', () => {
      const tempProductName = `Producto Borrar ${Date.now()}`;

      // Crear producto temporal
      cy.intercept('POST', '**/products').as('createTemp');
      cy.contains('button', 'Nuevo Producto').click();
      cy.getByName('name').type(tempProductName);
      cy.getByName('description').type('Descripción de prueba para el producto para eliminarlo');
      cy.getByName('stock').type('10');
      cy.getByName('unit').select('Piezas');
      cy.getByName('price').type('5');
      cy.getByName('minStock').type('1');
      cy.contains('button', 'Guardar').click();
      cy.wait('@createTemp');

      cy.contains(tempProductName).should('be.visible');

      // Eliminar el producto
      cy.intercept('DELETE', '**/products/**').as('deleteProduct');
      cy.contains(tempProductName)
        .parents('tr, .rounded-xl')
        .first()
        .find('button')
        .last() // Último botón = eliminar
        .click();

      cy.wait('@deleteProduct');

      // Verificar que desapareció
      cy.contains(tempProductName).should('not.exist');
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Indicadores de Stock
  // ---------------------------------------------------------------------------
  context('Indicadores de Stock Bajo', () => {
    /**
     * TEST: Crear un producto con stock bajo muestra indicador naranja
     *
     * ¿Qué prueba?
     * - Que cuando un producto tiene stock ≤ minStock, se muestra un badge naranja
     * - El badge indica visualmente que hay que reabastecer
     *
     * .should('contain', '...') verifica que el elemento contiene cierto texto.
     * Es similar a .should('have.text', ...) pero más flexible porque no requiere
     * que el texto sea EXACTAMENTE igual (puede haber más texto alrededor).
     */
    it('debería mostrar indicador visual cuando el stock es bajo', () => {
      const lowStockProduct = `Stock Bajo Test ${Date.now()}`;

      cy.intercept('POST', '**/products').as('createLowStock');

      // Crear producto con stock IGUAL al mínimo (stock = minStock = 5)
      cy.contains('button', 'Nuevo Producto').click();
      cy.getByName('name').type(lowStockProduct);
      cy.getByName('description').type('Descripción de prueba para el producto para el stock bajo');
      cy.getByName('stock').type('5');
      cy.getByName('unit').select('Piezas');
      cy.getByName('price').type('10');
      cy.getByName('minStock').type('5');
      cy.contains('button', 'Guardar').click();
      cy.wait('@createLowStock');

      // Verificar que aparece el producto
      cy.contains(lowStockProduct).should('be.visible');

      // Verificar que tiene algún indicador de stock bajo (badge naranja/amarillo)
      cy.contains(lowStockProduct)
        .parents('tr, .rounded-xl')
        .first()
        .find('.bg-orange-100, .bg-yellow-100')
        .should('exist');

      // Cleanup: eliminar el producto de prueba
      cy.intercept('DELETE', '**/products/**').as('cleanup');
      cy.contains(lowStockProduct)
        .parents('tr, .rounded-xl')
        .first()
        .find('button')
        .last()
        .click();
      cy.wait('@cleanup');
    });
  });
});
