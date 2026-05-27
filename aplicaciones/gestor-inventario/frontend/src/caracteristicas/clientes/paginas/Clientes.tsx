import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Edit, Trash2, X, Star } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { api } from '../../../compartido/servicios/api';
import type { Cliente, ClienteDTORequest, Venta, DetalleVenta } from '@aqua/tipos-compartidos';

interface ClienteFormInput {
  nombreYApellido: string;
  telefono?: string;
  nitCi?: string;
}

const nivelColor: Record<string, string> = {
  bronce:  'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-300 dark:border-amber-800',
  plata:   'bg-slate-100 text-slate-700 dark:bg-zinc-800/60 dark:text-slate-300 border border-slate-300 dark:border-zinc-700',
  oro:     'bg-yellow-100 text-yellow-800 dark:bg-yellow-950/40 dark:text-yellow-300 border border-yellow-300 dark:border-yellow-800',
  platino: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/40 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-800',
};

const MODAL_OVERLAY = 'fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm';
const MODAL_BOX =
  'bg-white dark:bg-black border border-black dark:border-white text-black dark:text-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden transition-all duration-300 transform scale-100';
const MODAL_HEADER =
  'px-6 py-4 border-b border-black dark:border-white flex justify-between items-center bg-white dark:bg-black text-black dark:text-white';
const MODAL_INPUT =
  'w-full px-3 py-2 bg-white dark:bg-zinc-950 text-black dark:text-white border border-black dark:border-white rounded-lg focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white placeholder-gray-400 dark:placeholder-zinc-700 text-sm transition-all';
const MODAL_LABEL = 'block text-xs font-bold text-black dark:text-white mb-1 uppercase tracking-wider';
const BUTTON_PRIMARY = 'flex-1 px-4 py-2.5 bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black rounded-lg font-bold uppercase transition-all duration-200 shadow-md active:scale-95 text-xs tracking-wider';
const BUTTON_SECONDARY = 'flex-1 px-4 py-2.5 border border-black dark:border-white text-black dark:text-white rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 font-bold uppercase transition-all duration-200 active:scale-95 text-xs tracking-wider';

export const Clientes = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCliente, setEditingCliente] = useState<Cliente | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [salesDetails, setSalesDetails] = useState<Record<string, DetalleVenta[]>>({});
  const salesDetailsRef = useRef(salesDetails);
  salesDetailsRef.current = salesDetails;

  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<ClienteFormInput>();

  const { data: clientes, isLoading } = useQuery({
    queryKey: ['clientes'],
    queryFn: async () => {
      const res = await api.get<Cliente[]>('/clientes', { params: { page: 0, size: 1000 } });
      return res.data;
    }
  });

  const { data: ventas } = useQuery({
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

  useEffect(() => {
    if (clientes && !clientes.some(c => c.nombre?.toLowerCase() === 'anonimo')) {
      api.post('/clientes', {
        nombre: 'anonimo',
        apellido: 'anonimo',
        telefono: '0',
        nitCi: '0',
        direccion: 'anonimo',
        nivelFidelidadId: 1,
        ubicacionId: 1
      }).then(() => {
        queryClient.invalidateQueries({ queryKey: ['clientes'] });
      }).catch(() => {});
    }
  }, [clientes, queryClient]);

  const getClientStats = (c: Cliente) => {
    if (c.nombre?.toLowerCase() === 'anonimo') {
      return { count: 0, units: 0, nivel: 'bronce' };
    }
    if (!ventas) return { count: 0, units: 0, nivel: 'bronce' };

    const clientName = c.nombreCompleto?.trim().toLowerCase() || `${c.nombre} ${c.apellido}`.trim().toLowerCase();

    const clientSales = ventas.filter(v => {
      const vClient = v.cliente?.trim().toLowerCase() || '';
      return vClient === clientName;
    });

    const count = clientSales.length;
    let units = 0;

    clientSales.forEach(v => {
      const details = salesDetails[v.ventaId] || [];
      details.forEach(d => {
        units += parseFloat(d.cantidad) || 0;
      });
    });

    let nivel = 'bronce';
    if (count >= 12 || units >= 20) {
      nivel = 'platino';
    } else if (count >= 7 || units >= 12) {
      nivel = 'oro';
    } else if (count >= 3 || units >= 5) {
      nivel = 'plata';
    }

    return { count, units, nivel };
  };

  const getNivelId = (nivelStr: string) => {
    switch (nivelStr) {
      case 'platino': return 4;
      case 'oro': return 3;
      case 'plata': return 2;
      default: return 1;
    }
  };

  const filteredClientes = clientes?.filter((c) => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    const fullName = (c.nombreCompleto || `${c.nombre} ${c.apellido}`).toLowerCase();
    return fullName.includes(q);
  });

  const createMutation = useMutation({
    mutationFn: (d: ClienteDTORequest) => api.post('/clientes', d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['clientes'] }); handleCloseModal(); },
    onError: () => alert('error al crear cliente')
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ClienteDTORequest }) => api.put(`/clientes/${id}`, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['clientes'] }); handleCloseModal(); },
    onError: () => alert('error al actualizar cliente')
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/clientes/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['clientes'] }),
    onError: () => alert('error al eliminar cliente')
  });

  const onSubmit = (data: ClienteFormInput) => {
    const fullName = data.nombreYApellido.trim().toLowerCase();
    const firstSpaceIndex = fullName.indexOf(' ');
    let nombre = fullName;
    let apellido = '.';
    if (firstSpaceIndex !== -1) {
      nombre = fullName.substring(0, firstSpaceIndex).trim();
      apellido = fullName.substring(firstSpaceIndex + 1).trim() || '.';
    }

    let currentNivelId = 1;
    if (editingCliente) {
      const stats = getClientStats(editingCliente);
      currentNivelId = getNivelId(stats.nivel);
    }

    const payload: ClienteDTORequest = {
      nombre,
      apellido,
      telefono: data.telefono || '',
      nitCi: data.nitCi || '',
      direccion: '',
      nivelFidelidadId: currentNivelId,
      ubicacionId: 1,
    };

    if (editingCliente) {
      updateMutation.mutate({ id: editingCliente.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleEdit = (c: Cliente) => {
    setEditingCliente(c);
    setValue('nombreYApellido', c.nombreCompleto || `${c.nombre} ${c.apellido}`);
    setValue('telefono', c.telefono);
    setValue('nitCi', c.nitCi);
    setIsModalOpen(true);
  };

  const handleDelete = (c: Cliente) => {
    if (c.nombre?.toLowerCase() === 'anonimo') return alert('el cliente anónimo no puede eliminarse');
    if (confirm('¿eliminar cliente?')) deleteMutation.mutate(c.id);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingCliente(null);
    reset();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-text-primary capitalize">clientes</h1>
        <button
          id="btn-nuevo-cliente"
          onClick={() => setIsModalOpen(true)}
          className="bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-all font-semibold active:scale-95 shadow-sm"
        >
          <Plus size={20} />
          nuevo cliente
        </button>
      </div>

      <div className="bg-bg-secondary p-4 rounded-xl shadow-sm border border-border">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-tertiary" size={18} />
          <input
            id="search-clientes"
            type="text"
            placeholder="buscar por nombre y apellido..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value.toLowerCase())}
            className="w-full pl-10 pr-4 py-2 bg-bg-primary text-text-primary border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent placeholder-text-tertiary text-sm"
          />
        </div>
      </div>

      <div className="bg-bg-secondary rounded-xl shadow-sm border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-text-secondary">
            <thead className="bg-bg-tertiary text-text-primary font-medium border-b border-border">
              <tr>
                <th className="px-6 py-4">Nombre Completo</th>
                <th className="px-6 py-4">NIT/CI</th>
                <th className="px-6 py-4">Teléfono</th>
                <th className="px-6 py-4">Fidelidad</th>
                <th className="px-6 py-4">Productos Comprados</th>
                <th className="px-6 py-4 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr><td colSpan={6} className="text-center py-8 text-text-tertiary">cargando...</td></tr>
              ) : filteredClientes?.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-8 text-text-tertiary">cliente no encontrado</td></tr>
              ) : filteredClientes?.map((c) => {
                const stats = getClientStats(c);
                const isAnon = c.nombre?.toLowerCase() === 'anonimo';
                return (
                  <tr key={c.id} className="hover:bg-bg-tertiary/40 transition-colors">
                    <td className="px-6 py-4 font-medium text-text-primary capitalize">
                      {c.nombreCompleto || `${c.nombre} ${c.apellido}`}
                    </td>
                    <td className="px-6 py-4">{c.nitCi || '—'}</td>
                    <td className="px-6 py-4">{c.telefono || '—'}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${nivelColor[stats.nivel] ?? 'bg-bg-tertiary text-text-secondary'}`}>
                        <Star size={10} className="fill-current" />
                        {stats.nivel}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-semibold">
                      {isAnon ? '—' : `${stats.units} u`}
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        id={`btn-editar-cliente-${c.id}`}
                        onClick={() => handleEdit(c)}
                        className="text-text-tertiary hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                      >
                        <Edit size={18} />
                      </button>
                      {!isAnon && (
                        <button
                          id={`btn-eliminar-cliente-${c.id}`}
                          onClick={() => handleDelete(c)}
                          className="text-text-tertiary hover:text-red-600 dark:hover:text-red-400 transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className={MODAL_OVERLAY}>
          <div className={MODAL_BOX}>
            <div className={MODAL_HEADER}>
              <h3 className="font-bold text-sm uppercase tracking-wider">
                {editingCliente ? 'editar cliente' : 'nuevo cliente'}
              </h3>
              <button onClick={handleCloseModal} className="text-text-tertiary hover:text-text-primary transition-colors">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
              <div>
                <label className={MODAL_LABEL}>nombre y apellido</label>
                <input
                  id="input-nombre-cliente"
                  placeholder="ej. juan perez"
                  {...register('nombreYApellido', { required: 'requerido' })}
                  onChange={(e) => {
                    e.target.value = e.target.value.toLowerCase();
                    register('nombreYApellido').onChange(e);
                  }}
                  className={MODAL_INPUT}
                />
                {errors.nombreYApellido && <span className="text-red-500 text-xs">{errors.nombreYApellido.message}</span>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={MODAL_LABEL}>NIT / CI</label>
                  <input
                    id="input-nitci-cliente"
                    placeholder="ej. 1234567"
                    {...register('nitCi')}
                    className={MODAL_INPUT}
                  />
                </div>
                <div>
                  <label className={MODAL_LABEL}>Celular / Teléfono</label>
                  <input
                    id="input-telefono-cliente"
                    placeholder="ej. 76543210"
                    {...register('telefono')}
                    className={MODAL_INPUT}
                  />
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className={BUTTON_SECONDARY}
                >
                  cancelar
                </button>
                <button
                  type="submit"
                  id="btn-submit-cliente"
                  className={BUTTON_PRIMARY}
                >
                  {editingCliente ? 'actualizar' : 'guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
