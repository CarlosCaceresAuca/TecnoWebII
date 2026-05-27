import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, X, ChevronDown, ChevronUp } from 'lucide-react';
import { useForm, useFieldArray, type SubmitHandler } from 'react-hook-form';

import { api } from '../../../compartido/servicios/api';
import type { Compra, Proveedor, Producto, Sublote } from '@aqua/tipos-compartidos';

interface DetalleFormInput {
  productoId: number | string;
  costoSublote: number;
  cantidadSublotes: number;
  cantidadProductos: number;
  marca: string;
  vencimiento?: string;
}

interface CompraFormInput {
  proveedorId: number | string;
  detalles: DetalleFormInput[];
}

const MODAL_OVERLAY = 'fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm';
const MODAL_BOX =
  'bg-white dark:bg-black border border-black dark:border-white text-black dark:text-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col transition-all duration-300 transform scale-100';
const MODAL_HEADER =
  'px-6 py-4 border-b border-black dark:border-white flex justify-between items-center bg-white dark:bg-black text-black dark:text-white';
const MODAL_INPUT =
  'w-full px-3 py-2 bg-white dark:bg-zinc-950 text-black dark:text-white border border-black dark:border-white rounded-lg focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white placeholder-gray-400 dark:placeholder-zinc-700 text-sm transition-all';
const MODAL_SELECT =
  'w-full px-3 py-2 bg-white dark:bg-zinc-950 text-black dark:text-white border border-black dark:border-white rounded-lg focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white text-sm transition-all';
const MODAL_LABEL = 'block text-xs font-bold text-black dark:text-white mb-1 uppercase tracking-wider';
const BUTTON_PRIMARY = 'px-4 py-2.5 bg-black hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-black rounded-lg font-bold uppercase transition-all duration-200 shadow-md active:scale-95 text-xs tracking-wider';
const BUTTON_SECONDARY = 'px-4 py-2.5 border border-black dark:border-white text-black dark:text-white rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 font-bold uppercase transition-all duration-200 active:scale-95 text-xs tracking-wider';

const statusBadge: Record<string, string> = {
  Completo: 'bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-300 border border-green-300 dark:border-green-850',
  Medio: 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-300 dark:border-amber-800',
  Vacio: 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-300 dark:border-rose-850',
};

export const Compras = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [productoStocks, setProductoStocks] = useState<Record<string, number>>({});
  const [expandedCompraIds, setExpandedCompraIds] = useState<string[]>([]);
  
  const [searchProveedorId, setSearchProveedorId] = useState('');
  const [periodo, setPeriodo] = useState<'dia' | 'semana' | 'mes' | null>(null);

  const [productSearchQueries, setProductSearchQueries] = useState<string[]>([]);
  const [activeDropdownIndex, setActiveDropdownIndex] = useState<number | null>(null);

  const queryClient = useQueryClient();

  const { register, control, handleSubmit, reset, formState: { errors }, watch, setValue } = useForm<CompraFormInput>({
    defaultValues: {
      proveedorId: '' as unknown as number,
      detalles: [{ productoId: '' as unknown as number, costoSublote: 0, cantidadSublotes: 1, cantidadProductos: 1, marca: '', vencimiento: '' }]
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "detalles"
  });

  const { data: compras, isLoading } = useQuery({
    queryKey: ['compras'],
    queryFn: async () => {
      const res = await api.get<Compra[]>('/compras', { params: { page: 0, size: 1000 } });
      return res.data;
    }
  });

  const { data: proveedores } = useQuery({
    queryKey: ['proveedores'],
    queryFn: async () => {
      const res = await api.get<Proveedor[]>('/proveedor');
      return res.data;
    }
  });

  const { data: productos } = useQuery({
    queryKey: ['productos'],
    queryFn: async () => {
      const res = await api.get<Producto[]>('/productos', { params: { page: 0, size: 100 } });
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

  const { data: allSublotes } = useQuery({
    queryKey: ['allSublotes'],
    queryFn: async () => {
      const res = await api.get<any[]>('/sublotes', { params: { page: 0, size: 1000 } });
      return res.data;
    }
  });

  useEffect(() => {
    if (!productos) return;
    const loadAllProductStocks = async () => {
      const stocksPromises = productos.map(async (producto) => {
        const productoId = (producto.productoId || producto.id)?.toString() || '';
        if (!productoId) return null;
        try {
          const res = await api.get<Sublote[]>(`/productos/${productoId}/sublotes`);
          const stock = res.data.reduce((total, sublote) => {
            return total + parseFloat(sublote.cantidadActual || '0');
          }, 0);
          return { productoId, stock };
        } catch (error) {
          console.error(`Error stock for product ${productoId}:`, error);
          return { productoId, stock: 0 };
        }
      });
      const stocksResults = await Promise.all(stocksPromises);
      const stocksMap: Record<string, number> = {};
      stocksResults.forEach(result => {
        if (result) {
          stocksMap[result.productoId] = result.stock;
        }
      });
      setProductoStocks(stocksMap);
    };
    loadAllProductStocks();
  }, [productos]);

  const createMutation = useMutation({
    mutationFn: (newCompra: any) => api.post('/compras', newCompra),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compras'] });
      queryClient.invalidateQueries({ queryKey: ['allSublotes'] });
      handleCloseModal();
    },
    onError: (error: any) => {
      console.error('Error al crear compra:', error);
      const serverMessage = error.response?.data?.message || error.response?.data?.error || error.message;
      alert(`Error al crear la compra: ${serverMessage}`);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/compras/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compras'] });
      queryClient.invalidateQueries({ queryKey: ['allSublotes'] });
    },
    onError: (error) => {
      console.error('Error al eliminar compra:', error);
      alert('Error al eliminar compra');
    }
  });

  const onSubmit: SubmitHandler<CompraFormInput> = async (data) => {
    try {
      const updatedDetalles = [...data.detalles];
      
      for (let index = 0; index < updatedDetalles.length; index++) {
        const d = updatedDetalles[index];
        const typedName = (productSearchQueries[index] || '').trim().toLowerCase();
        
        if (!typedName) {
          alert(`Por favor especifique un producto para la fila ${index + 1}`);
          return;
        }
        
        // Try to find if product already exists (case-insensitive)
        const existingProduct = productos?.find(p => p.nombre.trim().toLowerCase() === typedName);
        
        let finalProductoId: number;
        
        if (existingProduct) {
          finalProductoId = Number(existingProduct.productoId || existingProduct.id);
        } else {
          // New product! Register it in the background!
          const costUnit = Number(d.costoSublote) / Number(d.cantidadProductos);
          const defaultPrice = costUnit > 0 ? Number((costUnit * 1.3).toFixed(2)) : 50.0;
          
          // Fetch first type product ID if available, otherwise default to 1
          const defaultTipoId = (tiposProducto && tiposProducto.length > 0) ? tiposProducto[0].id : 1;
          
          const newProductPayload = {
            nombre: typedName,
            precio: defaultPrice,
            descripcion: "producto registrado automáticamente en compra",
            tipoProductoId: defaultTipoId,
            descontinuado: false
          };
          
          try {
            const res = await api.post('/productos', newProductPayload);
            const createdProduct = res.data;
            finalProductoId = Number(createdProduct.productoId || createdProduct.id);
            
            // Refresh products in react-query cache so it shows up in UI
            await queryClient.invalidateQueries({ queryKey: ['productos'] });
          } catch (error) {
            console.error("Error creating new product in background:", error);
            alert(`Error al registrar el producto nuevo "${typedName}" en segundo plano`);
            return;
          }
        }
        
        d.productoId = finalProductoId;
      }

      // Refetch products list to ensure local React state is up to date
      await queryClient.refetchQueries({ queryKey: ['productos'] });

      const formattedData = {
        proveedorId: Number(data.proveedorId),
        detalles: updatedDetalles.map((d) => {
          const qty = Number(d.cantidadSublotes) * Number(d.cantidadProductos);
          const costUnit = Number(d.costoSublote) / Number(d.cantidadProductos);
          return {
            productoId: Number(d.productoId),
            costoUnitario: costUnit,
            cantidad: qty,
            descuento: 0,
            vencimiento: d.vencimiento || null,
            marca: (d.marca || '').trim().toLowerCase()
          };
        })
      };

      if (formattedData.proveedorId <= 0 || isNaN(formattedData.proveedorId)) {
        alert("ID de proveedor inválido");
        return;
      }

      const productosInvalidos = formattedData.detalles.filter(d => d.productoId <= 0 || isNaN(d.productoId));
      if (productosInvalidos.length > 0) {
        alert("Hay productos seleccionados inválidos");
        return;
      }

      createMutation.mutate(formattedData);
    } catch (e) {
      console.error("Error formateando datos:", e);
      alert("Error preparando los datos para el envío");
    }
  };

  const handleDelete = (id: string) => {
    if (confirm('¿Estás seguro de eliminar esta compra?')) {
      deleteMutation.mutate(id);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setProductSearchQueries([]);
    reset({
      proveedorId: '' as unknown as number,
      detalles: [{ productoId: '' as unknown as number, costoSublote: 0, cantidadSublotes: 1, cantidadProductos: 1, marca: '', vencimiento: '' }]
    });
  };

  const toggleExpandCompra = (compraId: string) => {
    if (expandedCompraIds.includes(compraId)) {
      setExpandedCompraIds(prev => prev.filter(id => id !== compraId));
    } else {
      setExpandedCompraIds(prev => [...prev, compraId]);
    }
  };

  const getLoteStatus = (loteId: number) => {
    if (!allSublotes) return 'Medio';
    const sublotes = allSublotes.filter(sl => sl.loteId === loteId);
    if (sublotes.length === 0) return 'Vacio';
    
    const allIntact = sublotes.every(sl => parseFloat(sl.cantidadActual) === parseFloat(sl.cantidadInicial));
    const allZero = sublotes.every(sl => parseFloat(sl.cantidadActual) === 0);
    
    if (allIntact) return 'Completo';
    if (allZero) return 'Vacio';
    return 'Medio';
  };

  const comprasFiltradas = compras?.filter(compra => {
    if (searchProveedorId && proveedores) {
      const provObj = proveedores.find(p => String(p.id) === searchProveedorId);
      if (provObj && compra.proveedor !== provObj.nombre) {
        return false;
      }
    }
    if (periodo) {
      const fechaCompra = new Date(compra.fecha.replace(' ', 'T'));
      const hoy = new Date();
      if (periodo === 'dia') {
        const esMismoDia = fechaCompra.getFullYear() === hoy.getFullYear() &&
                           fechaCompra.getMonth() === hoy.getMonth() &&
                           fechaCompra.getDate() === hoy.getDate();
        if (!esMismoDia) return false;
      } else if (periodo === 'semana') {
        const diffTime = Math.abs(hoy.getTime() - fechaCompra.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays > 7) return false;
      } else if (periodo === 'mes') {
        const esMismoMes = fechaCompra.getFullYear() === hoy.getFullYear() &&
                           fechaCompra.getMonth() === hoy.getMonth();
        if (!esMismoMes) return false;
      }
    }
    return true;
  }) || [];

  const watchedDetalles = watch('detalles') || [];
  const calculatedTotal = watchedDetalles.reduce((acc, curr) => {
    const costSub = Number(curr.costoSublote) || 0;
    const qtySub = Number(curr.cantidadSublotes) || 0;
    return acc + (costSub * qtySub);
  }, 0);

  const renderDesglose = (compra: Compra) => {
    if (!allSublotes) {
      return <div className="p-4 text-xs text-text-tertiary">cargando sublotes...</div>;
    }
    const sublotes = allSublotes.filter(sl => sl.loteId === compra.loteId);
    if (sublotes.length === 0) {
      return <div className="p-4 text-xs text-text-tertiary italic">no hay sublotes registrados para este lote.</div>;
    }
    
    const totalLoteCost = sublotes.reduce((acc, curr) => {
      return acc + (parseFloat(curr.costoUnitario) * parseFloat(curr.cantidadInicial));
    }, 0);

    return (
      <div className="p-4 bg-bg-tertiary/30 rounded-lg border border-border mt-2 space-y-3">
        <div className="flex justify-between items-center border-b border-border pb-2">
          <h4 className="font-bold text-xs text-text-primary uppercase tracking-wider">Desglose de Sublotes (Lote #{compra.loteId})</h4>
          <span className="text-xs font-bold text-primary-600 dark:text-primary-400">
            Costo del Lote: {totalLoteCost.toFixed(2)} Bs
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-text-secondary">
            <thead>
              <tr className="text-text-tertiary border-b border-border/50">
                <th className="pb-2">Código</th>
                <th className="pb-2">Producto</th>
                <th className="pb-2">Marca</th>
                <th className="pb-2">Cant. Inicial</th>
                <th className="pb-2">Cant. Actual</th>
                <th className="pb-2">Vencimiento</th>
                <th className="pb-2">Costo Unit.</th>
              </tr>
            </thead>
            <tbody>
              {sublotes.map((sl) => (
                <tr key={sl.id} className="border-b border-border/20 last:border-0 hover:bg-bg-tertiary/50 transition-colors">
                  <td className="py-2 font-mono text-text-primary">{sl.codigoSublote}</td>
                  <td className="py-2 capitalize">{sl.producto}</td>
                  <td className="py-2 capitalize">{sl.marca || '—'}</td>
                  <td className="py-2">{sl.cantidadInicial} u</td>
                  <td className="py-2 font-bold text-text-primary">{sl.cantidadActual} u</td>
                  <td className="py-2">{sl.fechaVencimiento}</td>
                  <td className="py-2 font-bold">{parseFloat(sl.costoUnitario).toFixed(2)} Bs</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-text-primary capitalize">Compras de Lotes</h1>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-primary-600 hover:bg-primary-700 dark:bg-primary-500 dark:hover:bg-primary-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-all font-semibold active:scale-95 shadow-sm"
        >
          <Plus size={20} />
          Nueva Compra
        </button>
      </div>
      <div className="bg-bg-secondary rounded-xl shadow-sm border border-border p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1">Proveedor</label>
            <select
              value={searchProveedorId}
              onChange={(e) => setSearchProveedorId(e.target.value)}
              className="w-full px-3 py-2 bg-bg-primary text-text-primary border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
            >
              <option value="">Todos los proveedores</option>
              {proveedores?.map((proveedor) => (
                <option key={proveedor.id} value={proveedor.id}>
                  {proveedor.nombre}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-2">Filtrar por período</label>
            <div className="flex flex-wrap gap-4 mt-2">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={periodo === 'dia'}
                  onChange={() => setPeriodo(periodo === 'dia' ? null : 'dia')}
                  className="w-4 h-4 rounded border-border text-primary-600 focus:ring-primary-500 bg-bg-primary"
                />
                <span className="text-sm text-text-primary">Día</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={periodo === 'semana'}
                  onChange={() => setPeriodo(periodo === 'semana' ? null : 'semana')}
                  className="w-4 h-4 rounded border-border text-primary-600 focus:ring-primary-500 bg-bg-primary"
                />
                <span className="text-sm text-text-primary">Semana</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={periodo === 'mes'}
                  onChange={() => setPeriodo(periodo === 'mes' ? null : 'mes')}
                  className="w-4 h-4 rounded border-border text-primary-600 focus:ring-primary-500 bg-bg-primary"
                />
                <span className="text-sm text-text-primary">Mes</span>
              </label>
              {periodo && (
                <button
                  onClick={() => setPeriodo(null)}
                  className="text-xs text-text-tertiary hover:text-text-primary underline ml-2"
                >
                  limpiar
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="bg-bg-secondary rounded-xl shadow-sm border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-text-secondary">
            <thead className="bg-bg-tertiary text-text-primary font-medium border-b border-border">
              <tr>
                <th className="px-6 py-4 w-12"></th>
                <th className="px-6 py-4">ID</th>
                <th className="px-6 py-4">Proveedor</th>
                <th className="px-6 py-4">Fecha</th>
                <th className="px-6 py-4">Costo Neto</th>
                <th className="px-6 py-4">Lote ID</th>
                <th className="px-6 py-4">Estado Lote</th>
                <th className="px-6 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr><td colSpan={8} className="text-center py-8">Cargando...</td></tr>
              ) : comprasFiltradas.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-8 text-text-tertiary">No se encontraron compras</td></tr>
              ) : comprasFiltradas.map((compra) => {
                const isExpanded = expandedCompraIds.includes(compra.id);
                const status = getLoteStatus(compra.loteId);
                return (
                  <>
                    <tr key={compra.id} className="hover:bg-bg-tertiary/20 transition-colors border-b border-border/50">
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => toggleExpandCompra(compra.id)}
                          className="text-text-tertiary hover:text-text-primary transition-colors focus:outline-none"
                        >
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </button>
                      </td>
                      <td className="px-6 py-4 font-bold text-primary-600 dark:text-primary-400">#{compra.id}</td>
                      <td className="px-6 py-4 capitalize">{compra.proveedor}</td>
                      <td className="px-6 py-4">{compra.fecha}</td>
                      <td className="px-6 py-4 font-bold text-text-primary">{compra.costoNeto}</td>
                      <td className="px-6 py-4">Lote #{compra.loteId}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${statusBadge[status] || 'bg-bg-tertiary'}`}>
                          {status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button
                          onClick={() => handleDelete(compra.id)}
                          className="text-text-tertiary hover:text-red-600 dark:hover:text-red-400 transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr key={`${compra.id}-detail`}>
                        <td colSpan={8} className="px-6 py-2 bg-bg-tertiary/10">
                          {renderDesglose(compra)}
                        </td>
                      </tr>
                    )}
                  </>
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
              <h3 className="font-bold text-sm uppercase tracking-wider">Registrar Nueva Compra</h3>
              <button onClick={handleCloseModal} className="text-text-tertiary hover:text-text-primary transition-colors">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="flex-1 overflow-y-auto p-6 space-y-6">
              <div>
                <label className={MODAL_LABEL}>Proveedor</label>
                <select
                  {...register('proveedorId', {
                    required: 'Seleccione un proveedor',
                    validate: (value) => Number(value) > 0 || 'Proveedor inválido'
                  })}
                  className={MODAL_SELECT}
                >
                  <option value="">Seleccione un proveedor...</option>
                  {proveedores?.map((p, idx) => (
                    <option key={p.id || idx} value={p.id}>{p.nombre} - NIT {p.nit}</option>
                  ))}
                </select>
                {errors.proveedorId && <span className="text-red-500 text-xs font-bold">{errors.proveedorId.message}</span>}
              </div>

              <div className="border-t border-border pt-4">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-text-primary">Detalles de la Compra</h4>
                  <button
                    type="button"
                    onClick={() => {
                      append({ productoId: '', costoSublote: 0, cantidadSublotes: 1, cantidadProductos: 1, marca: '', vencimiento: '' });
                      setProductSearchQueries(prev => [...prev, '']);
                    }}
                    className="text-xs text-primary-600 dark:text-primary-400 hover:underline font-bold flex items-center gap-1 uppercase tracking-wider"
                  >
                    <Plus size={16} /> Agregar Producto
                  </button>
                </div>

                <div className="space-y-4">
                  {fields.map((field, index) => {
                    const query = productSearchQueries[index] || '';
                    const filteredProductos = productos?.filter(p => 
                      p.nombre.toLowerCase().includes(query.toLowerCase())
                    ) || [];
                    const noProductFound = query.trim() !== '' && filteredProductos.length === 0;

                    return (
                      <div key={field.id} className="p-4 bg-bg-tertiary/20 rounded-lg border border-border relative">
                        <button
                          type="button"
                          onClick={() => {
                            remove(index);
                            setProductSearchQueries(prev => prev.filter((_, idx) => idx !== index));
                          }}
                          className="absolute top-2 right-2 text-text-tertiary hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                          <div className="relative lg:col-span-2">
                            <label className={MODAL_LABEL}>Producto</label>
                            <input
                              type="text"
                              placeholder="buscar producto por nombre..."
                              value={productSearchQueries[index] || ''}
                              onChange={(e) => {
                                const val = e.target.value.toLowerCase();
                                setProductSearchQueries(prev => {
                                  const copy = [...prev];
                                  copy[index] = val;
                                  return copy;
                                });
                                setActiveDropdownIndex(index);
                                setValue(`detalles.${index}.productoId`, '');
                              }}
                              onFocus={() => setActiveDropdownIndex(index)}
                              onBlur={() => setTimeout(() => setActiveDropdownIndex(null), 200)}
                              className={MODAL_INPUT}
                            />
                            {activeDropdownIndex === index && (
                              <div className="absolute z-50 w-full mt-1 max-h-40 overflow-y-auto bg-white dark:bg-zinc-950 border border-border rounded-lg shadow-lg">
                                {filteredProductos.length > 0 ? (
                                  filteredProductos.map((p) => (
                                    <button
                                      key={p.productoId || p.id}
                                      type="button"
                                      onClick={() => {
                                        const pid = Number(p.productoId || p.id || 0);
                                        setValue(`detalles.${index}.productoId`, pid);
                                        setProductSearchQueries(prev => {
                                          const copy = [...prev];
                                          copy[index] = p.nombre.toLowerCase();
                                          return copy;
                                        });
                                        setActiveDropdownIndex(null);
                                      }}
                                      className="w-full text-left px-4 py-2 hover:bg-bg-tertiary text-text-primary text-xs transition-colors"
                                    >
                                      {p.nombre} {(() => { const pid = String(p.productoId || p.id || ''); return productoStocks[pid] !== undefined ? `(Stock: ${productoStocks[pid]})` : ''; })()}
                                    </button>
                                  ))
                                ) : (
                                  <div className="px-4 py-2 text-xs text-text-tertiary">
                                    Ningún producto coincide
                                  </div>
                                )}
                              </div>
                            )}
                            {noProductFound && (
                              <div className="mt-1 text-xs text-amber-600 dark:text-amber-400 font-semibold">
                                ✦ Producto nuevo — se registrará automáticamente al guardar la compra.
                              </div>
                            )}
                          </div>

                          <div>
                            <label className={MODAL_LABEL}>Costo Sublote</label>
                            <input
                              type="number"
                              step="0.01"
                              {...register(`detalles.${index}.costoSublote`, { required: true, min: 0.01 })}
                              className={MODAL_INPUT}
                            />
                          </div>

                          <div>
                            <label className={MODAL_LABEL}>Cant. Sublotes</label>
                            <input
                              type="number"
                              step="1"
                              {...register(`detalles.${index}.cantidadSublotes`, { required: true, min: 1 })}
                              className={MODAL_INPUT}
                            />
                          </div>

                          <div>
                            <label className={MODAL_LABEL}>Cant. Productos</label>
                            <input
                              type="number"
                              step="1"
                              {...register(`detalles.${index}.cantidadProductos`, { required: true, min: 1 })}
                              className={MODAL_INPUT}
                            />
                          </div>

                          <div className="lg:col-span-2">
                            <label className={MODAL_LABEL}>Marca</label>
                            <input
                              type="text"
                              placeholder="ej. aroma"
                              {...register(`detalles.${index}.marca`)}
                              onChange={(e) => {
                                const val = e.target.value.toLowerCase();
                                setValue(`detalles.${index}.marca`, val);
                              }}
                              className={MODAL_INPUT}
                            />
                          </div>

                          <div className="lg:col-span-3">
                            <label className={MODAL_LABEL}>Fecha de Vencimiento</label>
                            <input
                              type="date"
                              {...register(`detalles.${index}.vencimiento`)}
                              className={MODAL_INPUT}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </form>

            <div className="px-6 py-4 border-t border-border flex justify-between items-center bg-bg-tertiary">
              <div className="text-sm font-bold text-text-primary uppercase tracking-wider">
                Costo Total del Lote: <span className="text-primary-600 dark:text-primary-400">{calculatedTotal.toFixed(2)} Bs</span>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className={BUTTON_SECONDARY}
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSubmit(onSubmit)}
                  disabled={createMutation.isPending}
                  className={`${BUTTON_PRIMARY} disabled:opacity-60 disabled:cursor-not-allowed`}
                >
                  {createMutation.isPending ? 'Guardando...' : 'Registrar Compra'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
