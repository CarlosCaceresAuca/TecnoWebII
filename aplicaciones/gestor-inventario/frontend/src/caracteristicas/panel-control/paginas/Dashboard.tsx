import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, Users, Package, AlertCircle, ShoppingCart, Clock } from 'lucide-react';
import { api } from '../../../compartido/servicios/api';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
  trend?: string;
  onClick?: () => void;
}

interface ProductoStock {
  id: number;
  nombre: string;
  cantidadTotal: number;
}

interface Sublote {
  id: string;
  codigoSublote: string;
  producto: string;
  cantidadActual: string;
  fechaVencimiento: string;
  estado: string;
  loteId: string | number;
}

interface Venta {
  ventaId: string;
  cliente: string;
  totalNeto: string;
  fecha: string;
  conFactura: string;
}

interface Compra {
  id: string;
  proveedor: string;
  costoNeto: string;
  fecha: string;
  loteId: number;
}

interface ListaCompraItem {
  id: string;
  proveedor: string;
  fecha: string;
  loteId: number;
  sublotesDisponibles: number;
  sublotesTotal: number;
}

const StatCard = ({ title, value, icon: Icon, color, trend, onClick }: StatCardProps) => (
  <div
    className={`bg-bg-secondary p-6 rounded-xl shadow-sm border border-border hover:shadow-md transition-shadow ${
      onClick ? 'cursor-pointer hover:border-primary-300 dark:hover:border-primary-500' : ''
    }`}
    onClick={onClick}
  >
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-text-secondary font-medium">{title}</p>
        <h3 className="text-2xl font-bold mt-2 text-text-primary">{value}</h3>
        {trend && <p className="text-xs text-green-600 dark:text-green-400 mt-1">{trend}</p>}
      </div>
      <div className={`p-3 rounded-lg ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
  </div>
);

// Retorna la fecha de hoy en formato dd/MM/yyyy para comparar con el campo fecha de ventas
const getTodayString = (): string => {
  const hoy = new Date();
  const dd = String(hoy.getDate()).padStart(2, '0');
  const mm = String(hoy.getMonth() + 1).padStart(2, '0');
  const yyyy = hoy.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

export const Dashboard = () => {
  const navigate = useNavigate();
  const hoy = getTodayString();

  // Queries para estadísticas
  const { data: productosCount } = useQuery({
    queryKey: ['productos-count'],
    queryFn: async () => {
      const res = await api.get<number>('/productos/count');
      return res.data;
    }
  });

  const { data: productosStock } = useQuery({
    queryKey: ['productos-stock-total'],
    queryFn: async () => {
      const res = await api.get<ProductoStock[]>('/productos/stock-total');
      return res.data;
    }
  });

  const { data: sublotesProximosVencer } = useQuery({
    queryKey: ['sublotes-proximos-vencer'],
    queryFn: async () => {
      const res = await api.get<Sublote[]>('/sublotes/proximos-vencer', {
        params: { dias: 30 }
      });
      return res.data;
    }
  });

  const { data: ventas } = useQuery({
    queryKey: ['ventas'],
    queryFn: async () => {
      const res = await api.get<Venta[]>('/ventas');
      return res.data;
    }
  });

  const { data: compras } = useQuery({
    queryKey: ['compras'],
    queryFn: async () => {
      const res = await api.get<Compra[]>('/compras');
      return res.data;
    }
  });

  const { data: clientes } = useQuery({
    queryKey: ['clientes'],
    queryFn: async () => {
      const res = await api.get('/clientes');
      return res.data;
    }
  });

  // Todos los sublotes para calcular disponibles por lote
  const { data: todosSublotes } = useQuery({
    queryKey: ['sublotes-todos'],
    queryFn: async () => {
      const res = await api.get<Sublote[]>('/sublotes/disponibles');
      return res.data;
    }
  });

  // Bloque 1: Total ventas del día actual
  const ventasDeHoy = ventas?.filter(v => {
    // La fecha viene en formato dd/MM/yyyy HH:mm o dd/MM/yyyy
    return v.fecha?.startsWith(hoy);
  }) || [];
  const totalVentasHoy = ventasDeHoy.reduce((sum, venta) => {
    const monto = parseFloat(venta.totalNeto.replace(/[^\d.-]/g, ''));
    return sum + (isNaN(monto) ? 0 : monto);
  }, 0);

  // Bloque 4: Productos bajo stock ≤ 20 unidades
  const productosbajoStock = productosStock?.filter(p => p.cantidadTotal <= 20).length || 0;

  // Bloque 8: Compras recientes con ratio de sublotes disponibles
  const comprasRecientes: ListaCompraItem[] = (compras?.slice(0, 5) || []).map(compra => {
    const sublotesDelLote = todosSublotes?.filter(
      s => String(s.loteId) === String(compra.loteId)
    ) || [];
    const disponibles = sublotesDelLote.filter(
      s => parseFloat(s.cantidadActual) > 0
    ).length;
    return {
      id: compra.id,
      proveedor: compra.proveedor,
      fecha: compra.fecha,
      loteId: compra.loteId,
      sublotesDisponibles: disponibles,
      sublotesTotal: sublotesDelLote.length,
    };
  });

  return (
    <div className="space-y-6">
      {/* Stats Grid — 6 bloques */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Bloque 1 — Total Ventas del día */}
        <StatCard
          title="Total Ventas (hoy)"
          value={`${totalVentasHoy.toFixed(2)} Bs`}
          icon={TrendingUp}
          color="bg-primary-500"
          trend={`${ventasDeHoy.length} venta${ventasDeHoy.length !== 1 ? 's' : ''} de hoy`}
          onClick={() => navigate('/ventas')}
        />
        {/* Bloque 2 — Clientes Registrados */}
        <StatCard
          title="Clientes Registrados"
          value={clientes?.length || 0}
          icon={Users}
          color="bg-purple-500"
          onClick={() => navigate('/clientes')}
        />
        {/* Bloque 3 — Total de Productos */}
        <StatCard
          title="Total de Productos"
          value={productosCount || 0}
          icon={Package}
          color="bg-emerald-500"
          onClick={() => navigate('/productos')}
        />
        {/* Bloque 4 — Productos con bajo stock ≤ 20 */}
        <StatCard
          title="Productos con Bajo Stock"
          value={productosbajoStock}
          icon={AlertCircle}
          color="bg-rose-500"
          trend="≤ 20 unidades"
          onClick={() => navigate('/productos')}
        />
        {/* Bloque 5 — Total Compras realizadas */}
        <StatCard
          title="Total Compras Realizadas"
          value={compras?.length || 0}
          icon={ShoppingCart}
          color="bg-blue-500"
          onClick={() => navigate('/compras')}
        />
        {/* Bloque 6 — Productos por vencer */}
        <StatCard
          title="Productos por Vencer"
          value={sublotesProximosVencer?.length || 0}
          icon={Clock}
          color="bg-orange-500"
          trend="próximos a vencer"
          onClick={() => navigate('/sublotes')}
        />
      </div>

      {/* Bloque 8 — Tabla: Compras de Proveedores Recientes */}
      <div className="bg-bg-secondary rounded-xl shadow-sm border border-border overflow-hidden">
        <div className="p-6 border-b border-border flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-text-primary">Compras de Proveedores Recientes</h3>
            <p className="text-xs text-text-tertiary mt-1">Estado de sublotes actualizado cada 2 semanas</p>
          </div>
          <button
            onClick={() => navigate('/compras')}
            className="text-sm text-primary-600 dark:text-primary-400 hover:underline font-medium"
          >
            Ver todas →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-text-secondary">
            <thead className="bg-bg-tertiary text-text-primary font-medium">
              <tr>
                <th className="px-6 py-3">Proveedor</th>
                <th className="px-6 py-3">Sublotes Disponibles</th>
                <th className="px-6 py-3">Fecha de Compra</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-light">
              {comprasRecientes.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-8 text-center text-text-tertiary">
                    No hay compras registradas
                  </td>
                </tr>
              ) : (
                comprasRecientes.map((compra) => (
                  <tr key={compra.id} className="hover:bg-bg-tertiary transition-colors">
                    <td className="px-6 py-3 font-medium text-text-primary">{compra.proveedor}</td>
                    <td className="px-6 py-3">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        compra.sublotesTotal === 0
                          ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                          : compra.sublotesDisponibles === 0
                          ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                          : compra.sublotesDisponibles < compra.sublotesTotal
                          ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                          : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                      }`}>
                        {compra.sublotesDisponibles}/{compra.sublotesTotal}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-xs">{compra.fecha}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
