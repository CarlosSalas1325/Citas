// cypress/e2e/01-auth.cy.js

// =============================================================================
// PRUEBAS DE AUTENTICACIÓN
// =============================================================================
//
// Este archivo prueba todos los flujos de autenticación de la aplicación:
// - Login de un administrador (dueño del negocio)
// - Login de un cliente/paciente
// - Manejo de errores (credenciales incorrectas, campos vacíos)
// - Registro de un cliente nuevo a través del enlace del negocio
// - Logout (cerrar sesión)
// - Persistencia de sesión (que al recargar la página sigas logueado)
//
// CONCEPTOS DE CYPRESS QUE SE USAN:
// - cy.visit(url)        → Navegar a una página
// - cy.get(selector)     → Buscar un elemento en el DOM
// - cy.contains(texto)   → Buscar un elemento que contenga cierto texto
// - cy.type(texto)       → Escribir en un input
// - cy.click()           → Hacer click en un elemento
// - cy.url()             → Obtener la URL actual del navegador
// - cy.request()         → Hacer una petición HTTP directamente (sin UI)
// - .should()            → Verificar una condición (assertion)
// - cy.fixture()         → Cargar datos de un archivo JSON de fixtures
// - cy.loginByApi()      → Comando personalizado (definido en commands.ts)
// - cy.loginByUI()       → Comando personalizado (definido en commands.ts)
// =============================================================================

describe('Autenticación', () => {
  /**
   * cy.fixture() carga datos desde cypress/fixtures/test-data.json.
   * Usamos estos datos en todos los tests para no repetir strings.
   * La variable testData estará disponible en todos los tests del describe.
   */
  let testData;

  before(() => {
    cy.fixture('test-data').then((data) => {
      testData = data;
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Login del Administrador (Dueño del Negocio)
  // ---------------------------------------------------------------------------
  // Un "context" agrupa tests relacionados dentro de un describe.
  // Es como un sub-grupo para organizar mejor los tests.
  // ---------------------------------------------------------------------------
  context('Login del Administrador (Dueño del Negocio)', () => {
    /**
     * beforeEach se ejecuta ANTES de CADA test individual en este context.
     * Aquí visitamos la página de login para que cada test empiece limpio.
     *
     * ¿Por qué beforeEach y no before?
     * - before() se ejecuta UNA VEZ antes de todos los tests.
     * - beforeEach() se ejecuta antes de CADA test.
     * - Usamos beforeEach para que cada test sea independiente.
     */
    beforeEach(() => {
      cy.visit('/login');
    });

    /**
     * TEST: Login exitoso como ADMIN
     *
     * ¿Qué prueba?
     * - Que un administrador puede ingresar su teléfono y contraseña
     * - Que al hacer submit, se redirige al dashboard
     * - Que la URL cambia a /dashboard
     * - Que el contenido del dashboard se muestra correctamente
     *
     * ¿Cómo funciona paso a paso?
     * 1. cy.get('input[name="phone"]') → Busca el input con name="phone"
     * 2. .type(phone) → Escribe el número de teléfono
     * 3. cy.get('button[type="submit"]').click() → Hace click en el botón
     * 4. cy.url().should('include', '/dashboard') → Verifica que la URL cambió
     */
    it('debería permitir al admin iniciar sesión y redirigir al dashboard', () => {
      const admin = testData.dental.users.admin;

      // Llenar el formulario de login
      cy.get('input[name="phone"]').type(admin.phone);
      cy.get('input[name="password"]').type(testData.password);

      // Hacer click en el botón "Iniciar Sesión"
      cy.get('button[type="submit"]').click();

      // Verificar que nos redirigió al dashboard
      // .should('include', '/dashboard') verifica que la URL contiene '/dashboard'
      cy.url().should('include', '/dashboard');

      // Verificar que el título del dashboard es visible
      // cy.contains() busca cualquier elemento que contenga ese texto
      cy.contains('Dashboard').should('be.visible');
    });

    /**
     * TEST: Login exitoso como PACIENTE/CLIENTE
     *
     * ¿Qué prueba?
     * - Que un paciente puede hacer login
     * - Que la redirección es diferente: los pacientes van a /catalog, NO a /dashboard
     * - Esto valida que la lógica de roles funciona correctamente
     *
     * Nota: La app redirige según el rol:
     *   ADMIN → /dashboard
     *   PACIENTE/CLIENTE → /catalog
     *   Otros → /appointments
     */
    it('debería redirigir al paciente al catálogo después del login', () => {
      const paciente = testData.dental.users.paciente1;

      cy.get('input[name="phone"]').type(paciente.phone);
      cy.get('input[name="password"]').type(testData.password);
      cy.get('button[type="submit"]').click();

      // Los pacientes son redirigidos a /catalog, no a /dashboard
      cy.url().should('include', '/catalog');
      cy.contains('Catálogo').should('be.visible');
    });

    /**
     * TEST: Login con credenciales inválidas
     *
     * ¿Qué prueba?
     * - Que si escribes un teléfono o contraseña incorrectos, se muestra un error
     * - Que NO te redirige a ninguna página protegida
     * - Que la URL sigue siendo /login
     *
     * Este es un test NEGATIVO: verificamos que algo que NO debería funcionar,
     * efectivamente no funciona. Los tests negativos son tan importantes como los positivos.
     */
    it('debería mostrar error con credenciales inválidas', () => {
      cy.get('input[name="phone"]').type('0000000000');
      cy.get('input[name="password"]').type('contraseña_incorrecta');
      cy.get('button[type="submit"]').click();

      // Verificar que seguimos en /login (no nos redirigió)
      cy.url().should('include', '/login');

      // Verificar que aparece algún mensaje de error en la pantalla
      // Usamos una clase CSS que sabemos que contiene los errores
      cy.get('.bg-destructive\\/10').should('be.visible');
    });

    /**
     * TEST: Login con campos vacíos
     *
     * ¿Qué prueba?
     * - Que si haces click en "Iniciar Sesión" sin llenar nada, no pasa nada
     * - Que la validación del formulario previene el envío
     * - Que la URL sigue siendo /login
     *
     * ¿Por qué es importante?
     * - La validación del frontend protege contra envíos accidentales
     * - El backend también valida, pero es mejor prevenir desde el frontend
     */
    it('no debería permitir enviar el formulario con campos vacíos', () => {
      // Hacer click sin llenar nada
      cy.get('button[type="submit"]').click();

      // Verificar que seguimos en la misma página
      cy.url().should('include', '/login');

      // Verificar que NO fuimos redirigidos al dashboard
      cy.url().should('not.include', '/dashboard');
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Login de un Profesional
  // ---------------------------------------------------------------------------
  context('Login del Profesional', () => {
    /**
     * TEST: Login exitoso como PROFESIONAL
     *
     * ¿Qué prueba?
     * - Que un profesional (doctor, estilista, etc.) puede hacer login
     * - Que se redirige a /appointments (vista de citas)
     * - Diferente a ADMIN (dashboard) y PACIENTE (catalog)
     */
    it('debería redirigir al profesional a la vista de citas', () => {
      cy.visit('/login');
      const profesional = testData.dental.users.profesional1;

      cy.get('input[name="phone"]').type(profesional.phone);
      cy.get('input[name="password"]').type(testData.password);
      cy.get('button[type="submit"]').click();

      cy.url().should('include', '/appointments');
      // IMPORTANTE: cy.contains('Citas') sin más busca CUALQUIER elemento con "Citas"
      // y podría encontrar "SistemaCitas" en el logo. Al especificar 'h1' como primer
      // argumento, le decimos a Cypress que busque solo dentro de elementos <h1>.
      cy.contains('h1', 'Citas').should('be.visible');
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Registro de Cliente a través del enlace del negocio
  // ---------------------------------------------------------------------------
  // La app permite que un negocio comparta un enlace (ej: /n/clinica-dental-sonrisa)
  // para que sus clientes se registren directamente vinculados a ese negocio.
  // ---------------------------------------------------------------------------
  context('Registro de Cliente por Enlace de Negocio', () => {
    /**
     * VARIABLES COMPARTIDAS entre los dos tests de este contexto.
     *
     * ¿Por qué aquí y no dentro del it()?
     * - Si declaramos el teléfono dentro del primer it(), el segundo it() no lo puede ver.
     *   Cada it() tiene su propio scope (ámbito de variables).
     * - Al declararlo aquí (en el scope del context), AMBOS tests pueden leerlo.
     *
     * ¿Por qué Date.now() en lugar de Math.random()?
     * - Date.now() devuelve los milisegundos actuales (ej: 1745123456789).
     * - .toString().slice(-7) toma los últimos 7 dígitos → número único por ejecución.
     * - Así evitamos conflictos con teléfonos ya registrados en la base de datos.
     * - Este valor se calcula UNA VEZ cuando Cypress carga el archivo de tests.
     */
    const newClientPhone = `555${Date.now().toString().slice(-7)}`;
    const newClientPassword = 'test123456';

    /**
     * TEST: Registro exitoso de un nuevo cliente
     *
     * ¿Qué prueba?
     * - Que la página /n/{slug} carga correctamente con el nombre del negocio
     * - Que el tab "Registrarse" funciona
     * - Que al llenar el formulario y hacer submit, se crea la cuenta
     * - Que después del registro, se redirige al catálogo
     *
     * Pasos:
     * 1. Visitar /n/{slug} — la página de auth del negocio
     * 2. Click en el tab "Registrarse"
     * 3. Llenar nombre, teléfono, contraseña, confirmar contraseña
     * 4. Submit
     * 5. Verificar redirección a /catalog
     */
    it('debería permitir registrar un nuevo cliente desde el enlace del negocio', () => {
      const slug = testData.dental.businessSlug;

      // Visitar la página de auth del negocio
      cy.visit(`/n/${slug}`);

      // Verificar que se cargó el nombre del negocio
      cy.contains(testData.dental.businessName).should('be.visible');

      // Click en el tab "Registrarse" para cambiar al formulario de registro
      cy.contains('Registrarse').click();

      // Llenar el formulario con los datos del nuevo cliente
      // Usamos newClientPhone y newClientPassword definidos arriba en el context
      cy.get('input[name="name"]').type('Cliente Test Cypress');
      cy.get('input[name="phone"]').type(newClientPhone);
      cy.get('input[name="password"]').type(newClientPassword);
      cy.get('input[name="confirmPassword"]').type(newClientPassword);

      // Hacer click en "Crear Cuenta"
      cy.contains('button', 'Crear Cuenta').click();

      // Después del registro exitoso, la app redirige al catálogo
      cy.url().should('include', '/catalog');
    });

    /**
     * TEST: Login del cliente recién registrado desde el enlace del negocio
     *
     * ¿Qué prueba?
     * - Que el cliente que acabamos de registrar en el test anterior puede hacer login
     * - Usamos exactamente los MISMOS datos (newClientPhone, newClientPassword)
     *
     * NUEVO CONCEPTO: cy.intercept()
     * cy.intercept() "intercepta" (espía) peticiones HTTP que hace la app.
     * Esto nos permite:
     *   1. Saber CUÁNDO se hizo una petición (usando cy.wait('@alias'))
     *   2. Ver la RESPUESTA del servidor (statusCode, body)
     *   3. Si el test falla, podemos ver si el backend devolvió 200 o un error
     *
     * Sintaxis: cy.intercept(MÉTODO, URL_PATTERN).as('nombreAlias')
     *   - MÉTODO: 'POST', 'GET', 'PUT', etc.
     *   - URL_PATTERN: puede ser string exacto o patrón con *
     *   - .as('alias'): le da un nombre para referenciarlo con cy.wait()
     */
    it('debería permitir hacer login con la cuenta recién registrada', () => {
      const slug = testData.dental.businessSlug;

      // IMPORTANTE: cy.intercept() DEBE declararse ANTES de que la petición ocurra.
      // Si lo pones después del click, ya se habrá perdido la petición.
      cy.intercept('POST', '**/auth/login').as('loginRequest');

      cy.visit(`/n/${slug}`);

      // Usamos los MISMOS datos del test anterior: newClientPhone y newClientPassword
      cy.get('input[name="phone"]').type(newClientPhone);
      cy.get('input[name="password"]').type(newClientPassword);

      // PROBLEMA CORREGIDO: cy.contains('button', 'Iniciar Sesión') encontraba el
      // botón del TAB (arriba), no el botón submit del formulario — ambos tienen
      // el mismo texto. Usamos cy.get('button[type="submit"]') para ser específicos.
      cy.get('button[type="submit"]').click();

      // cy.wait('@loginRequest') pausa el test hasta que llegue la respuesta del backend.
      // Sin esto, Cypress podría revisar la URL ANTES de que el servidor responda.
      // El objeto que devuelve tiene: .request (lo que se envió) y .response (lo que llegó).
      cy.wait('@loginRequest').then((interception) => {
        // Si el statusCode no es 200 o 201, aquí veremos el error en el log de Cypress.
        // Esto nos ayuda a debuggear: ¿el problema está en el backend o en el frontend?
        expect(interception.response.statusCode).to.be.oneOf([200, 201]);
      });

      // Después de confirmar que el backend respondió OK, verificamos la redirección
      cy.url().should('include', '/catalog');
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Logout (Cerrar Sesión)
  // ---------------------------------------------------------------------------
  context('Cerrar Sesión (Logout)', () => {
    /**
     * TEST: Logout desde la sidebar
     *
     * ¿Qué prueba?
     * - Que el botón "Cerrar sesión" funciona en la sidebar
     * - Que después de hacer logout, se redirige a /login
     * - Que no puedes volver al dashboard después de cerrar sesión
     *
     * Paso previo: Usamos cy.loginByApi() para hacer login rápido via API.
     * Así no tenemos que llenar el formulario (no es lo que estamos probando aquí).
     */
    it('debería cerrar sesión y redirigir al login', () => {
      // Login rápido via API (no via UI, porque aquí probamos el logout, no el login)
      cy.loginByApi(testData.dental.users.admin.phone, testData.password);
      cy.visit('/dashboard');

      // Verificar que estamos en el dashboard
      cy.contains('Dashboard').should('be.visible');

      // Hacer click en "Cerrar sesión" en la sidebar
      cy.contains('Cerrar sesión').click();

      // Verificar que nos redirigió a /login
      cy.url().should('include', '/login');
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Persistencia de Sesión
  // ---------------------------------------------------------------------------
  context('Persistencia de Sesión', () => {
    /**
     * TEST: La sesión persiste al recargar la página
     *
     * ¿Qué prueba?
     * - Que si haces login y recargas la página (F5), sigues logueado
     * - Esto funciona porque Zustand guarda los tokens en localStorage
     *
     * ¿Por qué es importante?
     * - Si la persistencia no funciona, el usuario tendría que hacer login
     *   cada vez que recarga la página, lo cual sería muy molesto.
     *
     * cy.reload() simula recargar la página (como presionar F5).
     */
    it('debería mantener la sesión después de recargar la página', () => {
      // Login via API
      cy.loginByApi(testData.dental.users.admin.phone, testData.password);
      cy.visit('/dashboard');
      cy.contains('Dashboard').should('be.visible');

      // Recargar la página (simula F5)
      cy.reload();

      // Verificar que seguimos en el dashboard (no nos sacó al login)
      cy.url().should('include', '/dashboard');
      cy.contains('Dashboard').should('be.visible');
    });
  });
});
