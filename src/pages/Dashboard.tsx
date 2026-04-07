import { useEffect, useState, useRef } from 'react';
import { CalendarDays, DollarSign, AlertTriangle, QrCode, Copy, Download } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import apiClient from '@/api/client';
import type { Appointment, Product } from '@/types';

export default function DashboardPage() {
  const [todayAppointments, setTodayAppointments] = useState<Appointment[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);
  const [businessSlug, setBusinessSlug] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const qrRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [appointmentsRes, productsRes, businessRes] = await Promise.all([
          apiClient.get('/appointments/today'),
          apiClient.get('/products/low-stock'),
          apiClient.get('/businesses/me'),
        ]);
        setTodayAppointments(appointmentsRes.data);
        setLowStockProducts(productsRes.data);
        setBusinessSlug(businessRes.data.slug);
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const todayRevenue = todayAppointments
    .filter((a) => a.status === 'COMPLETADA')
    .reduce((sum, a) => sum + (a.totalPrice ?? 0), 0);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-muted-foreground">Cargando dashboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Dashboard</h1>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-primary/10 p-2">
              <CalendarDays className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Citas Hoy</p>
              <p className="text-2xl font-bold">{todayAppointments.length}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-100 p-2">
              <DollarSign className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Ingresos Hoy</p>
              <p className="text-2xl font-bold">${todayRevenue.toFixed(2)}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-orange-100 p-2">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Stock Bajo</p>
              <p className="text-2xl font-bold">{lowStockProducts.length}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold">Citas de Hoy</h2>
          {todayAppointments.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay citas programadas</p>
          ) : (
            <div className="space-y-3">
              {todayAppointments.map((apt) => (
                <div
                  key={apt.id}
                  className="flex items-center justify-between rounded-lg border border-border p-3"
                >
                  <div>
                    <p className="text-sm font-medium">{apt.patient?.name}</p>
                    <p className="text-xs text-muted-foreground">{apt.service?.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm">
                      {new Date(apt.dateTime).toLocaleTimeString('es', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                        apt.status === 'COMPLETADA'
                          ? 'bg-green-100 text-green-700'
                          : apt.status === 'CANCELADA'
                            ? 'bg-red-100 text-red-700'
                            : apt.status === 'CONFIRMADA'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {apt.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold">Productos con Stock Bajo</h2>
          {lowStockProducts.length === 0 ? (
            <p className="text-sm text-muted-foreground">Todo el inventario está OK</p>
          ) : (
            <div className="space-y-3">
              {lowStockProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-lg border border-border p-3"
                >
                  <div>
                    <p className="text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">Mínimo: {p.minStock} {p.unit}</p>
                  </div>
                  <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-700">
                    {p.stock} {p.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* QR Code section for business link */}
      {businessSlug && (
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="rounded-lg bg-primary/10 p-2">
              <QrCode className="h-5 w-5 text-primary" />
            </div>
            <h2 className="text-lg font-semibold">Enlace de tu Negocio</h2>
          </div>
          <p className="mb-4 text-sm text-muted-foreground">
            Comparte este enlace o código QR con tus clientes para que puedan registrarse e iniciar sesión en tu negocio.
          </p>
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            <div ref={qrRef} className="rounded-lg border border-border bg-white p-3">
              <QRCodeCanvas value={`${window.location.origin}/n/${businessSlug}`} size={180} />
            </div>
            <div className="flex-1 space-y-3">
              <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm break-all">
                {window.location.origin}/n/{businessSlug}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/n/${businessSlug}`);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium transition-colors hover:bg-muted"
                >
                  <Copy className="h-4 w-4" />
                  {copied ? 'Copiado!' : 'Copiar enlace'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const canvas = qrRef.current?.querySelector('canvas');
                    if (!canvas) return;
                    const url = canvas.toDataURL('image/png');
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `qr-${businessSlug}.png`;
                    a.click();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium transition-colors hover:bg-muted"
                >
                  <Download className="h-4 w-4" />
                  Descargar QR
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
