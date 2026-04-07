import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import api from '@/api/client';
import { useAuthStore } from '@/stores/authStore';
import type { Service, AvailableSlot, BusinessSchedule } from '@/types';

const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export default function BookAppointmentPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const [services, setServices] = useState<Service[]>([]);
  const [schedules, setSchedules] = useState<BusinessSchedule[]>([]);
  const [selectedService, setSelectedService] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/services'),
      api.get('/schedule'),
    ]).then(([sRes, schRes]) => {
      setServices(sRes.data.filter((s: Service) => s.isActive !== false));
      setSchedules(schRes.data);
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedDate || !selectedService) {
      setSlots([]);
      setSelectedSlot('');
      return;
    }
    setLoadingSlots(true);
    setSelectedSlot('');
    api.get('/schedule/available-slots', { params: { date: selectedDate, serviceId: selectedService } })
      .then((r) => setSlots(r.data))
      .catch(() => setSlots([]))
      .finally(() => setLoadingSlots(false));
  }, [selectedDate, selectedService]);

  // Build min date (today) for the date input
  const today = new Date().toISOString().split('T')[0];

  // Get active schedule days to guide user
  const activeDays = schedules.filter((s) => s.isActive).map((s) => s.dayOfWeek);

  const isDateAvailable = (dateStr: string) => {
    const d = new Date(dateStr + 'T12:00:00');
    return activeDays.includes(d.getDay());
  };

  const handleBook = async () => {
    if (!selectedService || !selectedDate || !selectedSlot || !user) return;
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      // Get professionals for this service (first available)
      const profsRes = await api.get('/users');
      const professionals = profsRes.data.filter((u: { role: string }) =>
        u.role === 'PROFESIONAL'
      );
      if (professionals.length === 0) {
        setError('No hay profesionales disponibles');
        return;
      }
      await api.post('/appointments', {
        serviceId: selectedService,
        patientId: user.id,
        professionalId: professionals[0].id,
        dateTime: `${selectedDate}T${selectedSlot}:00`,
        notes: 'Reservada por el cliente desde la app',
      });
      setSuccess('¡Cita agendada exitosamente!');
      setTimeout(() => navigate('/my-appointments'), 1500);
    } catch {
      setError('No se pudo agendar la cita. Intenta otro horario.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-6 text-muted-foreground">Cargando...</div>;

  const selectedServiceData = services.find((s) => s.id === selectedService);

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Agendar Cita</h1>
        <p className="text-sm text-muted-foreground">Selecciona servicio, fecha y horario</p>
      </div>

      {error && (
        <div className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
      )}
      {success && (
        <div className="rounded-lg bg-green-500/10 p-3 text-sm text-green-700">{success}</div>
      )}

      {/* Schedule info */}
      {schedules.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-4">
          <h3 className="mb-2 text-sm font-medium">Horarios de atención</h3>
          <div className="grid grid-cols-2 gap-1 text-sm">
            {schedules.filter((s) => s.isActive).map((s) => (
              <div key={s.dayOfWeek} className="flex justify-between rounded px-2 py-1 odd:bg-muted/50">
                <span>{DAY_NAMES[s.dayOfWeek]}</span>
                <span className="text-muted-foreground">{s.openTime} - {s.closeTime}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Step 1: Service */}
      <div>
        <label className="mb-1.5 block text-sm font-medium">1. Servicio</label>
        <select
          value={selectedService}
          onChange={(e) => setSelectedService(e.target.value)}
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">Seleccionar servicio...</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} — ${s.price} ({s.duration} min)
            </option>
          ))}
        </select>
        {selectedServiceData && (
          <p className="mt-1 text-xs text-muted-foreground">{selectedServiceData.description}</p>
        )}
      </div>

      {/* Step 2: Date */}
      <div>
        <label className="mb-1.5 block text-sm font-medium">2. Fecha</label>
        <input
          type="date"
          value={selectedDate}
          min={today}
          onChange={(e) => {
            const val = e.target.value;
            if (val && !isDateAvailable(val)) {
              setError('El negocio no atiende ese día');
              setSelectedDate('');
            } else {
              setError('');
              setSelectedDate(val);
            }
          }}
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      {/* Step 3: Slot */}
      {selectedDate && selectedService && (
        <div>
          <label className="mb-1.5 block text-sm font-medium">3. Horario disponible</label>
          {loadingSlots ? (
            <p className="text-sm text-muted-foreground">Buscando horarios...</p>
          ) : slots.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay horarios disponibles para esta fecha</p>
          ) : (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {slots.map((slot) => (
                <button
                  key={slot.time}
                  type="button"
                  disabled={!slot.available}
                  onClick={() => setSelectedSlot(slot.time)}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                    !slot.available
                      ? 'cursor-not-allowed border-border bg-muted text-muted-foreground line-through'
                      : slot.time === selectedSlot
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-card hover:border-primary hover:text-primary'
                  }`}
                >
                  {slot.time}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Book button */}
      <button
        type="button"
        disabled={!selectedService || !selectedDate || !selectedSlot || submitting}
        onClick={handleBook}
        className="w-full rounded-lg bg-primary px-4 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
      >
        {submitting ? 'Agendando...' : 'Agendar Cita'}
      </button>
    </div>
  );
}
