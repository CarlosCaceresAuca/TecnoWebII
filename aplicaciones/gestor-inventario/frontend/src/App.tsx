import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from '@aqua/biblioteca-ui';
import { Layout } from './compartido/componentes/Layout';
import { Dashboard } from './caracteristicas/panel-control/paginas/Dashboard';
import { Productos } from './caracteristicas/inventario/paginas/Productos';
import { Ventas } from './caracteristicas/ventas/paginas/Ventas';
import { Compras } from './caracteristicas/compras/paginas/Compras';
import { Clientes } from './caracteristicas/clientes/paginas/Clientes';
import { Proveedores } from './caracteristicas/clientes/paginas/Proveedores';
import { Kardex } from './caracteristicas/compras/paginas/Kardex';
import { Recomendaciones } from './caracteristicas/recomendaciones/paginas/Recomendaciones';
import { Reservas } from './caracteristicas/reservas/paginas/Reservas';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 1,
    },
  },
});



function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="productos" element={<Productos />} />
              <Route path="ventas" element={<Ventas />} />
              <Route path="compras" element={<Compras />} />
              <Route path="clientes" element={<Clientes />} />
              <Route path="proveedores" element={<Proveedores />} />
              <Route path="kardex" element={<Kardex />} />
              <Route path="recomendaciones" element={<Recomendaciones />} />
              <Route path="reservas" element={<Reservas />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
