import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2, X } from 'lucide-react';
import { useForm, useFieldArray, type SubmitHandler } from 'react-hook-form';
import { api } from '../../../compartido/servicios/api';
import type { Venta, Cliente, Producto, MetodoPago, VentaRequest, Sublote } from '@aqua/tipos-compartidos';

// Clases para el modal blanco/negro
const MODAL_OVERLAY = 'fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto';
const MODAL_BOX =
  'bg-white dark:bg-black border border-black dark:border-white text-black dark:text-white rounded-xl shadow-xl w-full max-w-4xl my-8 flex flex-col max-h-[90vh]';
const MODAL_HEADER =
  'px-6 py-4 border-b border-black dark:border-white flex justify-between items-center bg-white dark:bg-black text-black dark:text-white rounded-t-xl';
const MODAL_INPUT =
  'w-full px-3 py-2 bg-white dark:bg-black text-black dark:text-white border border-black dark:border-white rounded-lg focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white placeholder-gray-400 dark:placeholder-gray-600 text-sm';
const MODAL_LABEL = 'block text-sm font-medium text-black dark:text-white mb-1';

export const Ventas = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVenta, setEditingVenta] = useState<Venta | null>(null);
  
  // Filtros
  const [searchCliente, setSearchCliente] = useState('');
  const [periodo, setPeriodo] = useState<'dia' | 'semana' | 'mes' | null>(null);

  // Cache de detalles de venta y sublotes
  const [saleDetailsCache, setSaleDetailsCache] = useState<Record<string, any[]>>({});
  const [productoSublotes, setProductoSublotes] = useState<Record<string, Sublote[]>>({});
  const [expandedSaleIds, setExpandedSaleIds] = useState<string[]>([]);

  // Autocomplete de Cliente en Formulario
  const [clientSearchQuery, setClientSearchQuery] = useState('');
  const [showClientDropdown, setShowClientDropdown] = useState(false);

  // Autocomplete de Productos por fila
  const [productSearchQueries, setProductSearchQueries] = useState<string[]>([]);
  const [activeDropdownIndex, setActiveDropdownIndex] = useState<number | null>(null);

  const queryClient = useQueryClient();

  const { register, control, handleSubmit, reset, formState: { errors }, watch, setValue } = useForm<VentaRequest>({
    defaultValues: {
      // @ts-expect-error: Inicializamos con valores vacíos para validación
      clienteId: '',
      // @ts-expect-error: Inicializamos con valores vacíos para validación
      metodoDePagoId: '',
      conFactura: false,
      // @ts-expect-error: Inicializamos con valores vacíos para validación
      detalles: [{ productoId: '', cantidad: 1, descuento: 0 }]
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "detalles"
  });

  // Queries
  const { data: ventas, isLoading } = useQuery({
    queryKey: ['ventas'],
    queryFn: async () => {
      const res = await api.get<Venta[]>('/ventas', { params: { page: 0, size: 1000 } });
      return res.data;
    }
  });

  const { data: clientes } = useQuery({
    queryKey: ['clientes'],
    queryFn: async () => {
      const res = await api.get<Cliente[]>('/clientes');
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

  // Cargar todos los stocks y sublotes al cargar los productos
  useEffect(() => {
    const loadAllProductStocks = async () => {
      if (!productos) return;

      const stocksPromises = productos.map(async (producto) => {
        const productoId = (producto.productoId || producto.id)?.toString() || '';
        if (!productoId) return null;

        try {
          const res = await api.get<Sublote[]>(`/productos/${productoId}/sublotes`);
          const stock = res.data.reduce((total, sublote) => {
            return total + parseFloat(sublote.cantidadActual || '0');
          }, 0);
          return { productoId, stock, sublotes: res.data };
        } catch (error) {
          console.error(`Error al cargar stock del producto ${productoId}:`, error);
          return { productoId, stock: 0, sublotes: [] };
        }
      });

      const stocksResults = await Promise.all(stocksPromises);
      const sublotesMap: Record<string, Sublote[]> = {};
      stocksResults.forEach(result => {
        if (result) {
          sublotesMap[result.productoId] = result.sublotes;
        }
      });
      setProductoSublotes(sublotesMap);
    };

    loadAllProductStocks();
  }, [productos]);

  const { data: metodosPago } = useQuery({
    queryKey: ['metodosPago'],
    queryFn: async () => {
      const res = await api.get<MetodoPago[]>('/ventas/metodos-pago');
      return res.data;
    }
  });

  // Cargar detalles de venta asíncronamente en segundo plano
  useEffect(() => {
    if (!ventas) return;
    ventas.forEach(async (venta) => {
      if (saleDetailsCache[venta.ventaId]) return;
      try {
        const res = await api.get<Venta>(`/ventas/${venta.ventaId}`);
        setSaleDetailsCache(prev => ({
          ...prev,
          [venta.ventaId]: res.data.detalles || []
        }));
      } catch (err) {
        console.error("Error al cargar detalles de la venta " + venta.ventaId, err);
      }
    });
  }, [ventas]);

  // Mutations
  const createMutation = useMutation({
    mutationFn: (newVenta: VentaRequest) => api.post('/ventas', newVenta),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ventas'] });
      handleCloseModal();
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onError: (error: any) => {
      console.error('Error al crear venta:', error);
      const serverMessage = error.response?.data?.message || error.response?.data?.error || error.message;
      alert(`Error al crear la venta: ${serverMessage}`);
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: VentaRequest }) => api.put(`/ventas/${id}`, data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['ventas'] });
      if (editingVenta && res.data) {
        const oldTotalNet = parseFloat(editingVenta.totalNeto) || 0;
        const oldUnits = (editingVenta.detalles || []).reduce((acc, d) => acc + (parseFloat(d.cantidad) || 0), 0);
        
        const newTotalNet = parseFloat(res.data.totalNeto) || 0;
        const newUnits = (res.data.detalles || []).reduce((acc, d) => acc + (parseFloat(d.cantidad) || 0), 0);
        
        const diffSaldo = oldTotalNet - newTotalNet;
        const diffUnits = oldUnits - newUnits;
        
        const date = new Date();
        const formatTime = (d: Date) => d.toTimeString().split(' ')[0];
        const formatDate = (d: Date) => d.toISOString().split('T')[0];
        
        const newLog = {
          tipo: 'CAMBIO',
          fecha: `${formatDate(date)} ${formatTime(date)}`,
          unidades: diffUnits,
          saldo: diffSaldo,
        };
        
        const existingLogs = JSON.parse(localStorage.getItem('kardex_logs') || '[]');
        existingLogs.push(newLog);
        localStorage.setItem('kardex_logs', JSON.stringify(existingLogs));
      }
      handleCloseModal();
    },
    onError: (error: any) => {
      console.error('Error al actualizar venta:', error);
      const serverMessage = error.response?.data?.message || error.response?.data?.error || error.message;
      alert(`Error al actualizar la venta: ${serverMessage}`);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: ({ id }: { id: string; totalNeto: number; units: number }) => api.delete(`/ventas/${id}`),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['ventas'] });
      
      const date = new Date();
      const formatTime = (d: Date) => d.toTimeString().split(' ')[0];
      const formatDate = (d: Date) => d.toISOString().split('T')[0];
      
      const newLog = {
        tipo: 'DEVOLUCIÓN',
        fecha: `${formatDate(date)} ${formatTime(date)}`,
        unidades: variables.units,
        saldo: variables.totalNeto,
      };
      
      const existingLogs = JSON.parse(localStorage.getItem('kardex_logs') || '[]');
      existingLogs.push(newLog);
      localStorage.setItem('kardex_logs', JSON.stringify(existingLogs));
    },
    onError: (error) => {
      console.error('Error al eliminar venta:', error);
      alert('Error al eliminar venta');
    }
  });

  const onSubmit: SubmitHandler<VentaRequest> = (data) => {
    try {
      const formattedData = {
        clienteId: Number(data.clienteId),
        metodoDePagoId: Number(data.metodoDePagoId),
        conFactura: false, // Descartado
        detalles: data.detalles.map(d => ({
          productoId: Number(d.productoId),
          cantidad: Number(d.cantidad),
          descuento: Number(d.descuento || 0)
        }))
      };

      // Intentar resolver clienteID si está vacío/tipo 0
      let finalClienteId = formattedData.clienteId;
      if (!finalClienteId || isNaN(finalClienteId)) {
        const queryLower = clientSearchQuery.trim().toLowerCase();
        let selectedClient = clientes?.find(c => {
          const full = (c.nombreCompleto || `${c.nombre} ${c.apellido}`).toLowerCase();
          return full === queryLower;
        });

        if (!selectedClient && (queryLower === 'anonimo' || queryLower === 'anónimo' || queryLower === '')) {
          selectedClient = clientes?.find(c => {
            const full = (c.nombreCompleto || `${c.nombre} ${c.apellido}`).toLowerCase();
            return full.includes('anonimo') || full.includes('anónimo');
          });
        }

        if (selectedClient) {
          finalClienteId = Number(selectedClient.id);
        }
      }

      if (!finalClienteId || isNaN(finalClienteId)) {
        alert("Seleccione un cliente válido o escriba 'anonimo' para cliente anónimo");
        return;
      }

      formattedData.clienteId = finalClienteId;

      if (formattedData.metodoDePagoId <= 0 || isNaN(formattedData.metodoDePagoId)) {
        alert("Seleccione un método de pago válido");
        return;
      }
      const productosInvalidos = formattedData.detalles.filter(d => d.productoId <= 0 || isNaN(d.productoId));
      if (productosInvalidos.length > 0) {
        alert("Hay productos seleccionados inválidos");
        return;
      }

      if (editingVenta) {
        updateMutation.mutate({ id: editingVenta.ventaId, data: formattedData as any });
      } else {
        createMutation.mutate(formattedData as any);
      }
    } catch (e) {
      console.error("Error formateando datos:", e);
      alert("Error preparando los datos para el envío");
    }
  };

  const handleEdit = async (venta: Venta) => {
    try {
      const res = await api.get<Venta>(`/ventas/${venta.ventaId}`);
      const fullVenta = res.data;
      setEditingVenta(fullVenta);
      
      // Intentar resolver clienteId desde el nombre del cliente
      const clientObj = clientes?.find(c => {
        const full = (c.nombreCompleto || `${c.nombre} ${c.apellido}`).toLowerCase();
        return full === fullVenta.cliente.toLowerCase();
      });

      setClientSearchQuery(fullVenta.cliente);
      setValue('clienteId', clientObj ? Number(clientObj.id) : 0);

      // Metodo de pago default o match
      const metodoEfectivo = metodosPago?.find(m => m.metodo.toLowerCase().includes('efectivo')) || { id: 1 };
      setValue('metodoDePagoId', metodoEfectivo.id); // Default a efectivo en edición

      // Detalles
      if (fullVenta.detalles) {
        const mappedDetalles = fullVenta.detalles.map(d => {
          // Encontrar productoId
          const prodObj = productos?.find(p => p.nombre.toLowerCase() === d.producto.toLowerCase());
          return {
            productoId: prodObj ? (prodObj.productoId || prodObj.id) : '',
            cantidad: parseFloat(d.cantidad) || 1,
            descuento: parseFloat(d.descuento) || 0
          };
        });

        // Set search queries
        setProductSearchQueries(fullVenta.detalles.map(d => d.producto));
        setValue('detalles', mappedDetalles as any);
      }

      setIsModalOpen(true);
    } catch (error) {
      console.error("Error al cargar detalles para edición:", error);
      alert("No se pudieron cargar los detalles de la venta.");
    }
  };

  const handleDelete = (venta: Venta) => {
    if (confirm('¿Estás seguro de eliminar esta venta?')) {
      const details = saleDetailsCache[venta.ventaId] || [];
      const units = details.reduce((sum, d) => sum + parseFloat(d.cantidad || '0'), 0);
      const totalNeto = parseFloat(venta.totalNeto) || 0;
      deleteMutation.mutate({ id: venta.ventaId, totalNeto, units });
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingVenta(null);
    setClientSearchQuery('');
    setProductSearchQueries([]);
    reset({
      clienteId: 0 as unknown as number,
      metodoDePagoId: 0 as unknown as number,
      conFactura: false,
      detalles: [{ productoId: 0 as unknown as number, cantidad: 1, descuento: 0 }]
    });
  };

  const toggleRowExpanded = (ventaId: string) => {
    setExpandedSaleIds(prev => 
      prev.includes(ventaId) ? prev.filter(id => id !== ventaId) : [...prev, ventaId]
    );
  };

  // Metodos de pago
  const metodoEfectivo = metodosPago?.find(m => m.metodo.toLowerCase().includes('efectivo')) || { id: 1, metodo: 'Efectivo' };
  const metodoQR = metodosPago?.find(m => m.metodo.toLowerCase().includes('qr')) || { id: 2, metodo: 'QR' };
  const currentMetodoId = Number(watch('metodoDePagoId'));

  // Autocomplete Clientes
  const filteredClientes = clientes?.filter(c => {
    const full = (c.nombreCompleto || `${c.nombre} ${c.apellido}`).toLowerCase();
    return full.includes(clientSearchQuery.toLowerCase());
  }) || [];

  // Autocomplete Productos Flat List (Producto + Sublote)
  const searchOptions: { producto: Producto; sublote: Sublote | null; label: string; sublabel: string; vencimiento: string | null }[] = [];
  if (productos) {
    productos.forEach(p => {
      const pid = (p.productoId || p.id)?.toString() || '';
      const sublotes = productoSublotes[pid] || [];
      if (sublotes.length === 0) {
        searchOptions.push({
          producto: p,
          sublote: null,
          label: p.nombre,
          sublabel: 'Sin sublotes registrados',
          vencimiento: null
        });
      } else {
        sublotes.forEach(s => {
          searchOptions.push({
            producto: p,
            sublote: s,
            label: p.nombre,
            sublabel: `Lote #${s.loteId} — Sublote: ${s.codigoSublote} (${s.marca || 'sin marca'}) [Stock: ${s.cantidadActual}]`,
            vencimiento: s.fechaVencimiento
          });
        });
      }
    });
  }

  // Filtrado de Ventas en frontend
  const ventasFiltradas = ventas?.filter(venta => {
    // 1. Cliente
    if (searchCliente) {
      const nom = (venta.cliente || '').toLowerCase();
      if (!nom.includes(searchCliente.toLowerCase())) return false;
    }
    // 2. Periodo
    if (periodo) {
      const fechaVenta = new Date(venta.fecha.replace(' ', 'T'));
      const hoy = new Date();
      if (periodo === 'dia') {
        const esMismoDia = fechaVenta.getFullYear() === hoy.getFullYear() &&
                           fechaVenta.getMonth() === hoy.getMonth() &&
                           fechaVenta.getDate() === hoy.getDate();
        if (!esMismoDia) return false;
      } else if (periodo === 'semana') {
        const diffTime = Math.abs(hoy.getTime() - fechaVenta.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays > 7) return false;
      } else if (periodo === 'mes') {
        const esMismoMes = fechaVenta.getFullYear() === hoy.getFullYear() &&
                           fechaVenta.getMonth() === hoy.getMonth();
        if (!esMismoMes) return false;
      }
    }
    return true;
  }) || [];

  // Calcular total estimado
  const detallesForm = watch('detalles');
  const totalEstimado = detallesForm?.reduce((acc, curr) => {
    const prod = productos?.find(p => (p.productoId || p.id) == curr.productoId);
    const precio = prod ? parseFloat(prod.precio.replace(' Bs', '').trim()) : 0;
    const cantidad = Number(curr.cantidad) || 0;
    const descuento = Number(curr.descuento) || 0;
    return acc + (precio * cantidad) - descuento;
  }, 0) || 0;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-text-primary">Ventas</h1>
        <button
          onClick={() => {
            setIsModalOpen(true);
            setValue('metodoDePagoId', metodoEfectivo.id); // Default a efectivo
          }}
          className="bg-primary-500 hover:bg-primary-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
        >
          <Plus size={20} />
          Nueva Venta
        </button>
      </div>

      {/* Filtros */}
      <div className="bg-bg-secondary rounded-xl shadow-sm border border-border p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Buscar por cliente */}
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Buscar por cliente</label>
            <input
              type="text"
              placeholder="escriba el nombre del cliente..."
              value={searchCliente}
              onChange={(e) => setSearchCliente(e.target.value.toLowerCase())}
              className="w-full px-3 py-2 bg-bg-primary text-text-primary border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 placeholder-text-tertiary"
            />
          </div>
          {/* Filtro por fecha checkboxes */}
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-2">Filtrar por período</label>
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

      {/* Tabla */}
      <div className="bg-bg-secondary rounded-xl shadow-sm border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-text-secondary">
            <thead className="bg-bg-tertiary text-text-primary font-medium">
              <tr>
                <th className="px-6 py-4">ID</th>
                <th className="px-6 py-4">Cliente</th>
                <th className="px-6 py-4">Fecha</th>
                <th className="px-6 py-4">Cantidad de productos</th>
                <th className="px-6 py-4">Total</th>
                <th className="px-6 py-4 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-light">
              {isLoading ? (
                <tr><td colSpan={6} className="text-center py-8">Cargando...</td></tr>
              ) : ventasFiltradas.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-8 text-text-tertiary">No se encontraron ventas</td></tr>
              ) : (
                ventasFiltradas.map((venta) => {
                  const esExpandida = expandedSaleIds.includes(venta.ventaId);
                  const detalles = saleDetailsCache[venta.ventaId];
                  const cantidadProductos = detalles
                    ? detalles.reduce((sum, d) => sum + parseFloat(d.cantidad || '0'), 0)
                    : '...';

                  return (
                    <tr key={venta.ventaId} className="border-t border-border-light">
                      <td colSpan={6} className="p-0">
                        {/* Fila Principal */}
                        <div
                          onClick={() => toggleRowExpanded(venta.ventaId)}
                          className="flex justify-between items-center w-full px-6 py-4 hover:bg-bg-tertiary cursor-pointer transition-colors"
                        >
                          <div className="flex-1 font-medium text-primary-600 dark:text-primary-400">#{venta.ventaId}</div>
                          <div className="flex-1 text-text-secondary">{venta.cliente}</div>
                          <div className="flex-1 text-text-secondary">{venta.fecha}</div>
                          <div className="flex-1 text-text-secondary font-medium">{cantidadProductos}</div>
                          <div className="flex-1 text-text-primary font-semibold">{venta.totalNeto}</div>
                          <div className="flex-none text-right space-x-2" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => handleEdit(venta)}
                              className="text-text-tertiary hover:text-primary-600 transition-colors"
                              title="Editar"
                            >
                              <Edit size={18} />
                            </button>
                             <button
                               onClick={() => handleDelete(venta)}
                               className="text-text-tertiary hover:text-red-600 transition-colors"
                               title="Eliminar"
                             >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </div>

                        {/* Fila Collapsible Expandida */}
                        {esExpandida && (
                          <div className="px-12 pb-4 bg-bg-primary dark:bg-black border-t border-b border-border/50">
                            {detalles ? (
                              <div className="mt-2 border border-black dark:border-white rounded-lg overflow-hidden">
                                <table className="w-full text-left text-xs text-black dark:text-white bg-white dark:bg-black">
                                  <thead className="bg-gray-100 dark:bg-zinc-900 border-b border-black dark:border-white">
                                    <tr>
                                      <th className="px-4 py-2 font-medium">Producto</th>
                                      <th className="px-4 py-2 font-medium">Cantidad</th>
                                      <th className="px-4 py-2 font-medium">Lote</th>
                                      <th className="px-4 py-2 font-medium">SubLote</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-border/30">
                                    {detalles.map((d, index) => {
                                      // Buscar sublotes asociados
                                      const prodObj = productos?.find(p => p.nombre.toLowerCase() === d.producto.toLowerCase());
                                      const pid = prodObj ? (prodObj.productoId || prodObj.id)?.toString() : '';
                                      const sublotes = pid ? (productoSublotes[pid] || []) : [];
                                      
                                      // FIFO
                                      const activeSublotes = sublotes.filter(s => parseFloat(s.cantidadActual) > 0);
                                      const targetSublotes = activeSublotes.length > 0 ? activeSublotes : sublotes;
                                      targetSublotes.sort((a, b) => new Date(a.fechaVencimiento).getTime() - new Date(b.fechaVencimiento).getTime());

                                      const resolvedLote = targetSublotes.length > 0 
                                        ? targetSublotes.map(s => `Lote #${s.loteId}`).join(', ') 
                                        : '—';
                                      const resolvedSublote = targetSublotes.length > 0 
                                        ? targetSublotes.map(s => `${s.codigoSublote} (${s.marca || 'sin marca'})`).join(', ') 
                                        : '—';

                                      return (
                                        <tr key={index} className="hover:bg-gray-50 dark:hover:bg-zinc-900">
                                          <td className="px-4 py-2 font-medium">{d.producto}</td>
                                          <td className="px-4 py-2">{d.cantidad}</td>
                                          <td className="px-4 py-2">{resolvedLote}</td>
                                          <td className="px-4 py-2">{resolvedSublote}</td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            ) : (
                              <div className="text-xs text-text-tertiary py-3 italic">Cargando detalles de la venta...</div>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Nueva / Editar Venta */}
      {isModalOpen && (
        <div className={MODAL_OVERLAY}>
          <div className={MODAL_BOX}>
            <div className={MODAL_HEADER}>
              <h3 className="font-semibold">{editingVenta ? `Editar Venta #${editingVenta.ventaId}` : 'Registrar Nueva Venta'}</h3>
              <button onClick={handleCloseModal} className="hover:opacity-70">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit as any)} className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Autocomplete Cliente */}
                <div className="relative">
                  <label className={MODAL_LABEL}>Cliente</label>
                  <input
                    type="text"
                    placeholder="buscar cliente por nombre..."
                    value={clientSearchQuery}
                    onChange={(e) => {
                      setClientSearchQuery(e.target.value.toLowerCase());
                      setShowClientDropdown(true);
                      setValue('clienteId', 0); // Reset ID
                    }}
                    onFocus={() => setShowClientDropdown(true)}
                    onBlur={() => setTimeout(() => setShowClientDropdown(false), 200)}
                    className={MODAL_INPUT}
                  />
                  {showClientDropdown && (
                    <div className="absolute z-50 w-full mt-1 max-h-60 overflow-y-auto bg-white dark:bg-black border border-black dark:border-white rounded-lg shadow-lg">
                      {filteredClientes.length > 0 ? (
                        filteredClientes.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setValue('clienteId', Number(c.id));
                              setClientSearchQuery(c.nombreCompleto || `${c.nombre} ${c.apellido}`);
                              setShowClientDropdown(false);
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-zinc-900 text-black dark:text-white text-sm transition-colors"
                          >
                            {c.nombreCompleto || `${c.nombre} ${c.apellido}`}
                          </button>
                        ))
                      ) : (
                        <div className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">
                          Ningún cliente coincide
                        </div>
                      )}
                    </div>
                  )}
                  {errors.clienteId && <span className="text-red-500 text-xs">{errors.clienteId.message}</span>}
                </div>

                {/* Cajas Metodo de Pago */}
                <div>
                  <label className={MODAL_LABEL}>Método de Pago</label>
                  <div className="flex gap-6 mt-2">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={Number(currentMetodoId) === Number(metodoEfectivo.id)}
                        onChange={() => setValue('metodoDePagoId', metodoEfectivo.id)}
                        className="w-4 h-4 rounded border-black dark:border-white text-black dark:text-white bg-white dark:bg-black accent-black dark:accent-white"
                      />
                      <span className="text-sm font-medium">Efectivo</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={Number(currentMetodoId) === Number(metodoQR.id)}
                        onChange={() => setValue('metodoDePagoId', metodoQR.id)}
                        className="w-4 h-4 rounded border-black dark:border-white text-black dark:text-white bg-white dark:bg-black accent-black dark:accent-white"
                      />
                      <span className="text-sm font-medium">QR</span>
                    </label>
                  </div>
                  {errors.metodoDePagoId && <span className="text-red-500 text-xs">{errors.metodoDePagoId.message}</span>}
                </div>
              </div>

              {/* Detalles de Venta */}
              <div className="border-t border-black/10 dark:border-white/10 pt-4">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-sm font-semibold">Productos</h4>
                  <button
                    type="button"
                    onClick={() => {
                      append({ productoId: 0 as unknown as number, cantidad: 1, descuento: 0 });
                      setProductSearchQueries(prev => [...prev, '']);
                    }}
                    className="text-sm text-primary-600 dark:text-primary-400 hover:opacity-80 font-medium flex items-center gap-1"
                  >
                    <Plus size={16} /> Agregar Producto
                  </button>
                </div>

                <div className="space-y-4">
                  {fields.map((field, index) => {
                    const rowProdId = watch(`detalles.${index}.productoId`);
                    const query = productSearchQueries[index] || '';

                    // Filtrado de productos por lote
                    const filteredOptions = searchOptions.filter(opt => 
                      opt.producto.nombre.toLowerCase().includes(query.toLowerCase()) ||
                      (opt.sublote && opt.sublote.codigoSublote.toLowerCase().includes(query.toLowerCase()))
                    );

                    // Ordenar por fecha de vencimiento (los más próximos a vencer primero)
                    filteredOptions.sort((a, b) => {
                      if (!a.vencimiento) return 1;
                      if (!b.vencimiento) return -1;
                      return new Date(a.vencimiento).getTime() - new Date(b.vencimiento).getTime();
                    });

                    return (
                      <div key={field.id} className="p-4 bg-gray-50 dark:bg-zinc-900 rounded-lg border border-black/10 dark:border-white/10 relative">
                        <button
                          type="button"
                          onClick={() => {
                            remove(index);
                            setProductSearchQueries(prev => prev.filter((_, idx) => idx !== index));
                          }}
                          className="absolute top-2 right-2 text-gray-400 hover:text-red-500"
                        >
                          <Trash2 size={16} />
                        </button>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {/* Autocomplete Producto */}
                          <div className="relative">
                            <label className="block text-xs font-medium mb-1">Producto</label>
                            <input
                              type="text"
                              placeholder="escriba producto..."
                              value={productSearchQueries[index] || ''}
                              onChange={(e) => {
                                const val = e.target.value.toLowerCase();
                                setProductSearchQueries(prev => {
                                  const copy = [...prev];
                                  copy[index] = val;
                                  return copy;
                                });
                                setActiveDropdownIndex(index);
                                setValue(`detalles.${index}.productoId`, 0 as any); // Reset ID
                              }}
                              onFocus={() => setActiveDropdownIndex(index)}
                              onBlur={() => setTimeout(() => setActiveDropdownIndex(null), 200)}
                              className={MODAL_INPUT}
                            />
                            {activeDropdownIndex === index && (
                              <div className="absolute z-[100] w-full mt-1 max-h-60 overflow-y-auto bg-white dark:bg-black border border-black dark:border-white rounded-lg shadow-lg">
                                {filteredOptions.length > 0 ? (
                                  filteredOptions.map((opt, optIdx) => (
                                    <button
                                      key={optIdx}
                                      type="button"
                                      onClick={() => {
                                        setValue(`detalles.${index}.productoId`, Number(opt.producto.productoId || opt.producto.id || 0));
                                        setProductSearchQueries(prev => {
                                          const copy = [...prev];
                                          copy[index] = opt.producto.nombre;
                                          return copy;
                                        });
                                        setActiveDropdownIndex(null);
                                      }}
                                      className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-zinc-800 text-black dark:text-white text-xs transition-colors border-b border-gray-100 dark:border-zinc-800 last:border-0"
                                    >
                                      <div className="font-semibold">{opt.producto.nombre} - {opt.producto.precio} Bs</div>
                                      <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">{opt.sublabel}</div>
                                    </button>
                                  ))
                                ) : (
                                  <div className="px-4 py-2 text-xs text-gray-500 dark:text-gray-400">
                                    Ningún producto coincide
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Mostrar Lote/Sublote seleccionado en letras pequeñas */}
                            {(() => {
                              if (!rowProdId) return null;
                              const sublotes = productoSublotes[rowProdId.toString()] || [];
                              const activeSublotes = sublotes.filter(s => parseFloat(s.cantidadActual) > 0);
                              const targetSublotes = activeSublotes.length > 0 ? activeSublotes : sublotes;
                              targetSublotes.sort((a, b) => new Date(a.fechaVencimiento).getTime() - new Date(b.fechaVencimiento).getTime());

                              if (targetSublotes.length === 0) return <div className="text-[10px] text-gray-400 mt-1">Sin sublotes / stock</div>;
                              return (
                                <div className="text-[10px] text-gray-400 mt-1 space-y-0.5">
                                  <div>Lote: {targetSublotes.map(s => `#${s.loteId}`).join(', ')}</div>
                                  <div>Sublote: {targetSublotes.map(s => `${s.codigoSublote} (${s.marca || 'sin marca'})`).join(', ')}</div>
                                </div>
                              );
                            })()}
                          </div>

                          <div>
                            <label className="block text-xs font-medium mb-1">Cantidad</label>
                            <input
                              type="number"
                              step="1"
                              {...register(`detalles.${index}.cantidad`, { required: true, min: 1 })}
                              className={MODAL_INPUT}
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-medium mb-1">Descuento (Bs)</label>
                            <input
                              type="number"
                              step="0.01"
                              {...register(`detalles.${index}.descuento`, { min: 0 })}
                              className={MODAL_INPUT}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 flex justify-between items-center gap-4 border-t border-black/10 dark:border-white/10 pt-4">
                <div className="text-right">
                  <span className="text-sm">Total Estimado:</span>
                  <span className="ml-2 text-xl font-bold text-primary-600 dark:text-primary-400">{totalEstimado.toFixed(2)} Bs</span>
                </div>
              </div>
            </form>

            <div className="px-6 py-4 border-t border-black dark:border-white bg-white dark:bg-black rounded-b-xl flex justify-end gap-3">
              <button
                type="button"
                onClick={handleCloseModal}
                className="px-4 py-2 border border-black dark:border-white text-black dark:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-900 font-medium transition-colors text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={handleSubmit(onSubmit as any)}
                className="px-4 py-2 bg-black dark:bg-white text-white dark:text-black border border-black dark:border-white rounded-lg hover:opacity-80 font-medium transition-colors text-sm"
              >
                {editingVenta ? 'Guardar Cambios' : 'Registrar Venta'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
