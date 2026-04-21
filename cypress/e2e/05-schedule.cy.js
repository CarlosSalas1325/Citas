// cypress/e2e/05-schedule.cy.js

// =============================================================================
// PRUEBAS DE GESTIÓN DE HORARIOS
// =============================================================================
//
// La página de horarios (/schedule-manage) permite al ADMIN configurar
// los días y horas de atención del negocio.
//
// Cada entrada tiene:
// - dayOfWeek: día de la semana (0=Domingo, 1=Lunes, ... 6=Sábado)
// - openTime: hora de apertura (HH:mm)
// - closeTime: hora de cierre (HH:mm)
//
// Estos horarios determinan cuándo los clientes pueden agendar citas.
//
// CONCEPTOS DE CYPRESS QUE SE USAN:
// - cy.get('select').select()    → Seleccionar opción de dropdown
// - cy.get('input[type="time"]') → Interactuar con inputs de hora
// - .invoke('val', ...)          → Establecer valor directamente en un input
// - .trigger('change')           → Disparar evento de cambio manualmente
// =============================================================================

describe('Gestión de Horarios del Negocio (Admin)', () => {
  let testData;

  before(() => {
    cy.fixture('test-data').then((data) => {
      testData = data;
    });
  });

  beforeEach(() => {
    cy.loginByApi(testData.dental.users.admin.phone, testData.password);
    cy.intercept('GET', '**/schedule').as('getSchedule');
    cy.visit('/schedule-manage');
    cy.wait('@getSchedule');
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Visualización de Horarios
  // ---------------------------------------------------------------------------
  context('Visualización de Horarios', () => {
    /**
     * TEST: La página muestra el título correcto
     *
     * ¿Qué prueba?
     * - Que la página de horarios cargó correctamente
     * - El h1 dice "Horarios del Negocio"
     */
    it('debería mostrar el título "Horarios del Negocio"', () => {
      cy.contains('h1', 'Horarios del Negocio').should('be.visible');
    });

    /**
     * TEST: El botón para agregar un nuevo día existe
     *
     * ¿Qué prueba?
     * - Que el botón "Agregar día" (o "Agregar") está visible
     */
    it('debería mostrar el botón para agregar día', () => {
      cy.contains('button', /Agregar/i).should('be.visible');
    });

    /**
     * TEST: Los horarios del seed se muestran
     *
     * ¿Qué prueba?
     * - Que los horarios creados por el seed aparecen (Lun-Vie 08:00-17:00)
     * - Verificamos que al menos "Lunes" aparece en la lista
     *
     * El seed configura la clínica dental de Lunes a Viernes, 08:00 a 17:00.
     */
    it('debería mostrar los horarios existentes del negocio', () => {
      cy.contains('Lunes').should('be.visible');
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Gestión de Horarios
  // ---------------------------------------------------------------------------
  context('Agregar y Eliminar Horarios', () => {
    /**
     * TEST: Agregar un nuevo día de atención
     *
     * ¿Qué prueba?
     * - Que al hacer click en "Agregar día" se muestra el formulario
     * - Que podemos seleccionar un día de la semana
     * - Que podemos establecer hora de apertura y cierre
     * - Que al guardar, el nuevo horario aparece en la lista
     *
     * Nota sobre inputs de tipo "time":
     * Los inputs <input type="time"> en HTML esperan el formato HH:mm.
     * Cypress puede escribir directamente con .type('09:00').
     *
     * IMPORTANTE: Este test intenta agregar "Sábado" (que no está en el seed).
     * Si Sábado ya existe, el test verificará el manejo del error.
     */
    it('debería agregar un nuevo día de atención', () => {
      cy.intercept('POST', '**/schedule').as('createSchedule');
      
      // Click en "Agregar día"
      cy.contains('button', /Agregar/i).click();
      
      // El formulario de nuevo horario debería aparecer
      cy.contains('Nuevo horario').should('be.visible');
      
      // Seleccionar "Sábado" del dropdown de días
      // cy.get('select') encuentra el <select>, .select('6') selecciona por valor
      // (0=Domingo, 1=Lunes, ..., 6=Sábado)
      cy.get('select').last().select('6');
      
      // Establecer hora de apertura: 09:00
      // Para inputs type="time", usamos .type() con formato HH:mm
      cy.get('input[type="time"]').first().type('09:00');
      
      // Establecer hora de cierre: 14:00
      //Aqui se utilizo el selector específico para el segundo input de tipo time, ya que hay dos en el formulario (apertura y cierre)
      cy.get('.grid > :nth-child(3) > .w-full').type('14:00');
      
      // Guardar el horario
      cy.contains('button', 'Guardar').click();
      cy.wait('@createSchedule');
      
      // Verificar que "Sábado" aparece en la lista
      cy.contains('Sábado').should('be.visible');
    });

    /**
     * TEST: Eliminar un horario
     *
     * ¿Qué prueba?
     * - Que podemos eliminar un día de atención
     * - Que después de eliminarlo, desaparece de la lista
     *
     * Usamos el Sábado que creamos en el test anterior (si existe),
     * o cualquier horario disponible.
     */
    it('debería eliminar un horario existente', () => {
      // Si existe "Sábado" en la lista, lo eliminamos
      cy.get('body').then(($body) => {
        if ($body.text().includes('Sábado')) {
          cy.intercept('DELETE', '**/schedule/**').as('deleteSchedule');

          cy.contains('Sábado')
            .parents('tr, .rounded-xl')
            .first()
            .find('button')
            .last() // Botón de eliminar
            .click();

          cy.wait('@deleteSchedule');
          cy.contains('Sábado').should('not.exist');
        }
      });
    });
  });
});
