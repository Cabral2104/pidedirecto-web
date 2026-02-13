import { useEffect, useState, useMemo } from 'react';
import { db, auth } from '../../firebase';
import { collection, query, where, orderBy, onSnapshot, limit, startAfter, getCountFromServer } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import ThemeToggle from '../../components/ui/ThemeToggle';
import { useTheme } from '../../hooks/useTheme';
import { ArrowLeft, ShoppingBag, MapPin, Store, ChevronLeft, ChevronRight } from 'lucide-react';

const ClientOrders = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  // --- ESTADOS DE PAGINACIÓN ---
  const PAGE_SIZE = 6;
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Variables de control de paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [totalDocs, setTotalDocs] = useState(0);
  const [cursors, setCursors] = useState({ 1: null }); // Mapa para guardar dónde empieza cada página

  // 1. CONSTRUIR QUERY BASE (Mis Pedidos)
  const baseQuery = useMemo(() => {
    if (!auth.currentUser) return null;
    return query(
      collection(db, "orders"),
      where("userId", "==", auth.currentUser.uid),
      orderBy("createdAt", "desc")
    );
  }, [auth.currentUser]); // Se crea solo cuando cambia el usuario

  // 2. CALCULAR TOTAL DE PEDIDOS
  useEffect(() => {
    if (!baseQuery) return;

    const countDocs = async () => {
      try {
        const snapshot = await getCountFromServer(baseQuery);
        setTotalDocs(snapshot.data().count);
      } catch (error) {
        console.error("Error contando pedidos:", error);
      }
    };
    countDocs();
  }, [baseQuery]);

  // 3. LISTENER PAGINADO (Tiempo Real)
  useEffect(() => {
    if (!baseQuery) return;

    setLoading(true);

    // Configurar la query de la página actual
    let paginatedQuery = query(baseQuery, limit(PAGE_SIZE));
    
    // Si vamos a la página 2, 3, etc., usamos el cursor guardado
    if (currentPage > 1 && cursors[currentPage]) {
      paginatedQuery = query(baseQuery, startAfter(cursors[currentPage]), limit(PAGE_SIZE));
    }

    const unsubscribe = onSnapshot(paginatedQuery, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Guardar el último documento para usarlo como cursor de la SIGUIENTE página
      if (snapshot.docs.length > 0) {
        const lastVisible = snapshot.docs[snapshot.docs.length - 1];
        setCursors(prev => ({
          ...prev,
          [currentPage + 1]: lastVisible
        }));
      }

      setOrders(items);
      setLoading(false);
    }, (error) => {
      console.error("Error obteniendo pedidos:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [baseQuery, currentPage]); // Se ejecuta al cambiar de página

  // --- ACCIONES DE PAGINACIÓN ---
  const totalPages = Math.ceil(totalDocs / PAGE_SIZE) || 1;

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(p => p + 1);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage(p => p - 1);
  };

  // --- FORMATOS Y AUXILIARES ---
  const formatMoney = (amount) => {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount);
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    return timestamp.toDate().toLocaleDateString('es-MX', { 
      day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' 
    });
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'nuevo': return '#FFC107'; 
      case 'completado': return '#4CAF50'; 
      case 'cancelado': return '#F44336'; 
      default: return '#9E9E9E';
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto', minHeight: '100vh' }}>
      
      {/* HEADER */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <button 
          onClick={() => navigate('/home')} 
          style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', gap: '8px', color: 'var(--text-muted)' }}
        >
          <ArrowLeft /> Volver al Inicio
        </button>
        <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
      </header>

      <h1 style={{ color: 'var(--text-main)', marginBottom: '20px' }}>Mis Pedidos</h1>

      {loading && orders.length === 0 ? (
        <p>Cargando historial...</p>
      ) : orders.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '50px', color: 'var(--text-muted)' }}>
          <ShoppingBag size={64} style={{ opacity: 0.5, marginBottom: '10px' }} />
          <h3>Aún no has hecho pedidos</h3>
          <button 
            onClick={() => navigate('/home')}
            className="btn-primary"
            style={{ marginTop: '10px' }}
          >
            Ir a pedir comida
          </button>
        </div>
      ) : (
        <div>
          {/* LISTA DE PEDIDOS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {orders.map(order => (
              <div key={order.id} style={{ 
                backgroundColor: 'var(--bg-card)', 
                borderRadius: '12px', 
                padding: '20px', 
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-sm)',
                animation: 'fadeIn 0.3s ease'
              }}>
                {/* Header Tarjeta */}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                  <div>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{formatDate(order.createdAt)}</span>
                      <div style={{ fontWeight: 'bold', color: 'var(--text-main)' }}>#{order.id.slice(-5).toUpperCase()}</div>
                  </div>
                  <div style={{ 
                    padding: '5px 12px', 
                    borderRadius: '20px', 
                    backgroundColor: getStatusColor(order.status) + '20', 
                    color: getStatusColor(order.status),
                    fontWeight: 'bold',
                    fontSize: '0.8rem',
                    height: 'fit-content',
                    textTransform: 'uppercase'
                  }}>
                    {order.status}
                  </div>
                </div>

                {/* Items */}
                <div style={{ marginBottom: '15px' }}>
                  {order.items.map((item, idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px', fontSize: '0.95rem' }}>
                      <span style={{color: 'var(--text-main)'}}>{item.quantity}x {item.name}</span>
                      <span style={{color: 'var(--text-muted)'}}>{formatMoney(item.price * item.quantity)}</span>
                    </div>
                  ))}
                </div>

                {/* Footer */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed var(--border-color)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                      {order.orderType === 'delivery' ? <MapPin size={16}/> : <Store size={16}/>}
                      {order.orderType === 'delivery' ? 'Envío a Domicilio' : 'Recoger en Tienda'}
                  </div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--text-main)' }}>
                      {formatMoney(order.finalTotal || order.total)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* CONTROLES DE PAGINACIÓN */}
          {totalDocs > PAGE_SIZE && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '20px', marginTop: '30px', paddingBottom: '20px' }}>
              <button 
                onClick={handlePrevPage}
                disabled={currentPage === 1 || loading}
                style={{ 
                  padding: '8px 16px', borderRadius: '8px', border: '1px solid var(--border-color)', 
                  backgroundColor: 'var(--bg-card)', 
                  color: 'var(--text-main)', // Corrección Modo Oscuro
                  cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                  opacity: currentPage === 1 ? 0.5 : 1, display: 'flex', alignItems: 'center', gap: '5px'
                }}
              >
                <ChevronLeft size={16}/> Anterior
              </button>
              
              <span style={{ color: 'var(--text-main)', fontWeight: 'bold' }}>
                 Página {currentPage} de {totalPages}
              </span>

              <button 
                onClick={handleNextPage}
                disabled={currentPage === totalPages || loading}
                style={{ 
                  padding: '8px 16px', borderRadius: '8px', border: '1px solid var(--border-color)', 
                  backgroundColor: 'var(--bg-card)', 
                  color: 'var(--text-main)', // Corrección Modo Oscuro
                  cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                  opacity: currentPage === totalPages ? 0.5 : 1, display: 'flex', alignItems: 'center', gap: '5px'
                }}
              >
                Siguiente <ChevronRight size={16}/>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ClientOrders;