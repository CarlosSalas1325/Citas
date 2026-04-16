import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import apiClient from '@/api/client';
import type { Service, Product, ServiceProduct } from '@/types';

const serviceSchema = z.object({
  name: z.string().min(2, 'Requerido'),
  description: z.string().min(2, 'Requerido'),
  price: z.coerce.number().positive('Debe ser positivo'),
  duration: z.coerce.number().int().positive('Debe ser positivo'),
});

type ServiceForm = z.infer<typeof serviceSchema>;

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [selectedProducts, setSelectedProducts] = useState<{ productId: string; quantityUsed: number }[]>([]);
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof serviceSchema>, unknown, ServiceForm>({ resolver: zodResolver(serviceSchema) });

  const fetchServices = async () => {
    const { data } = await apiClient.get('/services');
    setServices(data);
    setLoading(false);
  };

  const fetchProducts = async () => {
    const { data } = await apiClient.get('/products');
    setProducts(data);
  };

  useEffect(() => {
    fetchServices();
    fetchProducts();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setSelectedProducts([]);
    reset({ name: '', description: '', price: 0, duration: 30 });
    setShowModal(true);
  };

  const openEdit = (service: Service) => {
    setEditing(service);
    setSelectedProducts(
      service.products?.map((sp: ServiceProduct) => ({
        productId: sp.productId,
        quantityUsed: sp.quantityUsed,
      })) ?? [],
    );
    reset({
      name: service.name,
      description: service.description,
      price: service.price,
      duration: service.duration,
    });
    setShowModal(true);
  };

  const onSubmit = async (data: ServiceForm) => {
    const payload = { ...data, products: selectedProducts };
    if (editing) {
      await apiClient.patch(`/services/${editing.id}`, payload);
    } else {
      await apiClient.post('/services', payload);
    }
    setShowModal(false);
    fetchServices();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este servicio?')) return;
    await apiClient.delete(`/services/${id}`);
    fetchServices();
  };

  const addProduct = () => {
    setSelectedProducts([...selectedProducts, { productId: '', quantityUsed: 1 }]);
  };

  const updateProduct = (index: number, field: string, value: string | number) => {
    const updated = [...selectedProducts];
    updated[index] = { ...updated[index], [field]: value };
    setSelectedProducts(updated);
  };

  const removeProduct = (index: number) => {
    setSelectedProducts(selectedProducts.filter((_, i) => i !== index));
  };

  if (loading) {
    return <div className="flex h-full items-center justify-center"><p className="text-muted-foreground">Cargando...</p></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold sm:text-3xl">Servicios</h1>
        <button onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Nuevo Servicio</span><span className="sm:hidden">Nuevo</span>
        </button>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block rounded-xl border border-border bg-card">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border text-left text-sm text-muted-foreground">
              <th className="px-4 py-3 font-medium">Nombre</th>
              <th className="px-4 py-3 font-medium">Descripción</th>
              <th className="px-4 py-3 font-medium">Precio</th>
              <th className="px-4 py-3 font-medium">Duración</th>
              <th className="px-4 py-3 font-medium">Productos</th>
              <th className="px-4 py-3 font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {services.map((s) => (
              <tr key={s.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3 text-sm font-medium">{s.name}</td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{s.description}</td>
                <td className="px-4 py-3 text-sm">${s.price}</td>
                <td className="px-4 py-3 text-sm">{s.duration} min</td>
                <td className="px-4 py-3 text-sm">{s.products?.length ?? 0}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button onClick={() => openEdit(s)} className="rounded p-1 hover:bg-accent"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => handleDelete(s.id)} className="rounded p-1 hover:bg-destructive/10 text-destructive"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
            {services.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-muted-foreground">No hay servicios registrados</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {services.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">No hay servicios registrados</p>
        )}
        {services.map((s) => (
          <div key={s.id} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-start justify-between">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-sm">{s.name}</p>
                <p className="text-xs text-muted-foreground truncate">{s.description}</p>
              </div>
              <div className="flex gap-1 ml-2">
                <button onClick={() => openEdit(s)} className="rounded p-1.5 hover:bg-accent"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => handleDelete(s.id)} className="rounded p-1.5 hover:bg-destructive/10 text-destructive"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">${s.price}</span>
              <span>{s.duration} min</span>
              <span>{s.products?.length ?? 0} productos</span>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50">
          <div className="w-full max-w-lg rounded-t-xl sm:rounded-xl bg-card p-6 shadow-lg max-h-[90vh] overflow-y-auto">
            <h2 className="mb-4 text-xl font-semibold">{editing ? 'Editar' : 'Nuevo'} Servicio</h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Nombre</label>
                <input {...register('name')} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
                {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Descripción</label>
                <textarea {...register('description')} rows={3} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
                {errors.description && <p className="mt-1 text-xs text-destructive">{errors.description.message}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Precio ($)</label>
                  <input {...register('price')} type="number" step="0.01" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
                  {errors.price && <p className="mt-1 text-xs text-destructive">{errors.price.message}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Duración (min)</label>
                  <input {...register('duration')} type="number" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
                  {errors.duration && <p className="mt-1 text-xs text-destructive">{errors.duration.message}</p>}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm font-medium">Productos Requeridos</label>
                  <button type="button" onClick={addProduct} className="text-xs text-primary hover:underline">+ Agregar producto</button>
                </div>
                {selectedProducts.map((sp, i) => (
                  <div key={i} className="mb-2 flex gap-2">
                    <select
                      value={sp.productId}
                      onChange={(e) => updateProduct(i, 'productId', e.target.value)}
                      className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="">Seleccionar...</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>{p.name} ({p.stock} {p.unit})</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="0.1"
                      value={sp.quantityUsed}
                      onChange={(e) => updateProduct(i, 'quantityUsed', parseFloat(e.target.value))}
                      className="w-24 rounded-lg border border-input bg-background px-3 py-2 text-sm"
                      placeholder="Cant."
                    />
                    <button type="button" onClick={() => removeProduct(i)} className="rounded p-2 text-destructive hover:bg-destructive/10">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-accent">Cancelar</button>
                <button type="submit" disabled={isSubmitting} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
                  {isSubmitting ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
