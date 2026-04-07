import { useEffect, useState } from 'react';
import api from '@/api/client';
import type { PortfolioItem } from '@/types';

export default function CatalogPage() {
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/portfolio').then((r) => setItems(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-6 text-muted-foreground">Cargando catálogo...</div>;
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-lg font-medium">No hay trabajos en el catálogo</p>
        <p className="text-sm text-muted-foreground">El negocio aún no ha publicado su portafolio.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Catálogo</h1>
        <p className="text-sm text-muted-foreground">Trabajos realizados por nuestros profesionales</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div key={item.id} className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <div className="aspect-[4/3] overflow-hidden bg-muted">
              <img
                src={item.imageUrl}
                alt={item.title}
                className="h-full w-full object-cover transition-transform hover:scale-105"
                loading="lazy"
              />
            </div>
            <div className="p-4">
              <h3 className="font-semibold">{item.title}</h3>
              {item.description && (
                <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
              )}
              {item.authorName && (
                <p className="mt-2 text-xs text-muted-foreground">Por: {item.authorName}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
