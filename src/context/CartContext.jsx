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

  // Función para restar o eliminar productos del carrito
  const removeFromCart = (productId) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find(item => item.id === productId);
      if (!existingItem) return prevCart;

      let newCart;
      
      // Si solo hay 1, lo sacamos del arreglo
      if (existingItem.quantity === 1) {
        newCart = prevCart.filter(item => item.id !== productId);
        
        // Si el carrito quedó vacío, liberamos el ID del restaurante
        if (newCart.length === 0) {
          setCurrentRestaurantId(null);
        }
      } else {
        // Si hay más de 1, solo restamos la cantidad
        newCart = prevCart.map(item =>
          item.id === productId ? { ...item, quantity: item.quantity - 1 } : item
        );
      }

      return newCart;
    });
  };

  // Función para vaciar el carrito por completo
  const clearCart = () => {
    setCart([]);
    setCurrentRestaurantId(null);
  };

  // Calcular el total a pagar (derivado del estado)
  const cartTotal = cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  // Total de artículos
  const cartCount = cart.reduce((count, item) => count + item.quantity, 0);

  return (
    <CartContext.Provider value={{ 
      cart, 
      addToCart, 
      removeFromCart, // <-- Exportamos la nueva función
      clearCart, 
      cartTotal, 
      cartCount, 
      currentRestaurantId 
    }}>
      {children}
    </CartContext.Provider>
  );
};