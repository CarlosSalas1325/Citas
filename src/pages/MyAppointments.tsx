import { useEffect, useState } from 'react';
import api from '@/api/client';
import type { Appointment } from '@/types';

const statusColors: Record<string, string> = {
  PENDIENTE: 'bg-yellow-100 text-yellow-800',
  CONFIRMADA: 'bg-blue-100 text-blue-800',
  COMPLETADA: 'bg-green-100 text-green-800',
  CANCELADA: 'bg-red-100 text-red-800',
};

export default function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/appointments/my').then((r) => setAppointments(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-6 text-muted-foreground">Cargando mis citas...</div>;

  const upcoming = appointments.filter((a) => a.status === 'PENDIENTE' || a.status === 'CONFIRMADA');
  const past = appointments.filter((a) => a.status === 'COMPLETADA' || a.status === 'CANCELADA');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">Mis Citas</h1>
        <p className="text-sm text-muted-foreground">Historial y próximas citas programadas</p>
      </div>

      {appointments.length === 0 && (
        <div className="py-12 text-center">
          <p className="text-lg font-medium">No tienes citas registradas</p>
          <p className="text-sm text-muted-foreground">Agenda tu primera cita desde la sección "Agendar Cita"</p>
        </div>
      )}

      {upcoming.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-semibold">Próximas</h2>
          <div className="space-y-3">
            {upcoming.map((apt) => (
              <AppointmentCard key={apt.id} appointment={apt} />
            ))}
          </div>
        </div>
      )}

      {past.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-semibold">Historial</h2>
          <div className="space-y-3">
            {past.map((apt) => (
              <AppointmentCard key={apt.id} appointment={apt} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function AppointmentCard({ appointment }: { appointment: Appointment }) {
  const date = new Date(appointment.dateTime);
  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-semibold">{appointment.service?.name || 'Servicio'}</h3>
          <p className="text-sm text-muted-foreground">
            {date.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}
            {' — '}
            {date.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
          </p>
          {appointment.professional && (
            <p className="mt-1 text-sm text-muted-foreground">
              Profesional: {appointment.professional.name}
            </p>
          )}
          {appointment.notes && (
            <p className="mt-1 text-xs text-muted-foreground italic">{appointment.notes}</p>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[appointment.status] || ''}`}>
            {appointment.status}
          </span>
          <span className="text-sm font-semibold">${appointment.totalPrice}</span>
        </div>
      </div>
    </div>
  );
}
