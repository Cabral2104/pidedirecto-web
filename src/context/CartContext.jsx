import { createContext, useState, useContext } from 'react';

// 1. Creamos el contexto
const CartContext = createContext();

// 2. Hook personalizado para usar el carrito fácilmente en cualquier componente
export const useCart = () => useContext(CartContext);

// 3. El Proveedor que envolverá nuestra App
export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);
  const [currentRestaurantId, setCurrentRestaurantId] = useState(null);

  // Lógica para agregar productos
  const addToCart = (product, restaurantId) => {
    // Validar que no se mezclen restaurantes
    if (cart.length > 0 && currentRestaurantId !== restaurantId) {
      alert("No puedes agregar productos de diferentes restaurantes en el mismo pedido. Por favor, vacía tu carrito primero.");
      return;
    }

    if (cart.length === 0) {
      setCurrentRestaurantId(restaurantId);
    }

    setCart((prevCart) => {
      // Si el producto ya está en el carrito, solo aumentamos la cantidad
      const existingItem = prevCart.find((item) => item.id === product.id);
      if (existingItem) {
        return prevCart.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      // Si no está, lo agregamos con cantidad 1
      return [...prevCart, { ...product, quantity: 1 }];
    });
  };

  // Función para vaciar el carrito
  const clearCart = () => {
    setCart([]);
    setCurrentRestaurantId(null);
  };

  // Calcular el total a pagar (derivado del estado)
  const cartTotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  // Total de artículos
  const cartCount = cart.reduce((count, item) => count + item.quantity, 0);

  return (
    <CartContext.Provider value={{ cart, addToCart, clearCart, cartTotal, cartCount, currentRestaurantId }}>
      {children}
    </CartContext.Provider>
  );
};