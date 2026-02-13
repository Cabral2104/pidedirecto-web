import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore'; // Quitamos addDoc
import { db } from '../../firebase';
import ProductCard from '../../components/ui/ProductCard';
import ThemeToggle from '../../components/ui/ThemeToggle';
import { useTheme } from '../../hooks/useTheme';
import { useCart } from '../../context/CartContext'; // <--- 1. Importamos el Contexto
import { ArrowLeft, Star, Clock, ShoppingBag } from 'lucide-react';
import './RestaurantMenu.css';

const RestaurantMenu = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  
  // 2. Extraemos datos del carrito para mostrar el resumen flotante
  const { cartCount, cartTotal } = useCart(); 

  const [restaurant, setRestaurant] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRestaurantAndMenu = async () => {
      try {
        // A. Obtener Restaurante
        const docRef = doc(db, "restaurants", id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          setRestaurant({ id: docSnap.id, ...docSnap.data() });
        } else {
          console.error("No se encontró el restaurante");
          navigate('/home'); // Redirigir si no existe
        }

        // B. Obtener Productos del Restaurante
        const q = query(collection(db, "products"), where("restaurantId", "==", id));
        const querySnapshot = await getDocs(q);
        
        const productsData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        
        setProducts(productsData);
      } catch (error) {
        console.error("Error al cargar el menú:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchRestaurantAndMenu();
  }, [id, navigate]);

  /* --- NOTA DE INGENIERÍA ---
     La función seedMenu se ha eliminado de la vista activa porque ya no es necesaria.
     En un futuro, los productos se agregarán desde un Panel de Administrador.
  */

  if (loading) return <div style={{textAlign: 'center', marginTop: '50px'}}>Cargando menú...</div>;
  if (!restaurant) return null;

  return (
    <div className="menu-container">
      {/* Banner Principal */}
      <img src={restaurant.image} alt={restaurant.name} className="menu-banner" />

      {/* Cabecera de Información */}
      <div className="menu-header-info">
        <div style={{ position: 'absolute', top: '24px', right: '24px' }}>
          <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
        </div>

        <button className="back-btn" onClick={() => navigate('/home')}>
          <ArrowLeft size={20} /> Volver a locales
        </button>

        <h1 style={{ margin: '0 0 10px 0', color: 'var(--text-main)' }}>{restaurant.name}</h1>
        
        <div style={{ display: 'flex', gap: '20px', color: 'var(--text-muted)', fontSize: '0.95rem' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Star size={18} fill="var(--color-primary)" color="var(--color-primary)" /> {restaurant.rating}
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Clock size={18} /> {restaurant.deliveryTime}
          </span>
          <span>Categoría: {restaurant.category}</span>
        </div>
      </div>

      {/* Lista de Productos */}
      <div className="products-wrapper">
        <h2 style={{ color: 'var(--text-main)', marginBottom: '20px' }}>Menú Disponible</h2>
        
        {products.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <p style={{ color: 'var(--text-muted)' }}>Este restaurante aún no tiene productos disponibles.</p>
          </div>
        ) : (
          <div className="products-grid">
            {products.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>

      {/* --- BARRA FLOTANTE DEL CARRITO (Solo aparece si hay items) --- */}
      {cartCount > 0 && (
        <div className="cart-floating-bar" onClick={() => navigate('/checkout')}>
          <div className="cart-info">
            <span className="cart-count">{cartCount}</span>
            <span className="cart-text">Ver pedido</span>
          </div>
          <div className="cart-total">
            {new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(cartTotal)}
          </div>
        </div>
      )}
    </div>
  );
};

export default RestaurantMenu;