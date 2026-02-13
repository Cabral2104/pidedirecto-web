import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Login from './pages/Auth/Login';
import Home from './pages/Home/Home';
// Importamos la nueva pantalla que crearemos en el paso 3
import RestaurantMenu from './pages/RestaurantMenu/RestaurantMenu'; 
import Checkout from './pages/Checkout/Checkout';
import OrderSuccess from './pages/OrderSucces/OrderSucces';
import RestaurantOrders from './pages/Restaurant/RestaurantOrders';
import RestaurantMenuEdit from './pages/Restaurant/RestaurantMenuEdit';
import { Toaster } from 'react-hot-toast';
import RestaurantSettings from './pages/Restaurant/RestaurantSettings';
import AdminDashboard from './pages/Admin/AdminDashboard';
import ClientOrders from './pages/ClientOrders/ClientOrders';
import RestaurantAnalytics from './pages/Restaurant/RestaurantAnalytics';

function App() {
  return (
    <BrowserRouter>

      <Toaster position="top-right" reverseOrder={false} toastOptions={{style: {background : '#333', color: '#fff'}}} />
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/home" element={<Home />} />
        {/* RUTA DINÁMICA: El ":id" es una variable que capturaremos */}
        <Route path="/restaurant/:id" element={<RestaurantMenu />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/order-success" element={<OrderSuccess />} />
        <Route path="/kitchen" element={<RestaurantOrders />} />
        <Route path="/kitchen/menu" element={<RestaurantMenuEdit />} />
        <Route path="/kitchen/settings" element={<RestaurantSettings />} />
        <Route path="/kitchen/analytics" element={<RestaurantAnalytics />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/my-orders" element={<ClientOrders />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;