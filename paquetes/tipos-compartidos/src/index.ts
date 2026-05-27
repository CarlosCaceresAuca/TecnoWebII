export interface Producto {
  id?: string | number;
  productoId: string;
  nombre: string;
  precio: string;
  descripcion: string;
  tipoProducto: string;
  tipoProductoId: number;
  descontinuado?: boolean;
}

export interface ProductoDTORequest {
  nombre: string;
  precio: number;
  descripcion: string;
  tipoProductoId?: number;
  descontinuado?: boolean;
}

export interface Ubicacion {
  id: number;
  ciudad: string;
  zona: string;
  ubicacion: string;
}

export interface Cliente {
  id: string;
  nombre: string;
  apellido: string;
  nombreCompleto: string;
  telefono: string;
  nitCi: string;
  direccion: string;
  nivelFidelidad: string;
  nivelFidelidadId: number;
  ubicacion: string;
  ubicacionId: number;
}

export interface ClienteDTORequest {
  nombre: string;
  apellido: string;
  telefono?: string;
  nitCi?: string;
  direccion?: string;
  nivelFidelidadId: number;
  ubicacionId: number;
}

export interface Venta {
  ventaId: string;
  cliente: string;
  totalBruto: string;
  descuentoTotal: string;
  totalNeto: string;
  conFactura: string;
  fecha: string;
  detalles?: DetalleVenta[];
}

export interface DetalleVenta {
  idDetalle: string;
  producto: string;
  precioUnitario: string;
  costoUnitario?: string;
  cantidad: string;
  descuento: string;
  subtotal: string;
}

export interface VentaRequest {
  clienteId: number;
  metodoDePagoId: number;
  conFactura: boolean;
  detalles: {
    productoId: number;
    cantidad: number;
    descuento: number;
  }[];
}

export interface Compra {
  id: string;
  proveedor: string;
  costoBruto: string;
  costoNeto: string;
  descuentoTotal: string;
  loteId: number;
  fecha: string;
  detalles?: DetalleCompra[];
}

export interface DetalleCompra {
  compraId: string;
  producto: string;
  tipoProducto: string;
  cantidad: string;
  costoUnitario: string;
  descuento: string;
  subtotal: string;
}

export interface CompraDTORequest {
  proveedorId: number;
  detalles: {
    productoId: number;
    costoUnitario: number;
    cantidad: number;
    descuento: number;
    vencimiento?: string;
    marca?: string;
  }[];
}

export interface Proveedor {
  id: number;
  nombre: string;
  correo: string;
  telefono: string;
  nit: string;
  ubicacionId: number;
  ciudad: string;
  zona: string;
  ubicacion: string;
}

export interface ProveedorDTORequest {
  nombre: string;
  correo: string;
  telefono: string;
  nit: string;
  ubicacionId: number;
}

export interface Sublote {
  id: string;
  codigoSublote: string;
  producto: string;
  fechaVencimiento: string;
  fechaProduccion: string;
  cantidadInicial: string;
  cantidadActual: string;
  costoUnitario: string;
  estado: string;
  loteId: string;
  marca?: string;
}

export interface Lote {
  id: number;
  fechaIngreso: string;
  compraId: string;
  cantidadSublotes: string;
}

export interface MetodoPago {
  id: number;
  metodo: string;
}

export interface Movimiento {
  fecha: string;
  tipo: string;
  cantidad: string;
  referencia: string;
}

export interface MovimientoDetalle {
  id: string;
  cantidad: string;
  costoUnitario: string;
  precioUnitario: string;
  costoTotal: string;
  precioTotal: string;
  fecha: string;
  tipo: string;
  referencia: string;
}

export * from './recomendaciones';
