import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useLocation } from 'react-router-dom';
import { api } from '../../../compartido/servicios/api';
import type { Producto, ProductoDTORequest, Sublote, Lote } from '@aqua/tipos-compartidos';

// Tipo extendido de fila para la tabla (producto + sublote)
interface FilaProducto {
  productoId: string;
  nombre: string;
  tipo: string;
  tipoProductoId: number;
  precio: string;
  descripcion: string;
  descontinuado?: boolean;
  // datos del sublote asociado
  subloteId?: string;
  codigoSublote?: string;
  loteId?: string | number;
  stock?: string;
  fechaVencimiento?: string;
  marca?: string;
}

// Clases para el modal blanco/negro
const MODAL_OVERLAY = 'fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4';
const MODAL_BOX =
  'bg-white dark:bg-black border border-black dark:border-white text-black dark:text-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden';
const MODAL_HEADER =
  'px-6 py-4 border-b border-black dark:border-white flex justify-between items-center';
const MODAL_INPUT =
  'w-full px-3 py-2 bg-white dark:bg-black text-black dark:text-white border border-black dark:border-white rounded-lg focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white placeholder-gray-400 dark:placeholder-gray-600';
const MODAL_SELECT =
  'w-full px-3 py-2 bg-white dark:bg-black text-black dark:text-white border border-black dark:border-white rounded-lg focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white';
const MODAL_LABEL = 'block text-sm font-medium text-black dark:text-white mb-1';

export const Productos = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Producto | null>(null);
  const [searchNombre, setSearchNombre] = useState('');
  const [searchTipos, setSearchTipos] = useState<string[]>([]);
  // Estado para el form de nuevo producto
  const [selectedLoteId, setSelectedLoteId] = useState<string>('');
  const [selectedSubloteId, setSelectedSubloteId] = useState<string>('');
  const [fechaVencimientoAuto, setFechaVencimientoAuto] = useState<string>('');
  const [selectedTipoProductoId, setSelectedTipoProductoId] = useState<string>('');

  const location = useLocation();
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, setValue } = useForm<ProductoDTORequest>();

  // Auto-abrir modal si venimos redirigidos por redirección
  useEffect(() => {
    if (location.state?.openNewProduct) {
      setIsModalOpen(true);
      // Limpiar el estado de navegación para evitar reaperturas accidentales
      window.history.replaceState({}, document.title);
    }
  }, [location]);

  // ── QUERIES ───────────────────────────────────────────────────────────────

  const { data: productos, isLoading } = useQuery({
    queryKey: ['productos', searchNombre, searchTipos],
    queryFn: async () => {
      const tiposIds = await resolverTipoIds(searchTipos);
      const params: Record<string, string | number> = {};
      if (searchNombre) params.nombre = searchNombre.toLowerCase();
      if (tiposIds.length === 1) params.tipoProductoId = tiposIds[0];
      const hasFilters = searchNombre || tiposIds.length === 1;
      const endpoint = hasFilters ? '/productos/buscar' : '/productos';
      if (!hasFilters) { params.page = 0; params.size = 100; }
      const res = await api.get<Producto[]>(endpoint, {
        params: Object.keys(params).length > 0 ? params : undefined
      });
      return res.data;
    }
  });

  const { data: tiposProducto } = useQuery({
    queryKey: ['tiposProducto'],
    queryFn: async () => {
      const res = await api.get('/productos/tipos');
      return res.data as { id: number; nombre: string }[];
    }
  });

  // Todos los sublotes para mostrar en tabla
  const { data: todosSublotes } = useQuery({
    queryKey: ['sublotes-lista'],
    queryFn: async () => {
      const res = await api.get<Sublote[]>('/sublotes');
      return res.data;
    }
  });

  // Lotes para el selector del form
  const { data: lotes } = useQuery({
    queryKey: ['lotes'],
    queryFn: async () => {
      const res = await api.get<Lote[]>('/lotes');
      return res.data;
    }
  });

  // Sublotes filtrados por lote seleccionado (para el form)
  const { data: sublotesDelLote } = useQuery({
    queryKey: ['sublotes-lote', selectedLoteId],
    queryFn: async () => {
      if (!selectedLoteId) return [];
      const res = await api.get<Sublote[]>('/sublotes/buscar', {
        params: { loteId: selectedLoteId }
      });
      return res.data;
    },
    enabled: !!selectedLoteId
  });

  // Auto-rellena fecha de vencimiento cuando se selecciona un sublote
  useEffect(() => {
    if (selectedSubloteId && sublotesDelLote) {
      const sublote = sublotesDelLote.find(s => String(s.id) === selectedSubloteId);
      setFechaVencimientoAuto(sublote?.fechaVencimiento || '');
    } else {
      setFechaVencimientoAuto('');
    }
  }, [selectedSubloteId, sublotesDelLote]);

  // Función auxiliar para resolver IDs de tipo dado los nombres
  const resolverTipoIds = async (nombres: string[]): Promise<number[]> => {
    return nombres.map(Number);
  };

  // ── MUTACIONES ────────────────────────────────────────────────────────────

  const createMutation = useMutation({
    mutationFn: (newProduct: ProductoDTORequest) => api.post('/productos', newProduct),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['productos'] });
      handleCloseModal();
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ProductoDTORequest }) =>
      api.put(`/productos/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['productos'] });
      handleCloseModal();
    }
  });

  const toggleDiscontinueMutation = useMutation({
    mutationFn: async (producto: Producto) => {
      const id = producto.productoId || producto.id;
      if (!id) throw new Error('ID no encontrado');
      const { data: full } = await api.get<Producto>(`/productos/${id}`);
      const data: ProductoDTORequest = {
        nombre: full.nombre,
        precio: parseFloat(full.precio),
        descripcion: full.descripcion,
        tipoProductoId: full.tipoProductoId,
        descontinuado: !full.descontinuado
      };
      return api.put(`/productos/${id}`, data);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['productos'] })
  });

  // ── HANDLERS ──────────────────────────────────────────────────────────────

  const onSubmit = (data: ProductoDTORequest) => {
    const tipoId = selectedTipoProductoId && !isNaN(parseInt(selectedTipoProductoId))
      ? parseInt(selectedTipoProductoId)
      : undefined;
    const payload = { ...data, tipoProductoId: tipoId };
    if (editingProduct) {
      const id = editingProduct.productoId || editingProduct.id;
      if (id) updateMutation.mutate({ id: id.toString(), data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleEdit = async (producto: Producto) => {
    const id = producto.productoId || producto.id;
    if (!id) return;
    try {
      const { data: full } = await api.get<Producto>(`/productos/${id}`);
      setEditingProduct(full);
      setValue('nombre', full.nombre);
      setValue('precio', parseFloat(full.precio));
      setValue('descripcion', full.descripcion);
      setValue('tipoProductoId', full.tipoProductoId || undefined);
      setSelectedTipoProductoId(full.tipoProductoId ? String(full.tipoProductoId) : '');
      setIsModalOpen(true);
    } catch {
      alert('No se pudieron cargar los detalles del producto.');
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
    setSelectedLoteId('');
    setSelectedSubloteId('');
    setFechaVencimientoAuto('');
    setSelectedTipoProductoId('');
    reset();
  };

  const toggleTipo = (valor: string) => {
    setSearchTipos(prev =>
      prev.includes(valor) ? prev.filter(v => v !== valor) : [...prev, valor]
    );
  };

  // ── CONSTRUCCIÓN DE FILAS ─────────────────────────────────────────────────
  // Expandir: un producto puede aparecer en varias filas (una por sublote)
  const filas: FilaProducto[] = [];
  if (productos) {
    for (const p of productos) {
      const pid = String(p.productoId || p.id || '');
      const sublotesDelProducto = todosSublotes?.filter(
        s => s.producto?.toLowerCase() === p.nombre?.toLowerCase()
      ) || [];

      if (sublotesDelProducto.length === 0) {
        // Sin sublotes → una fila vacía
        filas.push({
          productoId: pid,
          nombre: p.nombre,
          tipo: p.tipoProducto,
          tipoProductoId: p.tipoProductoId,
          precio: p.precio,
          descripcion: p.descripcion,
          descontinuado: p.descontinuado,
        });
      } else {
        for (const s of sublotesDelProducto) {
          filas.push({
            productoId: pid,
            nombre: p.nombre,
            tipo: p.tipoProducto,
            tipoProductoId: p.tipoProductoId,
            precio: p.precio,
            descripcion: p.descripcion,
            descontinuado: p.descontinuado,
            subloteId: String(s.id),
            codigoSublote: s.codigoSublote,
            loteId: s.loteId,
            stock: s.cantidadActual,
            fechaVencimiento: s.fechaVencimiento,
            marca: s.marca,
          });
        }
      }
    }
  }

  const filasFiltradas = searchTipos.length > 0
    ? filas.filter(f => searchTipos.includes(String(f.tipoProductoId)))
    : filas;

  const noResultados = !isLoading && filasFiltradas.length === 0;

  // ── RENDER ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-text-primary">Productos</h1>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-primary-500 hover:bg-primary-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
        >
          <Plus size={20} />
          Nuevo Producto
        </button>
      </div>

      {/* Filtros */}
      <div className="bg-bg-secondary rounded-xl shadow-sm border border-border p-4 space-y-4">
        {/* Búsqueda por nombre */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">nombre</label>
          <input
            type="text"
            placeholder="buscar por nombre..."
            value={searchNombre}
            onChange={e => setSearchNombre(e.target.value.toLowerCase())}
            className="w-full px-3 py-2 bg-bg-primary text-text-primary border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 placeholder-text-tertiary"
          />
        </div>

        {/* Tipo de producto — checkboxes */}
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-2">tipo de producto</label>
          <div className="flex flex-wrap gap-4">
            {tiposProducto?.map(tipo => (
              <label key={tipo.id} className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={searchTipos.includes(String(tipo.id))}
                  onChange={() => toggleTipo(String(tipo.id))}
                  className="w-4 h-4 rounded border-border text-primary-600 focus:ring-primary-500 bg-bg-primary"
                />
                <span className="text-sm text-text-primary">{tipo.nombre}</span>
              </label>
            ))}
            {searchTipos.length > 0 && (
              <button
                onClick={() => setSearchTipos([])}
                className="text-xs text-text-tertiary hover:text-text-primary underline ml-2"
              >
                limpiar
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-bg-secondary rounded-xl shadow-sm border border-border overflow-hidden">
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-left text-sm text-text-secondary">
            <thead className="bg-bg-tertiary text-text-primary font-medium sticky top-0">
              <tr>
                <th className="px-4 py-4">nombre</th>
                <th className="px-4 py-4">tipo</th>
                <th className="px-4 py-4">precio</th>
                <th className="px-4 py-4">stock</th>
                <th className="px-4 py-4">lote</th>
                <th className="px-4 py-4">sublote</th>
                <th className="px-4 py-4">fecha vencimiento</th>
                <th className="px-4 py-4">marca</th>
                <th className="px-4 py-4">descripción</th>
                <th className="px-4 py-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-light">
              {isLoading ? (
                <tr>
                  <td colSpan={10} className="text-center py-8 text-text-secondary">
                    cargando...
                  </td>
                </tr>
              ) : noResultados ? (
                <tr>
                  <td colSpan={10} className="text-center py-8 text-text-tertiary">
                    producto no encontrado
                  </td>
                </tr>
              ) : (
                filasFiltradas.map((fila, idx) => (
                  <tr
                    key={`${fila.productoId}-${fila.subloteId || idx}`}
                    className={`hover:bg-bg-tertiary transition-colors ${
                      fila.descontinuado ? 'opacity-60' : ''
                    }`}
                  >
                    <td className="px-4 py-3 font-medium text-text-primary">
                      {fila.nombre}
                      {fila.descontinuado && (
                        <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
                          descontinuado
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 whitespace-nowrap">
                        {fila.tipo}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-text-primary">{fila.precio} Bs</td>
                    <td className="px-4 py-3">
                      {fila.stock !== undefined ? (
                        <span className={`font-semibold ${
                          parseFloat(fila.stock) <= 20
                            ? 'text-rose-500 dark:text-rose-400'
                            : 'text-text-primary'
                        }`}>
                          {fila.stock}
                        </span>
                      ) : (
                        <span className="text-text-tertiary">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-text-secondary">
                      {fila.loteId ? `lote #${fila.loteId}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-text-secondary">
                      {fila.codigoSublote || '—'}
                    </td>
                    <td className="px-4 py-3 text-text-secondary">
                      {fila.fechaVencimiento || '—'}
                    </td>
                    <td className="px-4 py-3 text-text-secondary">
                      {fila.marca || '—'}
                    </td>
                    <td className="px-4 py-3 max-w-[160px] truncate text-text-secondary">
                      {fila.descripcion}
                    </td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      {/* Solo muestra botones en la primera fila del producto */}
                      {(idx === 0 || filas[idx - 1]?.productoId !== fila.productoId) && (
                        <>
                          <button
                            onClick={() =>
                              handleEdit({
                                productoId: fila.productoId,
                                nombre: fila.nombre,
                                precio: fila.precio,
                                descripcion: fila.descripcion,
                                tipoProducto: fila.tipo,
                                tipoProductoId: fila.tipoProductoId,
                                descontinuado: fila.descontinuado,
                              })
                            }
                            className="text-text-tertiary hover:text-primary-600 transition-colors"
                            title="editar"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => {
                              const producto = {
                                productoId: fila.productoId,
                                nombre: fila.nombre,
                                precio: fila.precio,
                                descripcion: fila.descripcion,
                                tipoProducto: fila.tipo,
                                tipoProductoId: fila.tipoProductoId,
                                descontinuado: fila.descontinuado,
                              };
                              if (
                                confirm(
                                  fila.descontinuado
                                    ? '¿reactivar producto?'
                                    : '¿descontinuar producto?'
                                )
                              ) {
                                toggleDiscontinueMutation.mutate(producto);
                              }
                            }}
                            className={`${
                              fila.descontinuado
                                ? 'text-green-500 hover:text-green-600'
                                : 'text-red-400 hover:text-red-600'
                            } transition-colors`}
                            title={fila.descontinuado ? 'reactivar' : 'descontinuar'}
                          >
                            <Trash2 size={16} />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── MODAL Nuevo / Editar Producto ───────────────────────────────── */}
      {isModalOpen && (
        <div className={MODAL_OVERLAY}>
          <div className={MODAL_BOX}>
            {/* Header */}
            <div className={MODAL_HEADER}>
              <h3 className="font-semibold text-black dark:text-white">
                {editingProduct ? 'editar producto' : 'nuevo producto'}
              </h3>
              <button
                onClick={handleCloseModal}
                className="text-black dark:text-white hover:opacity-70"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
              {/* Bloque 1 + 2: Nombre y Precio en la misma fila */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={MODAL_LABEL}>nombre</label>
                  <input
                    {...register('nombre', { required: true })}
                    placeholder="nombre del producto"
                    className={MODAL_INPUT}
                    onChange={e => setValue('nombre', e.target.value.toLowerCase())}
                  />
                </div>
                <div>
                  <label className={MODAL_LABEL}>precio (Bs)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    {...register('precio', { required: true, min: 0 })}
                    placeholder="0.00"
                    className={MODAL_INPUT}
                  />
                </div>
              </div>

              {/* Bloque 3: Tipo de Producto — radio buttons */}
              <div>
                <label className={MODAL_LABEL}>tipo de producto</label>
                <div className="flex flex-wrap gap-6 mt-1">
                  {tiposProducto?.map(tipo => (
                    <label key={tipo.id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="tipoProductoCheckbox"
                        checked={selectedTipoProductoId === String(tipo.id)}
                        onChange={() => {
                          setSelectedTipoProductoId(String(tipo.id));
                          setValue('tipoProductoId', tipo.id);
                        }}
                        className="w-4 h-4 accent-black dark:accent-white"
                      />
                      <span className="text-sm text-black dark:text-white">{tipo.nombre}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Bloque 5 + 6: Lote y Sublote en la misma fila */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={MODAL_LABEL}>lote</label>
                  <select
                    value={selectedLoteId}
                    onChange={e => {
                      setSelectedLoteId(e.target.value);
                      setSelectedSubloteId('');
                      setFechaVencimientoAuto('');
                    }}
                    className={MODAL_SELECT}
                  >
                    <option value="">seleccionar lote...</option>
                    {lotes?.map(lote => (
                      <option key={lote.id} value={String(lote.id)}>
                        lote #{lote.id} — compra #{lote.compraId}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={MODAL_LABEL}>sublote</label>
                  <select
                    value={selectedSubloteId}
                    onChange={e => setSelectedSubloteId(e.target.value)}
                    disabled={!selectedLoteId}
                    className={`${MODAL_SELECT} disabled:opacity-50`}
                  >
                    <option value="">seleccionar sublote...</option>
                    {sublotesDelLote?.map(s => (
                      <option key={s.id} value={String(s.id)}>
                        {s.codigoSublote} — {s.marca || 'sin marca'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Bloque 7: Fecha de vencimiento (auto desde sublote) */}
              <div>
                <label className={MODAL_LABEL}>fecha de vencimiento</label>
                <input
                  type="text"
                  readOnly
                  value={fechaVencimientoAuto || '—'}
                  className={`${MODAL_INPUT} bg-gray-50 dark:bg-gray-900 cursor-not-allowed`}
                  placeholder="se rellena al seleccionar un sublote"
                />
              </div>

              {/* Bloque 4: Descripción */}
              <div>
                <label className={MODAL_LABEL}>descripción</label>
                <textarea
                  {...register('descripcion')}
                  rows={3}
                  placeholder="descripción del producto"
                  className={MODAL_INPUT}
                />
              </div>

              {/* Botones */}
              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="flex-1 px-4 py-2 border border-black dark:border-white text-black dark:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-gray-900 font-medium transition-colors"
                >
                  cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-black dark:bg-white text-white dark:text-black rounded-lg hover:opacity-80 font-medium transition-colors"
                >
                  guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
