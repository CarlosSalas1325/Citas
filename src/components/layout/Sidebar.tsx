import { NavLink, useNavigate } from 'react-router';
import React from 'react';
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
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { Role } from '@/types';
import { cn } from '@/lib/utils';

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
];

export function Sidebar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const filteredItems = navItems.filter(
    (item) => user && item.roles.includes(user.role),
  );

  return (
    <aside className="flex h-screen w-64 flex-col border-r border-border bg-card">
      <div className="flex h-16 items-center gap-2 border-b border-border px-6">
        <CalendarDays className="h-6 w-6 text-primary" />
        <span className="text-lg font-semibold">SistemaCitas</span>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {filteredItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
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
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 truncate">
            <p className="text-sm font-medium truncate">{user?.name}</p>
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
  );
}
