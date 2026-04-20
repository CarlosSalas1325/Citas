/// <reference types="cypress" />

// =============================================================================
// COMANDOS PERSONALIZADOS DE CYPRESS
// =============================================================================
//
// Los comandos personalizados son funciones reutilizables que se agregan a `cy`.
// Se definen con Cypress.Commands.add('nombre', callback).
// Luego se usan en cualquier test como: cy.nombre(args)
//
// Documentación oficial: https://on.cypress.io/custom-commands
// =============================================================================

// -----------------------------------------------------------------------------
// cy.loginByApi(phone, password)
// -----------------------------------------------------------------------------
// Inicia sesión llamando directamente a la API del backend (sin usar la UI).
// Esto es mucho más rápido que llenar el formulario cada vez.
// Guarda los tokens en localStorage con el formato que Zustand persist espera.
//
// ¿Por qué usamos esto?
// - En la mayoría de tests no estamos probando el login, sino otra funcionalidad.
// - Hacer login via UI en cada test haría los tests mucho más lentos.
// - Es una buena práctica: solo testear el login via UI en los tests de auth.
//
// Ejemplo de uso:
//   cy.loginByApi('5551000001', '123456');
//   cy.visit('/dashboard'); // Ya estamos autenticados
// -----------------------------------------------------------------------------
Cypress.Commands.add('loginByApi', (phone, password) => {
  cy.request({
    method: 'POST',
    url: `${Cypress.env('apiUrl')}/auth/login`,
    body: { phone, password },
  }).then((response) => {
    // La respuesta del backend contiene: user, accessToken, refreshToken
    const { user, accessToken, refreshToken } = response.body;

    // Zustand persist guarda el estado en localStorage con esta estructura exacta.
    // La clave 'auth-storage' es la que se define en el store de la app.
    const authState = {
      state: {
        user,
        accessToken,
        refreshToken,
        isAuthenticated: true,
        devOtpCode: null,
      },
      version: 0,
    };

    window.localStorage.setItem('auth-storage', JSON.stringify(authState));
  });
});

// -----------------------------------------------------------------------------
// cy.loginByUI(phone, password)
// -----------------------------------------------------------------------------
// Inicia sesión usando el formulario de la UI (llenando inputs y haciendo click).
// Esto es más lento pero verifica que el flujo visual funcione correctamente.
//
// Solo se usa en tests donde queremos probar específicamente el formulario de login.
//
// Ejemplo de uso:
//   cy.loginByUI('5551000001', '123456');
//   cy.url().should('include', '/dashboard');
// -----------------------------------------------------------------------------
Cypress.Commands.add('loginByUI', (phone, password) => {
  cy.visit('/login');
  cy.get('input[name="phone"]').type(phone);
  cy.get('input[name="password"]').type(password);
  cy.get('button[type="submit"]').click();
});

// -----------------------------------------------------------------------------
// cy.logout()
// -----------------------------------------------------------------------------
// Cierra la sesión limpiando el localStorage y visitando la página de login.
//
// ¿Por qué limpiamos localStorage directamente?
// - Es más rápido y confiable que buscar el botón de logout en la UI.
// - Garantiza que no quedan tokens residuales.
//
// Ejemplo de uso:
//   cy.logout();
//   cy.url().should('include', '/login');
// -----------------------------------------------------------------------------
Cypress.Commands.add('logout', () => {
  window.localStorage.removeItem('auth-storage');
  cy.visit('/login');
});

// -----------------------------------------------------------------------------
// cy.getByName(name)
// -----------------------------------------------------------------------------
// Atajo para seleccionar un input por su atributo name.
// En vez de escribir cy.get('input[name="phone"]') cada vez,
// podemos escribir cy.getByName('phone').
//
// Esto es un patrón muy común en Cypress para mantener los tests legibles.
//
// Ejemplo de uso:
//   cy.getByName('phone').type('5551000001');
//   cy.getByName('password').type('123456');
// -----------------------------------------------------------------------------
Cypress.Commands.add('getByName', (name) => {
  return cy.get(`[name="${name}"]`);
});

// -----------------------------------------------------------------------------
// cy.apiRequest(method, path, body, token)
// -----------------------------------------------------------------------------
// Wrapper para cy.request() que agrega automáticamente:
// - La URL base del backend (Cypress.env('apiUrl'))
// - El header Authorization con el token JWT
//
// Útil para crear datos de prueba via API antes de los tests.
//
// Ejemplo de uso:
//   cy.apiRequest('POST', '/services', { name: 'Corte', price: 50, duration: 30 }, token);
//   cy.apiRequest('GET', '/appointments/today', null, token);
// -----------------------------------------------------------------------------
Cypress.Commands.add('apiRequest', (method, path, body, token) => {
  const options = {
    method,
    url: `${Cypress.env('apiUrl')}${path}`,
    headers: {},
  };

  if (token) {
    options.headers['Authorization'] = `Bearer ${token}`;
  }

  if (body) {
    options.body = body;
  }

  return cy.request(options);
});

// -----------------------------------------------------------------------------
// cy.getAuthToken(phone, password)
// -----------------------------------------------------------------------------
// Obtiene un token JWT haciendo login via API.
// Retorna el accessToken como resultado del comando.
// Útil cuando necesitas el token para hacer peticiones API en hooks before().
//
// Ejemplo de uso:
//   let token;
//   before(() => {
//     cy.getAuthToken('5551000001', '123456').then(t => { token = t; });
//   });
// -----------------------------------------------------------------------------
Cypress.Commands.add('getAuthToken', (phone, password) => {
  return cy.request({
    method: 'POST',
    url: `${Cypress.env('apiUrl')}/auth/login`,
    body: { phone, password },
  }).then((response) => {
    return response.body.accessToken;
  });
});

// =============================================================================
// DECLARACIONES DE TIPOS (TypeScript)
// =============================================================================
// Estas declaraciones le dicen a TypeScript qué comandos personalizados existen
// y qué parámetros aceptan. Esto habilita el autocompletado en el editor.
// =============================================================================
declare global {
  namespace Cypress {
    interface Chainable {
      /** Login via API (rápido, para setup). Guarda tokens en localStorage. */
      loginByApi(phone: string, password: string): Chainable<void>;

      /** Login via UI (lento, para testear formulario). Llena inputs y hace click. */
      loginByUI(phone: string, password: string): Chainable<void>;

      /** Cierra sesión limpiando localStorage. */
      logout(): Chainable<void>;

      /** Atajo para cy.get('[name="..."]'). Selecciona input por nombre. */
      getByName(name: string): Chainable<JQuery<HTMLElement>>;

      /** Petición HTTP autenticada al backend. */
      apiRequest(
        method: string,
        path: string,
        body?: object | null,
        token?: string
      ): Chainable<Cypress.Response<any>>;

      /** Obtiene un JWT token via login API. Retorna el accessToken. */
      getAuthToken(phone: string, password: string): Chainable<string>;
    }
  }
}