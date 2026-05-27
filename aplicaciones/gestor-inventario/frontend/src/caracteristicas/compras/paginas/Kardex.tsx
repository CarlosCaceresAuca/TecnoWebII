import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { api } from '../../../compartido/servicios/api';
import type { Compra, Venta, DetalleVenta } from '@aqua/tipos-compartidos';

interface KardexItem {
  id: string;
  tipo: string;
  fecha: string;
  hora: string;
  gastos: number;
  unidades: number;
  saldo: number;
  rawDateTime: string;
}

const badgeColor: Record<string, string> = {
  COMPRA:     'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-300 dark:border-blue-800',
  VENTA:      'bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300 border border-green-300 dark:border-green-800',
  DEVOLUCIÓN: 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-300 dark:border-rose-800',
  CAMBIO:     'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-300 dark:border-amber-800',
};

export const Kardex = () => {
  const [salesDetails, setSalesDetails] = useState<Record<string, DetalleVenta[]>>({});
  const salesDetailsRef = useRef(salesDetails);
  salesDetailsRef.current = salesDetails;

  const { data: compras, isLoading: isLoadingCompras } = useQuery({
    queryKey: ['compras'],
    queryFn: async () => {
      const res = await api.get<Compra[]>('/compras', { params: { page: 0, size: 1000 } });
      return res.data;
    }
  });

  const { data: ventas, isLoading: isLoadingVentas } = useQuery({
    queryKey: ['ventas'],
    queryFn: async () => {
      const res = await api.get<Venta[]>('/ventas', { params: { page: 0, size: 1000 } });
      return res.data;
    }
  });

  useEffect(() => {
    if (!ventas) return;
    const fetchDetails = async () => {
      const newDetails = { ...salesDetailsRef.current };
      let changed = false;
      await Promise.all(
        ventas.map(async (v) => {
          if (!newDetails[v.ventaId]) {
            try {
              const res = await api.get<Venta>(`/ventas/${v.ventaId}`);
              newDetails[v.ventaId] = res.data.detalles || [];
              changed = true;
            } catch {
              // ignore
            }
          }
        })
      );
      if (changed) {
        setSalesDetails(newDetails);
      }
    };
    fetchDetails();
  }, [ventas]);

  const combinedItems: KardexItem[] = [];

  if (compras) {
    compras.forEach((c) => {
      const parts = (c.fecha || '').split(/[\sT]/);
      const datePart = parts[0] || '—';
      const timePart = parts[1] || '—';
      const units = c.detalles
        ? c.detalles.reduce((acc, d) => acc + (parseFloat(d.cantidad) || 0), 0)
        : 0;

      combinedItems.push({
        id: `compra-${c.id}`,
        tipo: 'COMPRA',
        fecha: datePart,
        hora: timePart,
        gastos: parseFloat(c.costoNeto) || 0,
        unidades: units,
        saldo: 0,
        rawDateTime: c.fecha || '',
      });
    });
  }

  if (ventas) {
    ventas.forEach((v) => {
      const parts = (v.fecha || '').split(/[\sT]/);
      const datePart = parts[0] || '—';
      const timePart = parts[1] || '—';
      const details = salesDetails[v.ventaId] || [];
      const units = details.reduce((acc, d) => acc + (parseFloat(d.cantidad) || 0), 0);

      combinedItems.push({
        id: `venta-${v.ventaId}`,
        tipo: 'VENTA',
        fecha: datePart,
        hora: timePart,
        gastos: 0,
        unidades: units,
        saldo: parseFloat(v.totalNeto) || 0,
        rawDateTime: v.fecha || '',
      });
    });
  }

  combinedItems.sort((a, b) => b.rawDateTime.localeCompare(a.rawDateTime));

  const isLoading = isLoadingCompras || isLoadingVentas;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-text-primary capitalize">Kardex de Inventario</h1>
      </div>

      <div className="bg-bg-secondary rounded-xl shadow-sm border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-text-secondary">
            <thead className="bg-bg-tertiary text-text-primary font-medium border-b border-border">
              <tr>
                <th className="px-6 py-4">Tipo</th>
                <th className="px-6 py-4">Fecha</th>
                <th className="px-6 py-4">Hora</th>
                <th className="px-6 py-4">Gastos</th>
                <th className="px-6 py-4">Unidades</th>
                <th className="px-6 py-4">Saldo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr><td colSpan={6} className="text-center py-8">Cargando Kardex...</td></tr>
              ) : combinedItems.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-8 text-text-tertiary">No hay movimientos registrados</td></tr>
              ) : (
                combinedItems.map((item) => (
                  <tr key={item.id} className="hover:bg-bg-tertiary/20 transition-colors">
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${badgeColor[item.tipo] || 'bg-bg-tertiary'}`}>
                        {item.tipo === 'COMPRA' || item.tipo === 'DEVOLUCIÓN' ? <ArrowDownLeft size={14} /> : <ArrowUpRight size={14} />}
                        {item.tipo}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-text-primary font-medium">{item.fecha}</td>
                    <td className="px-6 py-4">{item.hora}</td>
                    <td className="px-6 py-4 font-semibold text-rose-600 dark:text-rose-400">
                      {item.gastos > 0 ? `${item.gastos.toFixed(2)} Bs` : '—'}
                    </td>
                    <td className="px-6 py-4 font-medium text-text-primary">
                      {item.unidades !== 0 ? `${item.unidades} u` : '—'}
                    </td>
                    <td className="px-6 py-4 font-semibold text-green-600 dark:text-green-400">
                      {item.saldo !== 0 ? `${item.saldo.toFixed(2)} Bs` : '—'}
                    </td>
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
