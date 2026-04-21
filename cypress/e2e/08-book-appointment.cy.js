// cypress/e2e/08-book-appointment.cy.js

// =============================================================================
// PRUEBAS DE RESERVA DE CITAS (FLUJO CLIENTE)
// =============================================================================
//
// La página /book permite a los PACIENTES y CLIENTES agendar una cita.
// Es un flujo de 3 pasos:
//   1. Seleccionar un servicio (ej: "Limpieza dental")
//   2. Seleccionar una fecha disponible
//   3. Seleccionar un horario disponible
//
// Después de confirmar, se crea la cita con estado "PENDIENTE".
//
// CONCEPTOS DE CYPRESS QUE SE USAN:
// - Flujos multi-paso (wizards / formularios de múltiples pasos)
// - cy.get('select').select()       → Seleccionar servicio del dropdown
// - cy.get('input[type="date"]')    → Seleccionar fecha
// - cy.intercept() + cy.wait()      → Esperar respuestas asíncronas
// - .invoke('val', ...)             → Establecer valor de un input programáticamente
// - .first() / .eq(n)              → Seleccionar un elemento de una lista
// =============================================================================

describe('Reserva de Citas (Flujo Cliente)', () => {
  let testData;

  before(() => {
    cy.fixture('test-data').then((data) => {
      testData = data;
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Flujo Completo de Reserva
  // ---------------------------------------------------------------------------
  context('Proceso de Agendar una Cita', () => {
    beforeEach(() => {
      // Login como paciente
      cy.loginByApi(testData.dental.users.paciente1.phone, testData.password);
      cy.intercept('GET', '**/services').as('getServices');
      cy.intercept('GET', '**/schedule').as('getSchedule');
      cy.visit('/book');
      cy.wait('@getServices');
      cy.wait('@getSchedule');
    });

    /**
     * TEST: La página muestra el título correcto
     *
     * ¿Qué prueba?
     * - Que la página de reserva cargó correctamente
     * - Que el h1 dice "Agendar Cita"
     */
    it('debería mostrar el título "Agendar Cita"', () => {
      cy.contains('h1', 'Agendar Cita').should('be.visible');
    });

    /**
     * TEST: Los pasos del formulario se muestran
     *
     * ¿Qué prueba?
     * - Que los 3 pasos del wizard están visibles: Servicio, Fecha, Horario
     * - Esto confirma que la UI del proceso de reserva se renderizó correctamente
     */
    it('debería mostrar los 3 pasos del proceso', () => {
      cy.contains('1. Servicio').should('be.visible');
      cy.contains('2. Fecha').should('be.visible');
      cy.contains('3. Horario').should('be.visible');
    });

    /**
     * TEST: Los servicios del negocio se muestran en el dropdown
     *
     * ¿Qué prueba?
     * - Que el select de servicios tiene opciones cargadas del backend
     * - Que los servicios del seed aparecen como opciones
     *
     * cy.get('select') busca un elemento <select> en la página.
     * .find('option') busca los <option> dentro del select.
     * .should('have.length.at.least', 2) verifica que hay al menos 2 opciones
     * (1 placeholder "Seleccionar servicio..." + al menos 1 servicio real).
     */
    it('debería mostrar los servicios disponibles en el selector', () => {
      cy.get('select').first().find('option').should('have.length.at.least', 2);
    });

    /**
     * TEST: Flujo completo de reserva de una cita
     *
     * ¿Qué prueba?
     * - El flujo completo: seleccionar servicio → fecha → horario → confirmar
     * - Que después de confirmar, se muestra un mensaje de éxito
     *
     * PASO A PASO:
     * 1. Seleccionar el primer servicio disponible del dropdown
     * 2. Seleccionar una fecha (el próximo día hábil)
     * 3. Esperar a que se carguen los slots disponibles
     * 4. Seleccionar el primer slot disponible
     * 5. Click en "Agendar Cita"
     * 6. Verificar mensaje de éxito
     *
     * ¿Por qué calculamos la fecha?
     * - No podemos usar una fecha fija porque el test fallaría si esa fecha ya pasó
     * - Calculamos el próximo lunes (un día que sabemos que tiene horario en el seed)
     * - El seed configura horarios de Lunes a Viernes para la clínica dental
     *
     * .invoke('val', date) establece el valor del input directamente.
     * .trigger('change') dispara el evento 'change' para que React detecte el cambio.
     * Esto es necesario porque React no siempre detecta cambios hechos programáticamente.
     */
    it('debería completar el flujo completo de reserva de una cita', () => {
      cy.intercept('GET', '**/schedule/available-slots*').as('getSlots');
      cy.intercept('POST', '**/appointments').as('createAppointment');

      // PASO 1: Seleccionar el servicio "Limpieza dental" del seed (duración 45 min)
      // Usamos el nombre del seed en lugar de eq(1) para evitar depender de
      // servicios de prueba creados por otros tests (03-services.cy.js)
      cy.get('select').first().contains('option', testData.dental.services[0].name).then(($option) => {
        cy.get('select').first().select($option.val());
      });

      // PASO 2: Calcular un lunes con suficiente margen para evitar slots
      // acumulados de ejecuciones previas de los tests (usamos 8 semanas de margen)
      const getNextMonday = () => {
        const today = new Date();
        const dayOfWeek = today.getDay();
        const daysUntilMonday = dayOfWeek === 0 ? 1 : dayOfWeek === 1 ? 7 : 8 - dayOfWeek;
        const nextMonday = new Date(today);
        nextMonday.setDate(today.getDate() + daysUntilMonday + 56); // +8 semanas de buffer
        return nextMonday.toISOString().split('T')[0]; // Formato YYYY-MM-DD
      };

      const dateStr = getNextMonday();

      // Establecer la fecha en el input type="date"
      cy.get('input[type="date"]').type(dateStr);

      // PASO 3: Esperar a que se carguen los horarios disponibles
      cy.wait('@getSlots');

      // PASO 4: Seleccionar el primer slot disponible
      // Los slots se muestran en formato 12h (ej: "8:00 AM", "8:30 AM", etc.)
      // Los slots disponibles NO tienen la clase line-through ni cursor-not-allowed
      cy.contains(/no hay horarios disponibles/i).should('not.exist');
      cy.get('button:not([disabled])').contains(/\d{1,2}:\d{2}\s*(AM|PM)/i).first().click({ force: true });

      // PASO 5: Click en "Agendar Cita"
      cy.contains('button', 'Agendar Cita').click();

      // PASO 6: Esperar la respuesta y verificar éxito
      cy.wait('@createAppointment');
      cy.contains('agendada exitosamente').should('be.visible');
    });

    /**
     * TEST: Mensaje cuando no hay horarios disponibles
     *
     * ¿Qué prueba?
     * - Que si seleccionamos un domingo (día sin horario en el seed)
     *   se muestra un mensaje indicando que no hay horarios
     * - Esto verifica la validación del lado del frontend
     *
     * El seed solo tiene horarios de Lunes a Viernes.
     * El Domingo no tiene horario configurado.
     */
    it('debería mostrar mensaje cuando no hay horarios para la fecha seleccionada', () => {
      // Seleccionar un servicio del seed primero (evitar servicios de tests anteriores)
      cy.get('select').first().contains('option', testData.dental.services[0].name).then(($option) => {
        cy.get('select').first().select($option.val());
      });

      // Calcular el próximo domingo (día sin horario)
      const getNextSunday = () => {
        const today = new Date();
        const dayOfWeek = today.getDay();
        const daysUntilSunday = dayOfWeek === 0 ? 7 : 7 - dayOfWeek;
        const nextSunday = new Date(today);
        nextSunday.setDate(today.getDate() + daysUntilSunday);
        return nextSunday.toISOString().split('T')[0];
      };

      cy.get('input[type="date"]').type(getNextSunday());

      // Debería aparecer un mensaje indicando que no hay horarios
      cy.contains(/no atiende|no hay horarios/i).should('be.visible');
    });
  });

  // ---------------------------------------------------------------------------
  // CONTEXTO: Control de Acceso
  // ---------------------------------------------------------------------------
  context('Control de Acceso', () => {
    /**
     * TEST: Un admin no puede acceder a la página de reservar cita
     *
     * ¿Qué prueba?
     * - Que la página /book es solo para PACIENTE/CLIENTE
     * - Un ADMIN debería ser redirigido
     */
    it('debería redirigir a un admin si intenta reservar una cita', () => {
      cy.loginByApi(testData.dental.users.admin.phone, testData.password);
      cy.visit('/book');

      // El admin debería ser redirigido al catálogo (no tiene acceso a /book)
      cy.url().should('include', '/catalog');
    });
  });
});
