import React from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  ShoppingBag,
  Users,
  Truck,
  Activity,
  Menu,
  X,
  Sparkles,
  CalendarCheck
} from 'lucide-react';
import { cn, AlternarTema, FondoAnimado } from '@aqua/biblioteca-ui';

const SidebarItem = ({ icon: Icon, label, to, active }: { icon: any, label: string, to: string, active: boolean }) => (
  <Link
    to={to}
    className={cn(
      "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-300 ease-in-out",
      active
        ? "bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 font-medium shadow-sm"
        : "sidebar-item-text font-bold hover:bg-gray-900 dark:hover:bg-slate-700 hover:shadow-sm hover:scale-105"
    )}
  >
    <Icon size={20} />
    <span>{label}</span>
  </Link>
);

export const Layout = () => {
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', to: '/' },
    { icon: Package, label: 'Productos', to: '/productos' },
    { icon: ShoppingCart, label: 'Ventas', to: '/ventas' },
    { icon: ShoppingBag, label: 'Compras de Lotes', to: '/compras' },
    { icon: Users, label: 'Clientes', to: '/clientes' },
    { icon: Truck, label: 'Proveedores', to: '/proveedores' },
    { icon: Sparkles, label: 'Recomendaciones', to: '/recomendaciones' },
    { icon: CalendarCheck, label: 'Reservas', to: '/reservas' },
    { icon: Activity, label: 'Kardex', to: '/kardex' },
  ];

  return (
    <div className="min-h-screen bg-bg-primary text-text-primary transition-colors duration-300 flex relative">
      <FondoAnimado />
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-bg-secondary/95 backdrop-blur-sm border-r border-border transform transition-transform duration-200 ease-in-out lg:relative lg:translate-x-0",
          !isSidebarOpen && "-translate-x-full lg:hidden"
        )}
      >
        <div className="h-16 flex items-center justify-between px-6 border-b border-border-light">
          <h1 className="text-xl font-bold text-primary-600 dark:text-primary-400">Aqua de Belen</h1>
          <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden text-text-secondary hover:text-text-primary transition-colors duration-200">
            <X size={24} />
          </button>
        </div>

        <nav className="p-4 space-y-1">
          {navItems.map((item) => (
            <SidebarItem
              key={item.to}
              {...item}
              active={location.pathname === item.to}
            />
          ))}
        </nav>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 bg-bg-secondary/95 backdrop-blur-sm border-b border-border flex items-center justify-between px-6 lg:px-8 relative z-10">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className={cn("mr-4 text-text-secondary hover:text-text-primary transition-all duration-200 hover:scale-110 lg:hidden", isSidebarOpen && "hidden")}
            >
              <Menu size={24} />
            </button>
            <h2 className="text-lg font-semibold text-text-primary">
              {navItems.find(i => i.to === location.pathname)?.label || 'Dashboard'}
            </h2>
          </div>
          <AlternarTema />
        </header>

        <main className="flex-1 overflow-y-auto p-6 lg:p-8 relative z-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
