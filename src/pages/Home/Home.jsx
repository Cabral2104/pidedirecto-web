import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAuth, signOut } from 'firebase/auth';
import { collection, doc, getDoc, query, orderBy, limit, startAfter, onSnapshot, getCountFromServer, where } from 'firebase/firestore'; 
import { db } from '../../firebase';
import RestaurantCard from '../../components/ui/RestaurantCard'; 
import ThemeToggle from '../../components/ui/ThemeToggle';
import { useTheme } from '../../hooks/useTheme';
import { LogOut, ShoppingBag, LayoutDashboard, ChefHat, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import './Home.css';

const CATEGORIES = [
  "Todas", 
  "Hamburguesas", 
  "Pizzas", 
  "Tacos", 
  "Sushi", 
  "Comida Casera", 
  "Comida China", 
  "Desayunos", 
  "Bebidas", 
  "Postres",
  "Mariscos",
  "Boneless & Wings"
];

const Home = () => {
  const navigate = useNavigate();
  const auth = getAuth();
  const { theme, toggleTheme } = useTheme();
  
  const [userName, setUserName] = useState('');
  const [userRole, setUserRole] = useState(null);

  // Estados de Filtro
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');

  // Estados de Paginación
  const PAGE_SIZE = 6;
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(''); // Estado para errores visuales
  
  const [currentPage, setCurrentPage] = useState(1);
  const [totalDocs, setTotalDocs] = useState(0);
  const [cursors, setCursors] = useState({ 1: null });

  // Referencia para scroll de categorías
  const scrollRef = useRef(null);

  const scroll = (scrollOffset) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: scrollOffset, behavior: 'smooth' });
    }
  };

  // 1. Datos Usuario
  useEffect(() => {
    const fetchUserData = async () => {
      if (auth.currentUser) {
        try {
          const userRef = doc(db, "users", auth.currentUser.uid);
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            const data = userSnap.data();
            setUserName(data.nombre);
            setUserRole(data.role);
          } else {
            setUserName(auth.currentUser.email.split('@')[0]);
          }
        } catch (error) {
          console.error("Error usuario:", error);
        }
      }
    };
    fetchUserData();
  }, [auth.currentUser]);

  // 2. Query Base
  const baseQuery = useMemo(() => {
    const collectionRef = collection(db, "restaurants");

    // A. Búsqueda
    if (searchTerm.trim() !== '') {
      const term = searchTerm.charAt(0).toUpperCase() + searchTerm.slice(1);
      return query(
        collectionRef,
        where('name', '>=', term),
        where('name', '<=', term + '\uf8ff')
      );
    }

    // B. Filtro Categoría
    if (selectedCategory !== 'Todas') {
      return query(
        collectionRef,
        where('category', '==', selectedCategory),
        orderBy("name", "asc") // <--- ESTO REQUIERE ÍNDICE EN FIREBASE
      );
    }

    // C. Default
    return query(collectionRef, orderBy("name", "asc"));
  }, [searchTerm, selectedCategory]);

  // 3. Reset al cambiar filtros
  useEffect(() => {
    setCurrentPage(1);
    setCursors({ 1: null });
    setRestaurants([]); // <--- IMPORTANTE: Limpiar lista visualmente al filtrar
    setLoading(true);
    setErrorMsg('');
  }, [searchTerm, selectedCategory]);

  // 4. Calcular Total
  useEffect(() => {
    const countDocs = async () => {
      try {
        const snapshot = await getCountFromServer(baseQuery);
        setTotalDocs(snapshot.data().count);
      } catch (error) {
        console.warn("Error contando (Posible falta de índice):", error);
        // No bloqueamos aquí, dejamos que el listener maneje el error principal
      }
    };
    countDocs();
  }, [baseQuery]);

  // 5. Listener Paginado
  useEffect(() => {
    setLoading(true);

    let paginatedQuery = query(baseQuery, limit(PAGE_SIZE));
    
    if (currentPage > 1 && cursors[currentPage]) {
      paginatedQuery = query(baseQuery, startAfter(cursors[currentPage]), limit(PAGE_SIZE));
    }

    const unsubscribe = onSnapshot(paginatedQuery, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      if (snapshot.docs.length > 0) {
        const lastVisible = snapshot.docs[snapshot.docs.length - 1];
        setCursors(prev => ({ ...prev, [currentPage + 1]: lastVisible }));
      }

      setRestaurants(items);
      setLoading(false);
      setErrorMsg(''); // Limpiar errores si hubo éxito
    }, (error) => {
      console.error("Error Firestore:", error);
      // Aquí atrapamos el error del índice
      setRestaurants([]); // Limpiamos para no mostrar datos viejos
      setLoading(false);
      if (error.code === 'failed-precondition') {
        setErrorMsg('Falta crear índice en Firebase (Revisar consola F12)');
      }
    });

    return () => unsubscribe();
  }, [baseQuery, currentPage]);

  // Handlers
  const handleLogout = () => signOut(auth).then(() => navigate('/'));
  const handleRestaurantClick = (id) => navigate(`/restaurant/${id}`);

  const totalPages = Math.ceil(totalDocs / PAGE_SIZE) || 1;
  const handleNextPage = () => { if (currentPage < totalPages) setCurrentPage(p => p + 1); };
  const handlePrevPage = () => { if (currentPage > 1) setCurrentPage(p => p - 1); };

  return (
    <div className="home-container">
      <header className="home-header">
        <div>
          <h1 className="home-title">Hola, {userName}</h1>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>¿Qué se te antoja hoy?</p>
        </div>
        
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {userRole === 'admin' && (
            <button onClick={() => navigate('/admin')} className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.9rem', display: 'flex', gap: '8px', alignItems: 'center' }}>
              <LayoutDashboard size={18} /> Dashboard
            </button>
          )}
          {userRole === 'restaurant' && (
            <button onClick={() => navigate('/kitchen')} className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.9rem', display: 'flex', gap: '8px', alignItems: 'center' }}>
              <ChefHat size={18} /> Mi Cocina
            </button>
          )}
          <button onClick={() => navigate('/my-orders')} title="Mis Pedidos" style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-card)', cursor: 'pointer', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '500' }}>
            <ShoppingBag size={18} /> <span className="hide-mobile" style={{ fontSize: '0.9rem' }}>Mis Pedidos</span>
          </button>
          <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
          <button onClick={handleLogout} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-main)' }}><LogOut size={20} /></button>
        </div>
      </header>

      {/* FILTROS */}
      <div style={{ padding: '0 20px', marginBottom: '20px' }}>
        {/* Buscador */}
        <div style={{ position: 'relative', maxWidth: '600px', margin: '0 auto 20px auto' }}>
          <Search size={20} style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            placeholder="Buscar restaurante (Ej: Pizza, Burger)..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="auth-input"
            style={{ paddingLeft: '45px', width: '100%', borderRadius: '25px', backgroundColor: 'var(--bg-card)' }}
          />
          {searchTerm && (
            <button 
              onClick={() => setSearchTerm('')}
              style={{ position: 'absolute', right: '15px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Carrusel de Categorías con Flechas */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', position: 'relative' }}>
             
          {/* Botón Izquierda */}
          <button 
            onClick={() => scroll(-200)}
            style={{
                background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '50%', 
                width: '35px', height: '35px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', zIndex: 2, boxShadow: 'var(--shadow-sm)', color: 'var(--text-main)'
            }}
          >
            <ChevronLeft size={20}/>
          </button>

          {/* Contenedor Scrollable */}
          <div 
            ref={scrollRef}
            className="categories-scroll" 
            style={{ 
                display: 'flex', gap: '10px', overflowX: 'auto', scrollbarWidth: 'none', 
                scrollBehavior: 'smooth', flex: 1, padding: '5px 0'
            }}
          >
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                style={{
                  padding: '8px 16px', borderRadius: '20px',
                  border: selectedCategory === cat ? '2px solid var(--color-primary)' : '1px solid var(--border-color)',
                  backgroundColor: selectedCategory === cat ? 'var(--color-primary)' : 'var(--bg-card)',
                  color: selectedCategory === cat ? 'white' : 'var(--text-main)',
                  cursor: 'pointer', whiteSpace: 'nowrap', fontWeight: '500', transition: 'all 0.2s ease',
                  flexShrink: 0
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Botón Derecha */}
          <button 
            onClick={() => scroll(200)}
            style={{
                background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '50%', 
                width: '35px', height: '35px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', zIndex: 2, boxShadow: 'var(--shadow-sm)', color: 'var(--text-main)'
            }}
          >
            <ChevronRight size={20}/>
          </button>
        </div>
      </div>

      {/* GRID RESTAURANTES */}
      <div className="products-grid">
        {loading ? (
           <p style={{ gridColumn: '1/-1', textAlign: 'center', color: 'var(--text-muted)' }}>Cargando...</p>
        ) : errorMsg ? (
           <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '20px', color: 'red' }}>
              <p>{errorMsg}</p>
              <small>Abre la consola (F12) y haz clic en el enlace de Firebase.</small>
           </div>
        ) : restaurants.length === 0 ? (
           <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '50px', color: 'var(--text-muted)' }}>
              <h3>No encontramos resultados</h3>
              <p>Intenta cambiar el filtro.</p>
           </div>
        ) : (
          restaurants.map(restaurant => (
             <RestaurantCard 
               key={restaurant.id} 
               restaurant={restaurant} 
               onClick={() => handleRestaurantClick(restaurant.id)}
             />
          ))
        )}
      </div>

      {/* PAGINACIÓN */}
      {totalPages > 1 && !loading && restaurants.length > 0 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '20px', marginTop: '40px', paddingBottom: '40px' }}>
          <button onClick={handlePrevPage} disabled={currentPage === 1} style={{ padding: '10px 20px', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-card)', color: 'var(--text-main)', cursor: currentPage === 1 ? 'not-allowed' : 'pointer', opacity: currentPage === 1 ? 0.5 : 1, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ChevronLeft size={18}/> Anterior
          </button>
          <span style={{ color: 'var(--text-main)', fontWeight: 'bold' }}>Página {currentPage} de {totalPages}</span>
          <button onClick={handleNextPage} disabled={currentPage === totalPages} style={{ padding: '10px 20px', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-card)', color: 'var(--text-main)', cursor: currentPage === totalPages ? 'not-allowed' : 'pointer', opacity: currentPage === totalPages ? 0.5 : 1, display: 'flex', alignItems: 'center', gap: '8px' }}>
            Siguiente <ChevronRight size={18}/>
          </button>
        </div>
      )}
    </div>
  );
};

export default Home;