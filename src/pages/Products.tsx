import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, PackageMinus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import apiClient from '@/api/client';
import type { Product } from '@/types';

const productSchema = z.object({
  name: z.string().min(2, 'Requerido'),
  description: z.string().min(2, 'Requerido'),
  stock: z.coerce.number().int().min(0),
  unit: z.string().min(1, 'Requerido'),
  price: z.coerce.number().min(0),
  minStock: z.coerce.number().int().min(0),
});

type ProductForm = z.infer<typeof productSchema>;

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showAdjust, setShowAdjust] = useState<Product | null>(null);
  const [adjustQty, setAdjustQty] = useState(0);
  const [adjustReason, setAdjustReason] = useState('');
  const [editing, setEditing] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof productSchema>, unknown, ProductForm>({ resolver: zodResolver(productSchema) });

  const fetchProducts = async () => {
    const { data } = await apiClient.get('/products');
    setProducts(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const openCreate = () => {
    setEditing(null);
    reset({ name: '', description: '', stock: 0, unit: 'piezas', price: 0, minStock: 5 });
    setShowModal(true);
  };

  const openEdit = (product: Product) => {
    setEditing(product);
    reset({
      name: product.name,
      description: product.description ?? '',
      stock: product.stock,
      unit: product.unit,
      price: product.price,
      minStock: product.minStock,
    });
    setShowModal(true);
  };

  const onSubmit = async (data: ProductForm) => {
    if (editing) {
      await apiClient.patch(`/products/${editing.id}`, data);
    } else {
      await apiClient.post('/products', data);
    }
    setShowModal(false);
    fetchProducts();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este producto?')) return;
    await apiClient.delete(`/products/${id}`);
    fetchProducts();
  };

  const handleAdjust = async () => {
    if (!showAdjust) return;
    await apiClient.patch(`/products/${showAdjust.id}/adjust`, {
      quantity: adjustQty,
      reason: adjustReason,
    });
    setShowAdjust(null);
    setAdjustQty(0);
    setAdjustReason('');
    fetchProducts();
  };

  if (loading) {
    return <div className="flex h-full items-center justify-center"><p className="text-muted-foreground">Cargando...</p></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold sm:text-3xl">Inventario</h1>
        <button onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
          <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Nuevo Producto</span><span className="sm:hidden">Nuevo</span>
        </button>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block rounded-xl border border-border bg-card">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border text-left text-sm text-muted-foreground">
              <th className="px-4 py-3 font-medium">Nombre</th>
              <th className="px-4 py-3 font-medium">Stock</th>
              <th className="px-4 py-3 font-medium">Unidad</th>
              <th className="px-4 py-3 font-medium">Precio</th>
              <th className="px-4 py-3 font-medium">Stock Mín.</th>
              <th className="px-4 py-3 font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3 text-sm font-medium">{p.name}</td>
                <td className="px-4 py-3">
                  <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                    p.stock <= p.minStock ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'
                  }`}>
                    {p.stock}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm">{p.unit}</td>
                <td className="px-4 py-3 text-sm">${p.price}</td>
                <td className="px-4 py-3 text-sm">{p.minStock}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button onClick={() => { setShowAdjust(p); setAdjustQty(0); setAdjustReason(''); }} className="rounded p-1 hover:bg-accent" title="Ajustar stock">
                      <PackageMinus className="h-4 w-4" />
                    </button>
                    <button onClick={() => openEdit(p)} className="rounded p-1 hover:bg-accent"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => handleDelete(p.id)} className="rounded p-1 hover:bg-destructive/10 text-destructive"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-muted-foreground">No hay productos registrados</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {products.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">No hay productos registrados</p>
        )}
        {products.map((p) => (
          <div key={p.id} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-start justify-between">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-sm">{p.name}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className={`rounded-full px-2 py-0.5 font-medium ${
                    p.stock <= p.minStock ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'
                  }`}>
                    {p.stock} {p.unit}
                  </span>
                  <span>${p.price}</span>
                  <span>Mín: {p.minStock}</span>
                </div>
              </div>
              <div className="flex gap-1 ml-2">
                <button onClick={() => { setShowAdjust(p); setAdjustQty(0); setAdjustReason(''); }} className="rounded p-1.5 hover:bg-accent" title="Ajustar stock">
                  <PackageMinus className="h-4 w-4" />
                </button>
                <button onClick={() => openEdit(p)} className="rounded p-1.5 hover:bg-accent"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => handleDelete(p.id)} className="rounded p-1.5 hover:bg-destructive/10 text-destructive"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-t-xl sm:rounded-xl bg-card p-6 shadow-lg max-h-[85vh] overflow-y-auto">
            <h2 className="mb-4 text-xl font-semibold">{editing ? 'Editar' : 'Nuevo'} Producto</h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Nombre</label>
                <input {...register('name')} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
                {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Descripción</label>
                <input {...register('description')} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
                {errors.description && <p className="mt-1 text-xs text-destructive">{errors.description.message}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Stock</label>
                  <input {...register('stock')} type="number" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Unidad</label>
                  <select {...register('unit')} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm">
                    <option value="piezas">Piezas</option>
                    <option value="ml">ml</option>
                    <option value="g">g</option>
                    <option value="unidades">Unidades</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Precio ($)</label>
                  <input {...register('price')} type="number" step="0.01" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Stock Mín.</label>
                  <input {...register('minStock')} type="number" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
                </div>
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

      {showAdjust && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50">
          <div className="w-full max-w-sm rounded-t-xl sm:rounded-xl bg-card p-6 shadow-lg">
            <h2 className="mb-4 text-xl font-semibold">Ajustar Stock: {showAdjust.name}</h2>
            <p className="mb-3 text-sm text-muted-foreground">Stock actual: {showAdjust.stock} {showAdjust.unit}</p>
            <div className="space-y-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Cantidad (+ o -)</label>
                <input type="number" value={adjustQty} onChange={(e) => setAdjustQty(parseInt(e.target.value) || 0)} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Motivo</label>
                <input value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} placeholder="Ej: Pérdida, reabastecimiento..." className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
              </div>
              <div className="flex justify-end gap-3">
                <button onClick={() => setShowAdjust(null)} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-accent">Cancelar</button>
                <button onClick={handleAdjust} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">Ajustar</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
