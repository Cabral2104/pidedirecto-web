import { useEffect, useState, useMemo } from 'react';
import { db, auth } from '../../firebase';
import { collection, query, where, orderBy, doc, getDoc, updateDoc, onSnapshot, limit, startAfter, getCountFromServer } from 'firebase/firestore'; 
import { useNavigate } from 'react-router-dom';
import ThemeToggle from '../../components/ui/ThemeToggle';
import { useTheme } from '../../hooks/useTheme';
// AGREGAMOS ICONOS DE PAGO: CreditCard, Banknote
import { LogOut, Settings, Edit3, BarChart3, MapPin, Store, User, Phone, ChevronLeft, ChevronRight, RefreshCw, CreditCard, Banknote } from 'lucide-react'; 
import { signOut } from 'firebase/auth';

const RestaurantOrders = () => {
  const [activeTab, setActiveTab] = useState('active'); // 'active' | 'history'
  const [restaurantId, setRestaurantId] = useState(null);
  const [restaurantName, setRestaurantName] = useState('');
  
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  // --- ESTADOS DE PAGINACIÓN Y DATOS ---
  const PAGE_SIZE = 6;
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [totalDocs, setTotalDocs] = useState(0);
  const [cursors, setCursors] = useState({ 1: null }); // Mapa de cursores

  // 1. Obtener ID del Restaurante
  useEffect(() => {
    const fetchUser = async () => {
      const user = auth.currentUser;
      if (!user) return navigate('/');
      const userDoc = await getDoc(doc(db, "users", user.uid));
      
      if (userDoc.exists()) {
         const data = userDoc.data();
         if (data.restaurantId) {
            setRestaurantId(data.restaurantId);
            const restDoc = await getDoc(doc(db, "restaurants", data.restaurantId));
            if (restDoc.exists()) setRestaurantName(restDoc.data().name);
         }
      }
    };
    fetchUser();
  }, [navigate]);

  // 2. CONSTRUIR QUERY BASE
  const baseQuery = useMemo(() => {
    if (!restaurantId) return null;
    
    if (activeTab === 'active') {
      return query(
        collection(db, "orders"),
        where("restaurantId", "==", restaurantId),
        where("status", "in", ["nuevo", "preparando", "en_camino"]), 
        orderBy("createdAt", "desc")
      );
    } else {
      return query(
        collection(db, "orders"),
        where("restaurantId", "==", restaurantId),
        where("status", "in", ["completado", "cancelado"]), 
        orderBy("createdAt", "desc")
      );
    }
  }, [restaurantId, activeTab]);

  // 3. CALCULAR TOTALES
  useEffect(() => {
    if (!baseQuery) return;
    
    const countDocs = async () => {
      try {
        const snapshot = await getCountFromServer(baseQuery);
        setTotalDocs(snapshot.data().count);
        setCurrentPage(1);
        setCursors({ 1: null }); // Reiniciar cursores
      } catch (error) {
        console.error("Error contando:", error);
      }
    };
    
    countDocs();
  }, [baseQuery]);

  // 4. LISTENER EN TIEMPO REAL (Con Paginación)
  useEffect(() => {
    if (!baseQuery) return;

    setLoading(true);

    // Definir el query paginado
    let paginatedQuery = query(baseQuery, limit(PAGE_SIZE));
    
    // Si no es la página 1, usamos el cursor guardado
    if (currentPage > 1 && cursors[currentPage]) {
      paginatedQuery = query(baseQuery, startAfter(cursors[currentPage]), limit(PAGE_SIZE));
    }

    const unsubscribe = onSnapshot(paginatedQuery, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Guardar cursor para la siguiente página
      if (snapshot.docs.length > 0) {
        const lastVisible = snapshot.docs[snapshot.docs.length - 1];
        setCursors(prev => ({
          ...prev,
          [currentPage + 1]: lastVisible
        }));
      }

      setOrders(items);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [baseQuery, currentPage]);

  // 5. ACCIONES
  const handleNextPage = () => {
    if (currentPage < Math.ceil(totalDocs / PAGE_SIZE)) {
      setCurrentPage(p => p + 1);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(p => p - 1);
    }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await updateDoc(doc(db, "orders", orderId), { status: newStatus });
      // Actualizar conteo total
      const snapshot = await getCountFromServer(baseQuery);
      setTotalDocs(snapshot.data().count);
    } catch (error) {
      console.error("Error:", error);
    }
  };

  const handleLogout = () => {
    signOut(auth).then(() => navigate('/'));
  };

  const formatMoney = (amount) => {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount);
  };

  const totalPages = Math.ceil(totalDocs / PAGE_SIZE) || 1;

  // Renderizado Tarjeta
  const renderOrderCard = (order) => (
    <div key={order.id} style={{ 
      backgroundColor: 'var(--bg-card)', 
      border: '1px solid var(--border-color)',
      borderRadius: '12px', 
      padding: '20px', 
      boxShadow: 'var(--shadow-sm)',
      transition: 'all 0.2s ease'
    }}>
      {/* 1. Header Tarjeta */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', borderBottom: '1px dashed var(--border-color)', paddingBottom: '10px' }}>
        <span style={{ fontWeight: 'bold', color: 'var(--color-primary)', fontSize: '1.1rem' }}>
          #{order.id.slice(-5).toUpperCase()}
        </span>
        <span style={{ 
          padding: '4px 10px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase',
          backgroundColor: order.status === 'completado' ? '#E8F5E9' : order.status === 'nuevo' ? '#FFF9C4' : '#E0E0E0',
          color: order.status === 'completado' ? '#2E7D32' : '#F57F17'
        }}>
          {order.status}
        </span>
      </div>

      {/* 2. Cliente */}
      <div style={{ marginBottom: '15px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
         <div style={{display:'flex', gap:'6px', alignItems:'center', marginBottom:'4px'}}>
            <User size={16}/> <strong>{order.customerName}</strong>
         </div>
         <div style={{display:'flex', gap:'6px', alignItems:'center'}}>
            <Phone size={16}/> {order.customerPhone}
         </div>
      </div>

      {/* 3. Tipo Entrega */}
      <div style={{ marginBottom: '15px', padding: '10px', backgroundColor: 'var(--bg-body)', borderRadius: '8px', borderLeft: order.orderType === 'pickup' ? '4px solid #4CAF50' : '4px solid #FF9800' }}>
         {order.orderType === 'pickup' ? (
            <div style={{display:'flex', alignItems:'center', gap:'8px', color:'#2E7D32', fontWeight:'600', fontSize:'0.9rem'}}>
               <Store size={18} /> Cliente recoge en tienda
            </div>
         ) : (
            <div>
               <div style={{display:'flex', alignItems:'center', gap:'8px', color:'#E65100', fontWeight:'600', fontSize:'0.9rem', marginBottom:'4px'}}>
                  <MapPin size={18} /> Envío a Domicilio
               </div>
               <div style={{fontSize:'0.85rem', color:'var(--text-main)', paddingLeft:'26px'}}>
                  {order.deliveryAddress || "Sin dirección"}
               </div>
            </div>
         )}
      </div>

      {/* 4. INFORMACIÓN DE PAGO (NUEVO BLOQUE) */}
      <div style={{ marginBottom: '15px', padding: '10px', backgroundColor: 'var(--bg-body)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
         <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '5px', color: 'var(--text-main)', fontWeight: 'bold', fontSize: '0.9rem' }}>
            {order.paymentMethod === 'card' ? <CreditCard size={16}/> : <Banknote size={16}/>}
            {order.paymentMethod === 'card' ? 'Tarjeta / Transf.' : 'Efectivo'}
         </div>
         
         {/* Detalle de Cambio (Solo si es Efectivo + Domicilio) */}
         {order.paymentMethod === 'cash' && order.orderType === 'delivery' && (
             <div style={{ fontSize: '0.85rem', paddingLeft: '24px', color: 'var(--text-muted)' }}>
                 <div style={{ marginBottom: '2px' }}>Paga con: <strong>{formatMoney(order.paymentAmount)}</strong></div>
                 <div style={{ color: '#2E7D32', fontWeight: 'bold', backgroundColor: '#E8F5E9', width: 'fit-content', padding: '2px 6px', borderRadius: '4px' }}>
                    Cambio: {formatMoney(order.changeRequired)}
                 </div>
             </div>
         )}
      </div>

      {/* 5. Items */}
      <div style={{ marginBottom: '15px' }}>
         {order.items.map((item, idx) => (
            <div key={idx} style={{display:'flex', justifyContent:'space-between', marginBottom:'6px', fontSize:'0.95rem'}}>
               <span style={{fontWeight:'500', color:'var(--text-main)'}}>{item.quantity}x {item.name}</span>
            </div>
         ))}
      </div>

      {/* 6. Footer y Acciones */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '15px', paddingTop: '15px', borderTop: '1px solid var(--border-color)' }}>
         <div style={{display:'flex', flexDirection:'column'}}>
            <span style={{fontSize:'0.8rem', color:'var(--text-muted)'}}>Total a Cobrar</span>
            <span style={{fontSize:'1.3rem', fontWeight:'800', color:'var(--text-main)'}}>
               {formatMoney(order.finalTotal || (order.total + order.deliveryFee))}
            </span>
         </div>

         {activeTab === 'active' && (
            <button 
               onClick={() => handleStatusChange(order.id, 'completado')}
               className="btn-primary"
               style={{ padding: '8px 16px', fontSize: '0.9rem' }}
            >
               Listo
            </button>
         )}
      </div>
    </div>
  );

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto', minHeight: '100vh' }}>
      
      {/* HEADER */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <h1 style={{ margin: 0, color: 'var(--text-main)' }}>Panel de Cocina</h1>
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>{restaurantName}</p>
        </div>
        
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          
          <button onClick={() => navigate('/kitchen/menu')} title="Menú" style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', color: 'var(--text-main)' }}>
            <Edit3 size={18} /> <span className="hide-mobile" style={{fontSize: '0.9rem', fontWeight: '600'}}>Menú</span>
          </button>

          <button onClick={() => navigate('/kitchen/analytics')} title="Reportes" style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', color: 'var(--text-main)' }}>
            <BarChart3 size={18} /> <span className="hide-mobile" style={{fontSize: '0.9rem', fontWeight: '600'}}>Reportes</span>
          </button>

          <button onClick={() => navigate('/kitchen/settings')} title="Configuración" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', padding: '8px', borderRadius: '8px', cursor: 'pointer', color: 'var(--text-main)' }}>
            <Settings size={20} />
          </button>

          <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
          <button onClick={handleLogout} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-main)' }}><LogOut /></button>
        </div>
      </header>

      {/* TABS */}
      <div style={{ display: 'flex', gap: '30px', marginBottom: '25px', borderBottom: '1px solid var(--border-color)' }}>
        <button 
          onClick={() => setActiveTab('active')}
          style={{ 
            padding: '10px 10px', background: 'none', border: 'none', 
            borderBottom: activeTab === 'active' ? '3px solid var(--color-primary)' : '3px solid transparent',
            fontWeight: activeTab === 'active' ? 'bold' : '500',
            color: activeTab === 'active' ? 'var(--color-primary)' : 'var(--text-muted)',
            cursor: 'pointer', fontSize: '1rem'
          }}
        >
          Pedidos Activos
        </button>
        <button 
          onClick={() => setActiveTab('history')}
          style={{ 
            padding: '10px 10px', background: 'none', border: 'none', 
            borderBottom: activeTab === 'history' ? '3px solid var(--color-primary)' : '3px solid transparent',
            fontWeight: activeTab === 'history' ? 'bold' : '500',
            color: activeTab === 'history' ? 'var(--color-primary)' : 'var(--text-muted)',
            cursor: 'pointer', fontSize: '1rem'
          }}
        >
          Historial
        </button>
      </div>

      {/* CONTENIDO PRINCIPAL */}
      <div>
         {/* GRID DE PEDIDOS */}
         <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '20px', minHeight: '200px' }}>
            {orders.length === 0 && !loading ? (
               <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                  <h3>No hay pedidos aquí</h3>
                  <p>En espera de nuevas órdenes.</p>
               </div>
            ) : (
               orders.map(o => renderOrderCard(o))
            )}
         </div>

         {/* BARRA DE PAGINACIÓN */}
         {totalDocs > PAGE_SIZE && (
           <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '20px', marginTop: '40px', paddingBottom: '20px' }}>
              <button 
                onClick={handlePrevPage}
                disabled={currentPage === 1 || loading}
                style={{ 
                  padding: '8px 16px', borderRadius: '8px', border: '1px solid var(--border-color)', 
                  backgroundColor: 'var(--bg-card)', 
                  color: 'var(--text-main)', 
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
                  color: 'var(--text-main)', 
                  cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                  opacity: currentPage === totalPages ? 0.5 : 1, display: 'flex', alignItems: 'center', gap: '5px'
                }}
              >
                Siguiente <ChevronRight size={16}/>
              </button>
           </div>
         )}
      </div>

    </div>
  );
};

export default RestaurantOrders;