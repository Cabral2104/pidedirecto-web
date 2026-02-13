import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAuth, signOut } from 'firebase/auth';
import { collection, getDocs, doc, getDoc, addDoc } from 'firebase/firestore'; // Asegúrate de tener estos imports
import { db } from '../../firebase';
import RestaurantCard from '../../components/ui/RestaurantCard';
import ThemeToggle from '../../components/ui/ThemeToggle';
import { useTheme } from '../../hooks/useTheme';
import { LogOut, Store, LayoutDashboard, ChefHat, ShoppingBag } from 'lucide-react'; // <--- ICONOS NUEVOS
import './Home.css';

const Home = () => {
  const navigate = useNavigate();
  const auth = getAuth();
  const { theme, toggleTheme } = useTheme();
  
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('');
  
  // NUEVO ESTADO: Para saber qué rol tiene el usuario
  const [userRole, setUserRole] = useState(null); 

  // 1. Obtener datos del usuario Y SU ROL
  useEffect(() => {
    const fetchUserData = async () => {
      if (auth.currentUser) {
        try {
          const userRef = doc(db, "users", auth.currentUser.uid);
          const userSnap = await getDoc(userRef);
          
          if (userSnap.exists()) {
            const data = userSnap.data();
            setUserName(data.nombre);
            setUserRole(data.role); // <--- Guardamos el rol (admin, restaurant, client)
          } else {
            setUserName(auth.currentUser.email.split('@')[0]);
          }
        } catch (error) {
          console.error("Error al obtener datos del usuario:", error);
        }
      }
    };
    fetchUserData();
  }, [auth.currentUser]);

  // 2. Obtener lista de Negocios (Esto sigue igual)
  useEffect(() => {
    const fetchRestaurants = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "restaurants"));
        const restaurantsData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setRestaurants(restaurantsData);
      } catch (error) {
        console.error("Error obteniendo negocios:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchRestaurants();
  }, []);

  const handleLogout = () => {
    signOut(auth).then(() => navigate('/'));
  };

  const handleRestaurantClick = (restaurantId) => {
    navigate(`/restaurant/${restaurantId}`);
  };

  return (
    <div className="home-container">
      <header className="home-header">
        <div>
          <h1 className="home-title">Hola, {userName}</h1>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>Encuentra los mejores locales cerca de ti</p>
        </div>
        
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          
          {/* --- 1. BOTONES DE ROL (Solo visibles si tienes el permiso) --- */}
          
          {userRole === 'admin' && (
            <button 
              onClick={() => navigate('/admin')}
              className="btn-primary"
              style={{ padding: '8px 16px', fontSize: '0.9rem', display: 'flex', gap: '8px', alignItems: 'center' }}
            >
              <LayoutDashboard size={18} /> Dashboard
            </button>
          )}

          {userRole === 'restaurant' && (
            <button 
              onClick={() => navigate('/kitchen')}
              className="btn-primary"
              style={{ padding: '8px 16px', fontSize: '0.9rem', display: 'flex', gap: '8px', alignItems: 'center' }}
            >
              <ChefHat size={18} /> Mi Cocina
            </button>
          )}

          {/* --- 2. BOTÓN MIS PEDIDOS (Visible para todos) --- */}
          <button 
            onClick={() => navigate('/my-orders')}
            title="Ver mis pedidos anteriores"
            style={{ 
              padding: '8px 12px', 
              borderRadius: '8px', 
              border: '1px solid var(--border-color)', 
              backgroundColor: 'var(--bg-card)', 
              cursor: 'pointer',
              color: 'var(--text-main)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontWeight: '500'
            }}
          >
            <ShoppingBag size={18} /> 
            <span style={{ fontSize: '0.9rem' }}>Mis Pedidos</span>
          </button>

          {/* --- 3. CONTROLES GENERALES --- */}
          <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
          
          <button 
            onClick={handleLogout} 
            title="Cerrar Sesión"
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-main)', display: 'flex', alignItems: 'center' }}
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>

      {/* ... El resto del renderizado (lista de restaurantes) sigue igual ... */}
      
      {loading ? (
        <p>Cargando negocios disponibles...</p>
      ) : (
        <div className="products-grid">
           {restaurants.map(restaurant => (
             <RestaurantCard 
               key={restaurant.id} 
               restaurant={restaurant} 
               onClick={() => handleRestaurantClick(restaurant.id)}
             />
           ))}
        </div>
      )}
    </div>
  );
};

export default Home;