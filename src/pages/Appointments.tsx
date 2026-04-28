import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import apiClient from '@/api/client';
import { useAuthStore } from '@/stores/authStore';
import type { Appointment, Service, Product } from '@/types';
import { AppointmentStatus, Role } from '@/types';

const appointmentSchema = z.object({
  serviceId: z.string().min(1, 'Selecciona un servicio'),
  date: z.string().min(1, 'Requerido'),
  time: z.string().min(1, 'Requerido'),
  notes: z.string().optional(),
});

type AppointmentForm = z.infer<typeof appointmentSchema>;

export default function AppointmentsPage() {
  const { user } = useAuthStore();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState<Appointment | null>(null);
  const [extraProducts, setExtraProducts] = useState<{ productId: string; quantity: number }[]>([]);
  const [completeError, setCompleteError] = useState('');
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AppointmentForm>({ resolver: zodResolver(appointmentSchema) });

  const fetchAppointments = async () => {
    const { data } = await apiClient.get('/appointments');
    setAppointments(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchAppointments();
    apiClient.get('/services').then((r) => setServices(r.data));
    apiClient.get('/products').then((r) => setProducts(r.data));
  }, []);

  const onSubmit = async (data: AppointmentForm) => {
    const dateTime = new Date(`${data.date}T${data.time}`).toISOString();
    await apiClient.post('/appointments', {
      patientId: user?.id,
      professionalId: user?.id,
      serviceId: data.serviceId,
      dateTime,
      notes: data.notes || undefined,
    });
    setShowModal(false);
    reset();
    fetchAppointments();
  };

  const changeStatus = async (id: string, status: AppointmentStatus) => {
    if (status === AppointmentStatus.COMPLETADA) {
      const apt = appointments.find((a) => a.id === id);
      if (apt) {
        setShowCompleteModal(apt);
        setExtraProducts([]);
        setCompleteError('');
        return;
      }
    }
    if (status === AppointmentStatus.CANCELADA) {
      await apiClient.post(`/appointments/${id}/cancel`);
    } else {
      await apiClient.patch(`/appointments/${id}`, { status });
    }
    fetchAppointments();
  };

  const handleComplete = async () => {
    if (!showCompleteModal) return;
    setCompleteError('');
    try {
      await apiClient.post(`/appointments/${showCompleteModal.id}/complete`, {
        extraProducts: extraProducts.filter((ep) => ep.productId),
      });
      setShowCompleteModal(null);
      fetchAppointments();
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      setCompleteError(typeof msg === 'string' ? msg : Array.isArray(msg) ? msg.join(', ') : 'No se pudo completar la cita.');
    }
  };

  if (loading) {
    return <div className="flex h-full items-center justify-center"><p className="text-muted-foreground">Cargando...</p></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold sm:text-3xl">Citas</h1>
        <button onClick={() => { reset(); setShowModal(true); }} className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Nueva Cita</span><span className="sm:hidden">Nueva</span>
        </button>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block rounded-xl border border-border bg-card">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border text-left text-sm text-muted-foreground">
              <th className="px-4 py-3 font-medium">Cliente</th>
              <th className="px-4 py-3 font-medium">Servicio</th>
              <th className="px-4 py-3 font-medium">Fecha</th>
              <th className="px-4 py-3 font-medium">Hora</th>
              <th className="px-4 py-3 font-medium">Estado</th>
              <th className="px-4 py-3 font-medium">Notas</th>
              {user?.role === Role.ADMIN && <th className="px-4 py-3 font-medium">Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {appointments.map((apt) => (
              <tr key={apt.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3 text-sm font-medium">{apt.patient?.name ?? '—'}</td>
                <td className="px-4 py-3 text-sm">{apt.service?.name ?? '—'}</td>
                <td className="px-4 py-3 text-sm">{new Date(apt.dateTime).toLocaleDateString('es')}</td>
                <td className="px-4 py-3 text-sm">{new Date(apt.dateTime).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}</td>
                <td className="px-4 py-3">
                  <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                    apt.status === 'COMPLETADA' ? 'bg-green-100 text-green-700' :
                    apt.status === 'CANCELADA' ? 'bg-red-100 text-red-700' :
                    apt.status === 'CONFIRMADA' ? 'bg-blue-100 text-blue-700' :
                    'bg-yellow-100 text-yellow-700'
                  }`}>
                    {apt.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{apt.notes || '—'}</td>
                {user?.role === Role.ADMIN && (
                  <td className="px-4 py-3">
                    {apt.status !== AppointmentStatus.COMPLETADA && apt.status !== AppointmentStatus.CANCELADA && (
                      <select
                        value=""
                        onChange={(e) => changeStatus(apt.id, e.target.value as AppointmentStatus)}
                        className="rounded-lg border border-input bg-background px-2 py-1 text-xs"
                      >
                        <option value="">Cambiar...</option>
                        {apt.status === AppointmentStatus.PENDIENTE && <option value={AppointmentStatus.CONFIRMADA}>Confirmar</option>}
                        <option value={AppointmentStatus.COMPLETADA}>Completar</option>
                        <option value={AppointmentStatus.CANCELADA}>Cancelar</option>
                      </select>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {appointments.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-muted-foreground">No hay citas registradas</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {appointments.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">No hay citas registradas</p>
        )}
        {appointments.map((apt) => (
          <div key={apt.id} className="rounded-xl border border-border bg-card p-4 space-y-2">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium text-sm">{apt.patient?.name ?? '—'}</p>
                <p className="text-xs text-muted-foreground">{apt.service?.name ?? '—'}</p>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                apt.status === 'COMPLETADA' ? 'bg-green-100 text-green-700' :
                apt.status === 'CANCELADA' ? 'bg-red-100 text-red-700' :
                apt.status === 'CONFIRMADA' ? 'bg-blue-100 text-blue-700' :
                'bg-yellow-100 text-yellow-700'
              }`}>
                {apt.status}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span>{new Date(apt.dateTime).toLocaleDateString('es')}</span>
              <span>{new Date(apt.dateTime).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            {apt.notes && <p className="text-xs text-muted-foreground italic">{apt.notes}</p>}
            {user?.role === Role.ADMIN && apt.status !== AppointmentStatus.COMPLETADA && apt.status !== AppointmentStatus.CANCELADA && (
              <select
                value=""
                onChange={(e) => changeStatus(apt.id, e.target.value as AppointmentStatus)}
                className="w-full rounded-lg border border-input bg-background px-2 py-1.5 text-xs"
              >
                <option value="">Cambiar estado...</option>
                {apt.status === AppointmentStatus.PENDIENTE && <option value={AppointmentStatus.CONFIRMADA}>Confirmar</option>}
                <option value={AppointmentStatus.COMPLETADA}>Completar</option>
                <option value={AppointmentStatus.CANCELADA}>Cancelar</option>
              </select>
            )}
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-t-xl sm:rounded-xl bg-card p-6 shadow-lg max-h-[85vh] overflow-y-auto">
            <h2 className="mb-4 text-xl font-semibold">Nueva Cita</h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Servicio</label>
                <select {...register('serviceId')} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm">
                  <option value="">Seleccionar...</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>{s.name} — ${s.price} ({s.duration} min)</option>
                  ))}
                </select>
                {errors.serviceId && <p className="mt-1 text-xs text-destructive">{errors.serviceId.message}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Fecha</label>
                  <input {...register('date')} type="date" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
                  {errors.date && <p className="mt-1 text-xs text-destructive">{errors.date.message}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Hora</label>
                  <input {...register('time')} type="time" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
                  {errors.time && <p className="mt-1 text-xs text-destructive">{errors.time.message}</p>}
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Notas (opcional)</label>
                <textarea {...register('notes')} rows={2} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-accent">Cancelar</button>
                <button type="submit" disabled={isSubmitting} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
                  {isSubmitting ? 'Creando...' : 'Crear Cita'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCompleteModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-t-xl sm:rounded-xl bg-card p-6 shadow-lg max-h-[85vh] overflow-y-auto">
            <h2 className="mb-2 text-xl font-semibold">Completar Cita</h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Se descontarán los productos del servicio automáticamente. ¿Agregar productos extra?
            </p>
            <div className="mb-4 space-y-2">
              {extraProducts.map((ep, i) => (
                <div key={i} className="flex gap-2">
                  <select
                    value={ep.productId}
                    onChange={(e) => {
                      const updated = [...extraProducts];
                      updated[i] = { ...updated[i], productId: e.target.value };
                      setExtraProducts(updated);
                    }}
                    className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="">Seleccionar...</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="0.1"
                    value={ep.quantity}
                    onChange={(e) => {
                      const updated = [...extraProducts];
                      updated[i] = { ...updated[i], quantity: parseFloat(e.target.value) || 0 };
                      setExtraProducts(updated);
                    }}
                    className="w-20 rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => setExtraProducts([...extraProducts, { productId: '', quantity: 1 }])}
                className="text-xs text-primary hover:underline"
              >
                + Agregar producto extra
              </button>
            </div>
            {completeError && (
              <p className="mb-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{completeError}</p>
            )}
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowCompleteModal(null)} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-accent">Cancelar</button>
              <button onClick={handleComplete} className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">Completar Cita</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
