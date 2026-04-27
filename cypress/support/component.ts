// ***********************************************************
// cypress/support/component.ts
//
// Archivo de setup para el modo Component Testing de Cypress.
// Se ejecuta automáticamente ANTES de cada archivo .cy.tsx en cypress/component/.
//
// Responsabilidades:
//   1. Importar los estilos globales (Tailwind CSS) para que los componentes
//      se vean igual que en la app real.
//   2. Registrar el comando cy.mount() que permite montar componentes React
//      directamente en el DOM sin necesidad de un servidor.
//   3. Cargar los comandos personalizados (cy.loginByApi, etc.) por si algún
//      Component Test los necesita.
//
// ¿Por qué importar index.css aquí?
//   En el modo Component Testing, Cypress no pasa por main.tsx (el punto de
//   entrada de la app). Por eso, si no importamos los estilos aquí, los
//   componentes se renderizan sin Tailwind y los tests visuales fallan.
// ***********************************************************

// vite/client declara los módulos de assets (*.css, *.svg, etc.) para TypeScript.
// Sin esta referencia, `noUncheckedSideEffectImports: true` en tsconfig.app.json
// produce un error al importar CSS como efecto lateral.
/// <reference types="vite/client" />

// Importa los estilos globales de la app (Tailwind CSS + variables CSS custom).
// Esto asegura que los componentes tengan el mismo look que en la app real.
import '../../src/index.css'

// Importa los comandos personalizados (cy.loginByApi, cy.logout, etc.)
import './commands'

import { mount } from 'cypress/react'

// Augment the Cypress namespace to include type definitions for
// your custom command.
// Alternatively, can be defined in cypress/support/component.d.ts
// with a <reference path="./component" /> at the top of your spec.
declare global {
  namespace Cypress {
    interface Chainable {
      mount: typeof mount
    }
  }
}

Cypress.Commands.add('mount', mount)

// Example use:
// cy.mount(<MyComponent />)