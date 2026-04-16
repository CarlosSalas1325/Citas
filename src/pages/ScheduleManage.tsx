import { useEffect, useState } from 'react';
import api from '@/api/client';
import type { BusinessSchedule } from '@/types';
import { Plus, Trash2 } from 'lucide-react';

const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export default function ScheduleManagePage() {
  const [schedules, setSchedules] = useState<BusinessSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ dayOfWeek: 1, openTime: '09:00', closeTime: '18:00' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fetchSchedules = () => {
    api.get('/schedule').then((r) => setSchedules(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => { fetchSchedules(); }, []);

  const handleCreate = async () => {
    setSubmitting(true);
    setError('');
    try {
      await api.post('/schedule', form);
      setShowForm(false);
      fetchSchedules();
    } catch {
      setError('Error al crear horario. Puede que ya exista para ese día.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (item: BusinessSchedule) => {
    try {
      await api.patch(`/schedule/${item.id}`, { isActive: !item.isActive });
      fetchSchedules();
    } catch { /* ignore */ }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este horario?')) return;
    try {
      await api.delete(`/schedule/${id}`);
      fetchSchedules();
    } catch { /* ignore */ }
  };

  const handleUpdate = async (item: BusinessSchedule, field: 'openTime' | 'closeTime', value: string) => {
    try {
      await api.patch(`/schedule/${item.id}`, { [field]: value });
      fetchSchedules();
    } catch { /* ignore */ }
  };

  if (loading) return <div className="p-6 text-muted-foreground">Cargando horarios...</div>;

  // Existing days for the "add" dropdown
  const existingDays = new Set(schedules.map((s) => s.dayOfWeek));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Horarios del Negocio</h1>
          <p className="text-sm text-muted-foreground">Configura los días y horas de atención</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Agregar día</span><span className="sm:hidden">Agregar</span>
        </button>
      </div>

      {showForm && (
        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
          <h3 className="font-medium">Nuevo horario</h3>
          {error && <div className="rounded-lg bg-destructive/10 p-2 text-sm text-destructive">{error}</div>}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Día</label>
              <select
                value={form.dayOfWeek}
                onChange={(e) => setForm({ ...form, dayOfWeek: Number(e.target.value) })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              >
                {DAY_NAMES.map((name, i) => (
                  <option key={i} value={i} disabled={existingDays.has(i)}>
                    {name} {existingDays.has(i) ? '(ya existe)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Abre</label>
              <input
                type="time"
                value={form.openTime}
                onChange={(e) => setForm({ ...form, openTime: e.target.value })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Cierra</label>
              <input
                type="time"
                value={form.closeTime}
                onChange={(e) => setForm({ ...form, closeTime: e.target.value })}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleCreate} disabled={submitting} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
              {submitting ? 'Guardando...' : 'Guardar'}
            </button>
            <button onClick={() => { setShowForm(false); setError(''); }} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted">Cancelar</button>
          </div>
        </div>
      )}

      {schedules.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-lg font-medium">Sin horarios configurados</p>
          <p className="text-sm text-muted-foreground">Agrega los días y horas de atención del negocio</p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block overflow-hidden rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Día</th>
                  <th className="px-4 py-3 text-left font-medium">Abre</th>
                  <th className="px-4 py-3 text-left font-medium">Cierra</th>
                  <th className="px-4 py-3 text-left font-medium">Estado</th>
                  <th className="px-4 py-3 text-right font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {schedules
                  .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
                  .map((item) => (
                  <tr key={item.id} className={!item.isActive ? 'opacity-50' : ''}>
                    <td className="px-4 py-3 font-medium">{DAY_NAMES[item.dayOfWeek]}</td>
                    <td className="px-4 py-3">
                      <input
                        type="time"
                        defaultValue={item.openTime}
                        onBlur={(e) => {
                          if (e.target.value !== item.openTime) handleUpdate(item, 'openTime', e.target.value);
                        }}
                        className="rounded border border-input bg-background px-2 py-1 text-sm"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="time"
                        defaultValue={item.closeTime}
                        onBlur={(e) => {
                          if (e.target.value !== item.closeTime) handleUpdate(item, 'closeTime', e.target.value);
                        }}
                        className="rounded border border-input bg-background px-2 py-1 text-sm"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleToggle(item)}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${item.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}
                      >
                        {item.isActive ? 'Activo' : 'Inactivo'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => handleDelete(item.id)} className="rounded p-1.5 hover:bg-destructive/10 hover:text-destructive" title="Eliminar">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {schedules
              .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
              .map((item) => (
              <div key={item.id} className={`rounded-xl border border-border bg-card p-4 ${!item.isActive ? 'opacity-50' : ''}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-sm">{DAY_NAMES[item.dayOfWeek]}</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggle(item)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${item.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}
                    >
                      {item.isActive ? 'Activo' : 'Inactivo'}
                    </button>
                    <button onClick={() => handleDelete(item.id)} className="rounded p-1 hover:bg-destructive/10 hover:text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-muted-foreground">Abre</label>
                    <input
                      type="time"
                      defaultValue={item.openTime}
                      onBlur={(e) => {
                        if (e.target.value !== item.openTime) handleUpdate(item, 'openTime', e.target.value);
                      }}
                      className="w-full rounded border border-input bg-background px-2 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Cierra</label>
                    <input
                      type="time"
                      defaultValue={item.closeTime}
                      onBlur={(e) => {
                        if (e.target.value !== item.closeTime) handleUpdate(item, 'closeTime', e.target.value);
                      }}
                      className="w-full rounded border border-input bg-background px-2 py-1.5 text-sm"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
