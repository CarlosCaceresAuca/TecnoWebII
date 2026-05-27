import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../compartido/servicios/api';
import {
  CalendarCheck,
  Plus,
  Edit,
  Trash2,
  Search,
  X,
  Package,
  MessageSquare,
  CheckCircle2,
  Clock,
  XCircle
} from 'lucide-react';
import type { Producto } from '@aqua/tipos-compartidos';

type EstadoReserva = 'PENDIENTE' | 'COMPLETADA' | 'CANCELADA';

interface DetalleReservaForm {
  productoId: number;
  cantidad: number;
}

interface Reserva {
  reservaId: string;
  nombreCliente: string;
  numeroCelular: string;
  fechaLimite: string;
  descuento: number;
  total: number;
  estado: EstadoReserva;
  detalles?: Array<{ productoId: number; cantidad: number; productoNombre?: string; precioUnitario?: number }>;
}

const estadoConfig: Record<EstadoReserva, { label: string; icon: React.ReactNode; badge: string; bar: string }> = {
  PENDIENTE:  { label: 'pendiente',  icon: <Clock size={14} />,        badge: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400', bar: 'bg-yellow-500' },
  COMPLETADA: { label: 'completada', icon: <CheckCircle2 size={14} />, badge: 'bg-green-100  text-green-700  dark:bg-green-900/30  dark:text-green-400',  bar: 'bg-green-500'  },
  CANCELADA:  { label: 'cancelada',  icon: <XCircle size={14} />,      badge: 'bg-red-100    text-red-700    dark:bg-red-900/30    dark:text-red-400',    bar: 'bg-red-500'    },
};

const ESTADOS: EstadoReserva[] = ['PENDIENTE', 'COMPLETADA', 'CANCELADA'];

const MODAL_OVERLAY = 'fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm';
const MODAL_BOX =
  'bg-white dark:bg-black border border-black dark:border-white text-black dark:text-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden';
const MODAL_HEADER =
  'p-6 border-b border-black dark:border-white flex justify-between items-center bg-white dark:bg-black text-black dark:text-white';
const MODAL_INPUT =
  'w-full px-3 py-2 bg-white dark:bg-zinc-950 text-black dark:text-white border border-black dark:border-white rounded-lg focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white placeholder-gray-400 dark:placeholder-zinc-700 text-sm transition-all';
const MODAL_SELECT =
  'flex-1 px-3 py-2 bg-white dark:bg-zinc-950 text-black dark:text-white border border-black dark:border-white rounded-lg focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white text-sm transition-all';
const MODAL_LABEL = 'block text-sm font-medium text-black dark:text-white mb-1';

export const Reservas = () => {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingReserva, setEditingReserva] = useState<Reserva | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroEstados, setFiltroEstados] = useState<Record<EstadoReserva, boolean>>({
    PENDIENTE: true, COMPLETADA: true, CANCELADA: true,
  });

  const [formDetalles, setFormDetalles] = useState<DetalleReservaForm[]>([{ productoId: 0, cantidad: 1 }]);
  const [descuento, setDescuento] = useState(0);
  const [costoTotal, setCostoTotal] = useState(0);

  const { data: reservas, isLoading } = useQuery({
    queryKey: ['reservas'],
    queryFn: async () => {
      const r = await api.get<Reserva[]>('/reservas');
      return r.data;
    }
  });

  const { data: productos } = useQuery({
    queryKey: ['productos'],
    queryFn: async () => {
      const r = await api.get<Producto[]>('/productos');
      return r.data;
    }
  });

  useEffect(() => {
    let total = 0;
    for (const d of formDetalles) {
      const prod = productos?.find((p) => Number(p.productoId ?? p.id) === Number(d.productoId));
      if (prod) total += Number(prod.precio) * d.cantidad;
    }
    setCostoTotal(Math.max(0, total - descuento));
  }, [formDetalles, descuento, productos]);

  const createMutation = useMutation({
    mutationFn: (d: object) => api.post('/reservas', d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['reservas'] }); closeModal(); }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: object }) => api.put(`/reservas/${id}`, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['reservas'] }); closeModal(); }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/reservas/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reservas'] })
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const payload = {
      nombreCliente: String(fd.get('nombreCliente') ?? '').toLowerCase(),
      numeroCelular: String(fd.get('numeroCelular') ?? ''),
      fechaLimite: `${fd.get('fechaLimite')} 00:00:00`,
      descuento,
      detalles: formDetalles.filter((d) => d.productoId > 0),
    };
    if (editingReserva) {
      updateMutation.mutate({ id: Number(editingReserva.reservaId), data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const openNew = () => {
    setEditingReserva(null);
    setFormDetalles([{ productoId: 0, cantidad: 1 }]);
    setDescuento(0);
    setIsModalOpen(true);
  };

  const openEdit = (r: Reserva) => {
    setEditingReserva(r);
    setFormDetalles(r.detalles?.map((d) => ({ productoId: d.productoId, cantidad: d.cantidad })) ?? [{ productoId: 0, cantidad: 1 }]);
    setDescuento(r.descuento ?? 0);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingReserva(null);
    setFormDetalles([{ productoId: 0, cantidad: 1 }]);
    setDescuento(0);
  };

  const toggleEstadoFiltro = (e: EstadoReserva) => {
    setFiltroEstados((prev) => ({ ...prev, [e]: !prev[e] }));
  };

  const filteredReservas = reservas?.filter((r) => {
    if (!filtroEstados[r.estado]) return false;
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return r.nombreCliente?.toLowerCase().includes(q) || r.numeroCelular?.includes(q);
  });

  const addDetalle = () => setFormDetalles((prev) => [...prev, { productoId: 0, cantidad: 1 }]);
  const removeDetalle = (i: number) => setFormDetalles((prev) => prev.filter((_, idx) => idx !== i));
  const updateDetalle = (i: number, field: keyof DetalleReservaForm, val: number) => {
    setFormDetalles((prev) => prev.map((d, idx) => idx === i ? { ...d, [field]: val } : d));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
          <CalendarCheck className="text-primary-500" />
          reservas
        </h1>
        <button
          id="btn-nueva-reserva"
          onClick={openNew}
          className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg transition-colors shadow-sm"
        >
          <Plus size={20} />
          nueva reserva
        </button>
      </div>

      <div className="bg-bg-secondary p-4 rounded-xl shadow-sm border border-border space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary" size={18} />
          <input
            id="search-reservas"
            type="text"
            placeholder="buscar por cliente o celular..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value.toLowerCase())}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-bg-primary text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all placeholder-text-tertiary"
          />
        </div>
        <div className="flex gap-3 flex-wrap">
          {ESTADOS.map((est) => {
            const cfg = estadoConfig[est];
            return (
              <label key={est} className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  id={`filtro-estado-${est.toLowerCase()}`}
                  checked={filtroEstados[est]}
                  onChange={() => toggleEstadoFiltro(est)}
                  className="rounded border-border accent-primary-600"
                />
                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${cfg.badge}`}>
                  {cfg.icon} {cfg.label}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <p className="text-text-tertiary col-span-3 text-center py-8">cargando reservas...</p>
        ) : filteredReservas?.length === 0 ? (
          <p className="text-text-tertiary col-span-3 text-center py-8">sin reservas</p>
        ) : filteredReservas?.map((r) => {
          const cfg = estadoConfig[r.estado] ?? estadoConfig.PENDIENTE;
          return (
            <div
              key={r.reservaId}
              className="bg-bg-secondary p-6 rounded-xl shadow-sm border border-border hover:shadow-md transition-shadow relative overflow-hidden group"
            >
              <div className={`absolute top-0 left-0 w-1 h-full ${cfg.bar}`} />

              <div className="flex justify-between items-start mb-4 pl-3">
                <div>
                  <h3 className="font-semibold text-lg text-text-primary capitalize">{r.nombreCliente}</h3>
                  <div className="flex items-center gap-2 text-text-secondary text-sm mt-1">
                    <MessageSquare size={14} />
                    {r.numeroCelular}
                  </div>
                </div>
                <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${cfg.badge}`}>
                  {cfg.icon} {cfg.label}
                </span>
              </div>

              <div className="space-y-2 pl-3 mb-6">
                <div className="flex items-center gap-2 text-sm text-text-secondary">
                  <CalendarCheck size={16} className="text-text-tertiary" />
                  <span>límite: {r.fechaLimite}</span>
                </div>
                <div className="flex items-center gap-2 text-sm font-semibold text-text-primary">
                  <Package size={16} className="text-primary-500" />
                  <span>total: {r.total} bs</span>
                  {r.descuento > 0 && (
                    <span className="text-xs font-normal text-text-tertiary">(-{r.descuento} bs dto)</span>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pl-3 pt-3 border-t border-border opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  id={`btn-editar-reserva-${r.reservaId}`}
                  onClick={() => openEdit(r)}
                  className="p-2 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                >
                  <Edit size={18} />
                </button>
                <button
                  id={`btn-eliminar-reserva-${r.reservaId}`}
                  onClick={() => { if (confirm('¿eliminar reserva?')) deleteMutation.mutate(Number(r.reservaId)); }}
                  className="p-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {isModalOpen && (
        <div className={MODAL_OVERLAY}>
          <div className={MODAL_BOX}>
            <div className={MODAL_HEADER}>
              <h2 className="text-xl font-bold text-black dark:text-white">
                {editingReserva ? 'editar reserva' : 'nueva reserva'}
              </h2>
              <button onClick={closeModal} className="text-black dark:text-white hover:opacity-70 transition-opacity">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[72vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={MODAL_LABEL}>nombre cliente</label>
                  <input
                    required
                    id="input-nombre-reserva"
                    name="nombreCliente"
                    defaultValue={editingReserva?.nombreCliente}
                    onChange={(e) => { e.target.value = e.target.value.toLowerCase(); }}
                    className={MODAL_INPUT}
                  />
                </div>
                <div>
                  <label className={MODAL_LABEL}>celular</label>
                  <input
                    required
                    id="input-celular-reserva"
                    name="numeroCelular"
                    defaultValue={editingReserva?.numeroCelular}
                    className={MODAL_INPUT}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={MODAL_LABEL}>fecha límite</label>
                  <input
                    required
                    id="input-fecha-reserva"
                    name="fechaLimite"
                    type="date"
                    defaultValue={editingReserva?.fechaLimite?.split(' ')[0]}
                    className={MODAL_INPUT}
                  />
                </div>
                <div>
                  <label className={MODAL_LABEL}>descuento (bs)</label>
                  <input
                    id="input-descuento-reserva"
                    name="descuento"
                    type="number"
                    step="0.50"
                    min="0"
                    value={descuento}
                    onChange={(e) => setDescuento(Number(e.target.value))}
                    className={MODAL_INPUT}
                  />
                </div>
              </div>

              <div className="p-4 bg-bg-tertiary rounded-xl border border-border space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="text-sm font-semibold text-black dark:text-white">productos a reservar</h4>
                  <button type="button" onClick={addDetalle} className="text-xs text-primary-500 hover:text-primary-600 flex items-center gap-1">
                    <Plus size={14} /> agregar
                  </button>
                </div>
                {formDetalles.map((d, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <select
                      id={`select-producto-reserva-${i}`}
                      value={d.productoId}
                      onChange={(e) => updateDetalle(i, 'productoId', Number(e.target.value))}
                      className={MODAL_SELECT}
                    >
                      <option value={0}>seleccione producto...</option>
                      {productos?.map((p) => (
                        <option key={p.productoId ?? p.id} value={p.productoId ?? p.id}>
                          {p.nombre} — {p.precio} bs
                        </option>
                      ))}
                    </select>
                    <input
                      id={`input-cantidad-reserva-${i}`}
                      type="number"
                      min={1}
                      value={d.cantidad}
                      onChange={(e) => updateDetalle(i, 'cantidad', Number(e.target.value))}
                      className="w-20 px-3 py-2 rounded-lg border border-black dark:border-white bg-white dark:bg-zinc-950 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white text-sm"
                    />
                    {formDetalles.length > 1 && (
                      <button type="button" onClick={() => removeDetalle(i)} className="text-red-500 hover:text-red-700 p-1">
                        <X size={16} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="p-3 bg-primary-500/10 rounded-lg border border-primary-500/20 flex justify-between items-center">
                <span className="text-sm font-medium text-black dark:text-white">costo total estimado</span>
                <div className="text-right">
                  {descuento > 0 && (
                    <p className="text-xs text-text-tertiary line-through">
                      {(costoTotal + descuento).toFixed(2)} bs
                    </p>
                  )}
                  <span className="text-lg font-bold text-primary-500">{costoTotal.toFixed(2)} bs</span>
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 text-black dark:text-white hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded-lg transition-colors border border-black dark:border-white"
                >
                  cancelar
                </button>
                <button
                  type="submit"
                  id="btn-submit-reserva"
                  className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors"
                >
                  {editingReserva ? 'guardar cambios' : 'crear reserva'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
