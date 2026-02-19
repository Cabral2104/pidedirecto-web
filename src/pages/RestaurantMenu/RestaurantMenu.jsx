import { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, collection, getDocs } from 'firebase/firestore'; 
import { db } from '../../firebase';
import ProductCard from '../../components/ui/ProductCard';
import ThemeToggle from '../../components/ui/ThemeToggle';
import { useTheme } from '../../hooks/useTheme';
import { useCart } from '../../context/CartContext'; 
import { ArrowLeft, Star, Clock, AlertCircle, Trash2, Search, X } from 'lucide-react';
import './RestaurantMenu.css';

const RestaurantMenu = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  
  // Extraemos datos del carrito incluyendo clearCart
  const { cartCount, cartTotal, clearCart } = useCart(); 

  const [restaurant, setRestaurant] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Estados para filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [categories, setCategories] = useState(['Todas']);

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
          navigate('/home'); 
          return;
        }

        // B. Obtener Productos de la SUBCOLECCIÓN correcta
        const menuRef = collection(db, "restaurants", id, "menu");
        const querySnapshot = await getDocs(menuRef);
        
        const productsData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          restaurantId: id,
           ...doc.data()
        }));
        
        setProducts(productsData);

        // Extraer categorías dinámicas
        const uniqueCats = ['Todas', ...new Set(productsData.map(item => item.category || 'General'))];
        setCategories(uniqueCats);

      } catch (error) {
        console.error("Error al cargar el menú:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchRestaurantAndMenu();
  }, [id, navigate]);

  // Filtrado de productos en memoria
  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'Todas' || (product.category || 'General') === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchTerm, selectedCategory]);

  const isClosed = restaurant?.isOpen === false;

  if (loading) return <div style={{textAlign: 'center', marginTop: '50px'}}>Cargando menú...</div>;
  if (!restaurant) return null;

  return (
    <div className="menu-container" style={{ paddingBottom: '100px' }}>
      {/* Banner Principal */}
      <img src={restaurant.image || "https://via.placeholder.com/800x300"} alt={restaurant.name} className="menu-banner" style={{ objectFit: 'cover' }} />

      {/* Cabecera de Información */}
      <div className="menu-header-info">
        <div style={{ position: 'absolute', top: '24px', right: '24px' }}>
          <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
        </div>

        <button className="back-btn" onClick={() => navigate('/home')} style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <ArrowLeft size={20} /> Volver a locales
        </button>

        <h1 style={{ margin: '0 0 10px 0', color: 'var(--text-main)' }}>{restaurant.name}</h1>
        
        <div style={{ display: 'flex', gap: '20px', color: 'var(--text-muted)', fontSize: '0.95rem', flexWrap: 'wrap' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Star size={18} fill="var(--color-primary)" color="var(--color-primary)" /> {restaurant.rating || 5.0}
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Clock size={18} /> {restaurant.deliveryTime}
          </span>
          <span>Categoría: {restaurant.category}</span>
        </div>
      </div>

      {/* Aviso de Cerrado */}
      {isClosed && (
        <div style={{ margin: '0 20px 20px 20px', backgroundColor: '#FFEBEE', color: '#C62828', padding: '15px 20px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 'bold' }}>
           <AlertCircle size={24} />
           El restaurante está cerrado. Puedes ver el menú pero no realizar pedidos ahora.
        </div>
      )}

      {/* Buscador y Filtros */}
      <div style={{ padding: '0 20px', marginBottom: '20px', position: 'sticky', top: '10px', zIndex: 10 }}>
        <div style={{ position: 'relative', marginBottom: '15px', maxWidth: '600px' }}>
          <Search size={20} style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            placeholder={`Buscar en ${restaurant.name}...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="auth-input"
            style={{ paddingLeft: '45px', width: '100%', borderRadius: '25px', backgroundColor: 'var(--bg-card)', boxShadow: 'var(--shadow-sm)' }}
          />
          {searchTerm && (
            <button onClick={() => setSearchTerm('')} style={{ position: 'absolute', right: '15px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
              <X size={16} />
            </button>
          )}
        </div>

        {/* Chips de Categoría */}
        <div className="categories-scroll" style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '10px', scrollbarWidth: 'none' }}>
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              style={{
                padding: '6px 14px', borderRadius: '20px',
                border: selectedCategory === cat ? '2px solid var(--color-primary)' : '1px solid var(--border-color)',
                backgroundColor: selectedCategory === cat ? 'var(--color-primary)' : 'var(--bg-card)',
                color: selectedCategory === cat ? 'white' : 'var(--text-main)',
                cursor: 'pointer', whiteSpace: 'nowrap', fontSize: '0.85rem', fontWeight: '500'
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Lista de Productos (Usando tu diseño original) */}
      <div className="products-wrapper">
        <h2 style={{ color: 'var(--text-main)', margin: '0 20px 20px 20px' }}>Menú Disponible</h2>
        
        {filteredProducts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <p style={{ color: 'var(--text-muted)' }}>No se encontraron platillos.</p>
          </div>
        ) : (
          <div className="products-grid" style={{ padding: '0 20px' }}>
            {filteredProducts.map(product => (
              <ProductCard key={product.id} product={product} isClosed={isClosed} />
            ))}
          </div>
        )}
      </div>

      {/* BARRA FLOTANTE DEL CARRITO (Con botón de vaciar) */}
      {!isClosed && cartCount > 0 && (
        <div className="cart-floating-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px 20px' }}>
          
          <button 
            onClick={(e) => { e.stopPropagation(); clearCart(); }} 
            style={{ background: 'rgba(255,255,255,0.2)', color: 'white', border: 'none', borderRadius: '8px', padding: '8px 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.85rem' }}
            title="Vaciar Carrito"
          >
            <Trash2 size={16} /> Vaciar
          </button>

          <div onClick={() => navigate('/checkout')} style={{ display: 'flex', flex: 1, justifyContent: 'center', gap: '10px', cursor: 'pointer', alignItems: 'center' }}>
            <span className="cart-count" style={{ backgroundColor: 'white', color: 'var(--color-primary)' }}>{cartCount}</span>
            <span className="cart-text" style={{ fontWeight: 'bold' }}>Ver pedido</span>
          </div>

          <div className="cart-total" style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>
            {new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(cartTotal)}
          </div>
          
        </div>
      )}
    </div>
  );
};

export default RestaurantMenu;