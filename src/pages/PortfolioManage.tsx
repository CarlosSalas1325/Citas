import { useEffect, useRef, useState } from 'react';
import api from '@/api/client';
import type { PortfolioItem } from '@/types';
import { Trash2, Plus, Eye, EyeOff, ImagePlus, Loader2 } from 'lucide-react';

export default function PortfolioManagePage() {
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', imageUrl: '' });
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchItems = () => {
    api.get('/portfolio/manage').then((r) => setItems(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => { fetchItems(); }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    setError('');
    try {
      const { data } = await api.post<{ url: string }>('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, imageUrl: data.url }));
    } catch {
      setError('Error al subir la imagen. Verifica el formato (jpeg, png, webp, gif, máx 5MB).');
    } finally {
      setUploading(false);
      // Reset input so same file can be re-selected if needed
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCreate = async () => {
    if (!form.title.trim() || !form.imageUrl.trim()) {
      setError('Título e imagen son requeridos');
      return;
    }    setSubmitting(true);
    setError('');
    try {
      await api.post('/portfolio', form);
      setForm({ title: '', description: '', imageUrl: '' });
      setShowForm(false);
      fetchItems();
    } catch {
      setError('Error al crear entrada');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (item: PortfolioItem) => {
    try {
      await api.patch(`/portfolio/${item.id}`, { isActive: !item.isActive });
      fetchItems();
    } catch { /* ignore */ }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar esta entrada del catálogo?')) return;
    try {
      await api.delete(`/portfolio/${id}`);
      fetchItems();
    } catch { /* ignore */ }
  };

  if (loading) return <div className="p-6 text-muted-foreground">Cargando...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Gestionar Catálogo</h1>
          <p className="text-sm text-muted-foreground">Administra las fotos de tu portafolio</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" />
          Nueva entrada
        </button>
      </div>

      {showForm && (
        <div className="rounded-xl border border-border bg-card p-4 space-y-3">
          <h3 className="font-medium">Nueva entrada al catálogo</h3>
          {error && <div className="rounded-lg bg-destructive/10 p-2 text-sm text-destructive">{error}</div>}
          <input
            placeholder="Título"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
          <input
            placeholder="Descripción (opcional)"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />

          {/* File picker */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={handleFileChange}
          />
          <div
            onClick={() => !uploading && fileInputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-input p-6 transition-colors hover:border-primary hover:bg-muted/50 ${uploading ? 'cursor-not-allowed opacity-60' : ''}`}
          >
            {uploading ? (
              <>
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Subiendo imagen...</p>
              </>
            ) : form.imageUrl ? (
              <>
                <img src={form.imageUrl} alt="Preview" className="h-40 rounded-lg object-cover" />
                <p className="text-xs text-muted-foreground">Haz clic para cambiar la imagen</p>
              </>
            ) : (
              <>
                <ImagePlus className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm font-medium">Haz clic para subir una imagen</p>
                <p className="text-xs text-muted-foreground">jpeg, png, webp, gif — máx. 5 MB</p>
              </>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleCreate}
              disabled={submitting || uploading}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {submitting ? 'Guardando...' : 'Guardar'}
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setError('');
                setForm({ title: '', description: '', imageUrl: '' });
                if (fileInputRef.current) fileInputRef.current.value = '';
              }}
              className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-lg font-medium">Catálogo vacío</p>
          <p className="text-sm text-muted-foreground">Agrega tu primer trabajo al portafolio</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div key={item.id} className={`overflow-hidden rounded-xl border bg-card shadow-sm ${!item.isActive ? 'opacity-50' : 'border-border'}`}>
              <div className="aspect-[4/3] overflow-hidden bg-muted">
                <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" loading="lazy" />
              </div>
              <div className="flex items-center justify-between p-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-sm">{item.title}</p>
                  {item.description && <p className="truncate text-xs text-muted-foreground">{item.description}</p>}
                </div>
                <div className="flex gap-1 ml-2">
                  <button onClick={() => toggleActive(item)} className="rounded p-1.5 hover:bg-muted" title={item.isActive ? 'Ocultar' : 'Mostrar'}>
                    {item.isActive ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4 text-muted-foreground" />}
                  </button>
                  <button onClick={() => handleDelete(item.id)} className="rounded p-1.5 hover:bg-destructive/10 hover:text-destructive" title="Eliminar">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
