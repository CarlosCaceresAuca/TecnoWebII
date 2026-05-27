import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { api } from '../../../compartido/servicios/api';
import type { Proveedor, Ubicacion } from '@aqua/tipos-compartidos';

interface ProveedorForm {
  nombre: string;
  correo: string;
  telefono: string;
  nit: string;
  ubicacionTexto: string;
}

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

export const Proveedores = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProveedor, setEditingProveedor] = useState<Proveedor | null>(null);
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<ProveedorForm>();

  const { data: ubicaciones } = useQuery({
    queryKey: ['ubicaciones'],
    queryFn: async () => {
      const res = await api.get<Ubicacion[]>('/ubicaciones');
      return res.data;
    }
  });

  const { data: proveedores, isLoading } = useQuery({
    queryKey: ['proveedores'],
    queryFn: async () => {
      const res = await api.get<Proveedor[]>('/proveedor', { params: { page: 0, size: 1000 } });
      return res.data;
    }
  });

  const resolveUbicacionId = (textoLibre: string): number => {
    if (!ubicaciones?.length) return 1;
    const match = ubicaciones.find(
      (u) =>
        u.ciudad?.toLowerCase().includes(textoLibre.toLowerCase()) ||
        u.zona?.toLowerCase().includes(textoLibre.toLowerCase()) ||
        u.ubicacion?.toLowerCase().includes(textoLibre.toLowerCase())
    );
    return match?.id ?? ubicaciones[0].id;
  };

  const createMutation = useMutation({
    mutationFn: (d: { nombre: string; correo: string; telefono: string; nit: string; ubicacionId: number }) =>
      api.post('/proveedor', d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['proveedores'] }); handleCloseModal(); },
    onError: () => alert('error al crear proveedor')
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: object }) => api.put(`/proveedor/${id}`, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['proveedores'] }); handleCloseModal(); },
    onError: () => alert('error al actualizar proveedor')
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/proveedor/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['proveedores'] }),
    onError: () => alert('error al eliminar proveedor')
  });

  const onSubmit = (data: ProveedorForm) => {
    const ubicacionId = resolveUbicacionId(data.ubicacionTexto);
    const payload = {
      nombre: data.nombre?.toLowerCase(),
      correo: data.correo?.toLowerCase(),
      telefono: data.telefono,
      nit: data.nit,
      ubicacionId,
    };
    if (editingProveedor) {
      updateMutation.mutate({ id: editingProveedor.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleEdit = (p: Proveedor) => {
    setEditingProveedor(p);
    setValue('nombre', p.nombre);
    setValue('nit', p.nit);
    setValue('telefono', p.telefono);
    setValue('correo', p.correo);
    setValue('ubicacionTexto', p.ubicacion || `${p.ciudad ?? ''} ${p.zona ?? ''}`.trim());
    setIsModalOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm('¿eliminar proveedor?')) deleteMutation.mutate(id);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingProveedor(null);
    reset();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-text-primary capitalize">proveedores</h1>
        <button
          id="btn-nuevo-proveedor"
          onClick={() => setIsModalOpen(true)}
          className="bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-all font-semibold active:scale-95 shadow-sm"
        >
          <Plus size={20} />
          nuevo proveedor
        </button>
      </div>

      <div className="bg-bg-secondary rounded-xl shadow-sm border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-text-secondary">
            <thead className="bg-bg-tertiary text-text-primary font-medium border-b border-border">
              <tr>
                <th className="px-6 py-4">Nombre</th>
                <th className="px-6 py-4">NIT/CI</th>
                <th className="px-6 py-4">Teléfono</th>
                <th className="px-6 py-4">Correo</th>
                <th className="px-6 py-4">Ubicación</th>
                <th className="px-6 py-4 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr><td colSpan={6} className="text-center py-8 text-text-tertiary">cargando...</td></tr>
              ) : proveedores?.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-8 text-text-tertiary">sin resultados</td></tr>
              ) : proveedores?.map((p) => (
                <tr key={p.id} className="hover:bg-bg-tertiary/40 transition-colors">
                  <td className="px-6 py-4 font-medium text-text-primary capitalize">{p.nombre}</td>
                  <td className="px-6 py-4">{p.nit || '—'}</td>
                  <td className="px-6 py-4">{p.telefono || '—'}</td>
                  <td className="px-6 py-4">{p.correo || '—'}</td>
                  <td className="px-6 py-4 capitalize">{p.ubicacion || `${p.ciudad ?? ''} ${p.zona ?? ''}`.trim() || '—'}</td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <button
                      id={`btn-editar-proveedor-${p.id}`}
                      onClick={() => handleEdit(p)}
                      className="text-text-tertiary hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                    >
                      <Edit size={18} />
                    </button>
                    <button
                      id={`btn-eliminar-proveedor-${p.id}`}
                      onClick={() => handleDelete(p.id)}
                      className="text-text-tertiary hover:text-red-600 dark:hover:text-red-400 transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className={MODAL_OVERLAY}>
          <div className={MODAL_BOX}>
            <div className={MODAL_HEADER}>
              <h3 className="font-bold text-sm uppercase tracking-wider">
                {editingProveedor ? 'editar proveedor' : 'nuevo proveedor'}
              </h3>
              <button onClick={handleCloseModal} className="text-text-tertiary hover:text-text-primary transition-colors">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
              <div>
                <label className={MODAL_LABEL}>nombre</label>
                <input
                  id="input-nombre-proveedor"
                  placeholder="ej. distribuidora aroma"
                  {...register('nombre', { required: 'requerido' })}
                  onChange={(e) => {
                    e.target.value = e.target.value.toLowerCase();
                    register('nombre').onChange(e);
                  }}
                  className={MODAL_INPUT}
                />
                {errors.nombre && <span className="text-red-500 text-xs">{errors.nombre.message}</span>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={MODAL_LABEL}>nit / ci</label>
                  <input
                    id="input-nit-proveedor"
                    placeholder="ej. 987654321"
                    {...register('nit')}
                    className={MODAL_INPUT}
                  />
                </div>
                <div>
                  <label className={MODAL_LABEL}>teléfono</label>
                  <input
                    id="input-telefono-proveedor"
                    placeholder="ej. 71234567"
                    {...register('telefono')}
                    className={MODAL_INPUT}
                  />
                </div>
              </div>

              <div>
                <label className={MODAL_LABEL}>correo</label>
                <input
                  id="input-correo-proveedor"
                  type="email"
                  placeholder="ej. contacto@proveedor.com"
                  {...register('correo')}
                  className={MODAL_INPUT}
                />
              </div>

              <div>
                <label className={MODAL_LABEL}>ubicación</label>
                <input
                  id="input-ubicacion-proveedor"
                  {...register('ubicacionTexto')}
                  placeholder="ej: santa cruz, plan 3000"
                  onChange={(e) => {
                    e.target.value = e.target.value.toLowerCase();
                    register('ubicacionTexto').onChange(e);
                  }}
                  className={MODAL_INPUT}
                />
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
                  id="btn-submit-proveedor"
                  className={BUTTON_PRIMARY}
                >
                  {editingProveedor ? 'actualizar' : 'guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
