import { NavLink, useNavigate } from 'react-router';
import React, { useEffect } from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  Scissors,
  Package,
  Users,
  LogOut,
  Image,
  CalendarPlus,
  CalendarCheck,
  Clock,
  CreditCard,
  Menu,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { Role } from '@/types';
import { cn } from '@/lib/utils';
import { LogoMark } from '@/components/brand/Logo';

const navItems: { to: string; label: string; icon: React.ElementType; roles: Role[] }[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: [Role.ADMIN] },
  { to: '/catalog', label: 'Catálogo', icon: Image, roles: [Role.ADMIN, Role.PROFESIONAL, Role.RECEPCIONISTA, Role.PACIENTE, Role.CLIENTE] },
  { to: '/book', label: 'Agendar Cita', icon: CalendarPlus, roles: [Role.PACIENTE, Role.CLIENTE] },
  { to: '/my-appointments', label: 'Mis Citas', icon: CalendarCheck, roles: [Role.PACIENTE, Role.CLIENTE] },
  { to: '/appointments', label: 'Citas', icon: CalendarDays, roles: [Role.ADMIN, Role.PROFESIONAL, Role.RECEPCIONISTA] },
  { to: '/portfolio-manage', label: 'Gestionar Catálogo', icon: Image, roles: [Role.ADMIN, Role.PROFESIONAL] },
  { to: '/schedule-manage', label: 'Horarios', icon: Clock, roles: [Role.ADMIN] },
  { to: '/services', label: 'Servicios', icon: Scissors, roles: [Role.ADMIN] },
  { to: '/products', label: 'Inventario', icon: Package, roles: [Role.ADMIN] },
  { to: '/users', label: 'Usuarios', icon: Users, roles: [Role.ADMIN] },
  { to: '/billing', label: 'Suscripción', icon: CreditCard, roles: [Role.ADMIN, Role.SUPER_ADMIN] },
];

export function Sidebar({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const { user, logout, businessName, fetchBusinessName } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && !businessName) {
      fetchBusinessName();
    }
  }, [user, businessName, fetchBusinessName]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const filteredItems = navItems.filter(
    (item) => user && item.roles.includes(user.role),
  );

  return (
    <>
      {/* Mobile header */}
      <div className="fixed top-0 left-0 right-0 z-40 flex h-14 items-center gap-3 border-b border-border bg-card px-4 md:hidden">
        <button onClick={onToggle} className="rounded-lg p-1.5 hover:bg-accent">
          <Menu className="h-5 w-5" />
        </button>
        <LogoMark className="h-6 w-6 shrink-0" />
        <span className="text-base font-semibold">{businessName ?? 'FastDate'}</span>
      </div>

      {/* Backdrop */}
      {open && (
        <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={onToggle} />
      )}

      {/* Sidebar panel */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-card transition-transform duration-200 md:static md:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-14 items-center justify-between gap-2 border-b border-border px-6 md:h-16">
          <div className="flex items-center gap-2">
            <LogoMark className="h-7 w-7 shrink-0" />
            <span className="text-lg font-semibold">{businessName ?? 'FastDate'}</span>
          </div>
          <button onClick={onToggle} className="rounded-lg p-1 hover:bg-accent md:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {filteredItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onToggle}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                )
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-border p-4">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user?.name}</p>
              <p className="text-xs text-muted-foreground">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-destructive hover:text-destructive-foreground"
          >
            <LogOut className="h-4 w-4" />
            Cerrar sesión
          </button>
        </div>
      </aside>
    </>
  );
}
