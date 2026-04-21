import { defineConfig } from "cypress";

export default defineConfig({
  projectId: 'j3xfyf',
  e2e: {
    /**
     * baseUrl: URL base del frontend. Cypress la usa como prefijo para cy.visit().
     * Ejemplo: cy.visit('/login') → http://localhost:5173/login
     */
    baseUrl: "http://localhost:5173",

    /**
     * setupNodeEvents: Aquí puedes registrar plugins de Node.js.
     * Por ahora no necesitamos ninguno, pero es donde irían
     * plugins como cypress-grep, code-coverage, etc.
     */
    setupNodeEvents(on, config) {
      // implement node event listeners here
    },

    /**
     * specPattern: Patrón para encontrar archivos de test.
     * Por defecto busca archivos .cy.{js,jsx,ts,tsx} en cypress/e2e/
     */
    specPattern: "cypress/e2e/**/*.cy.{js,jsx,ts,tsx}",
  },

  /**
   * env: Variables de entorno accesibles en los tests con Cypress.env('nombre').
   * apiUrl apunta directamente al backend (no al proxy de Vite).
   */
  env: {
    apiUrl: "http://localhost:3000",
  },

  /**
   * Viewport: Tamaño de la ventana del navegador durante los tests.
   * 1280x720 simula una pantalla de escritorio estándar.
   */
  viewportWidth: 1280,
  viewportHeight: 720,

  /**
   * defaultCommandTimeout: Tiempo máximo (ms) que Cypress espera
   * a que un comando encuentre un elemento antes de fallar.
   * 10 segundos es suficiente para APIs lentas en desarrollo.
   */
  defaultCommandTimeout: 10000,

  /**
   * video: Graba video de la ejecución de los tests.
   * Útil para depurar fallos en CI/CD.
   */
  video: false,
});
