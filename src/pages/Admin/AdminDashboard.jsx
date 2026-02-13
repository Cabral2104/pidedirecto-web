import { useEffect, useState } from 'react';
import { db, auth } from '../../firebase';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import ThemeToggle from '../../components/ui/ThemeToggle';
import { useTheme } from '../../hooks/useTheme';
import { LogOut, DollarSign, ShoppingBag, Users, BarChart3 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const AdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalSales: 0,
    totalOrders: 0,
    activeRestaurants: 0,
    chartData: []
  });
  
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  // 1. CONTROL DE SESIÓN ROBUSTO
  // Evita que te saque al recargar la página esperando a Firebase
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          // Verificamos si es realmente ADMIN en la base de datos
          const userDoc = await getDoc(doc(db, "users", user.uid));
          
          if (userDoc.exists() && userDoc.data().role === 'admin') {
            fetchData(); // Es admin, procedemos a cargar datos
          } else {
            navigate('/home'); // No es admin, fuera
          }
        } catch (error) {
          console.error("Error verificando rol:", error);
          navigate('/home');
        }
      } else {
        navigate('/'); // No hay sesión, al login
      }
    });

    return () => unsubscribe(); // Limpieza al desmontar
  }, [navigate]);

  // 2. Procesamiento de Datos
  const fetchData = async () => {
    try {
      // A. Obtener todas las órdenes
      const ordersSnap = await getDocs(collection(db, "orders"));
      const orders = ordersSnap.docs.map(doc => doc.data());

      // B. Obtener restaurantes para contar activos
      const restSnap = await getDocs(collection(db, "restaurants"));
      
      // --- CÁLCULO DE KPIs ---
      
      // 1. Ventas Totales (Suma del total de cada orden)
      const totalSales = orders.reduce((acc, order) => acc + (order.total || 0), 0);
      
      // 2. Preparar datos para la Gráfica (Agrupar por fecha)
      const salesByDate = {};
      
      orders.forEach(order => {
        if (order.createdAt) {
          // Convertimos Timestamp a fecha corta (DD/MM)
          const date = order.createdAt.toDate().toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit' });
          salesByDate[date] = (salesByDate[date] || 0) + order.total;
        }
      });

      // Convertir objeto a array para Recharts
      // Tomamos los últimos 7 días registrados
      const chartData = Object.keys(salesByDate).map(date => ({
        name: date,
        ventas: salesByDate[date]
      })).slice(-7);

      setStats({
        totalSales,
        totalOrders: orders.length,
        activeRestaurants: restSnap.size,
        chartData
      });

    } catch (error) {
      console.error("Error calculando estadísticas:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    signOut(auth).then(() => navigate('/'));
  };

  const formatMoney = (amount) => {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount);
  };

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto', minHeight: '100vh' }}>
      {/* HEADER */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
        <div>
          <h1 style={{ margin: 0, color: 'var(--text-main)', fontSize: '2rem' }}>Dashboard Administrativo</h1>
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>Vista general del negocio</p>
        </div>
        <div style={{ display: 'flex', gap: '15px' }}>
          <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
          <button onClick={handleLogout} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-main)' }} title="Cerrar Sesión">
            <LogOut />
          </button>
        </div>
      </header>

      {loading ? (
        <div style={{ textAlign: 'center', marginTop: '50px', color: 'var(--text-muted)' }}>
            <p>Analizando datos de la empresa...</p>
        </div>
      ) : (
        <>
          {/* TARJETAS DE KPIs */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginBottom: '40px' }}>
            
            {/* Card 1: Ventas */}
            <div style={{ backgroundColor: 'var(--bg-card)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '20px', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ padding: '16px', backgroundColor: 'rgba(33, 150, 243, 0.1)', borderRadius: '50%', color: '#2196F3' }}>
                <DollarSign size={32} />
              </div>
              <div>
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: '500' }}>Ventas Totales</p>
                <h2 style={{ margin: '5px 0 0 0', color: 'var(--text-main)', fontSize: '1.8rem' }}>{formatMoney(stats.totalSales)}</h2>
              </div>
            </div>

            {/* Card 2: Pedidos */}
            <div style={{ backgroundColor: 'var(--bg-card)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '20px', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ padding: '16px', backgroundColor: 'rgba(255, 152, 0, 0.1)', borderRadius: '50%', color: '#FF9800' }}>
                <ShoppingBag size={32} />
              </div>
              <div>
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: '500' }}>Pedidos Realizados</p>
                <h2 style={{ margin: '5px 0 0 0', color: 'var(--text-main)', fontSize: '1.8rem' }}>{stats.totalOrders}</h2>
              </div>
            </div>

            {/* Card 3: Restaurantes */}
            <div style={{ backgroundColor: 'var(--bg-card)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '20px', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ padding: '16px', backgroundColor: 'rgba(76, 175, 80, 0.1)', borderRadius: '50%', color: '#4CAF50' }}>
                <Users size={32} />
              </div>
              <div>
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: '500' }}>Negocios Activos</p>
                <h2 style={{ margin: '5px 0 0 0', color: 'var(--text-main)', fontSize: '1.8rem' }}>{stats.activeRestaurants}</h2>
              </div>
            </div>

          </div>

          {/* GRÁFICA DE VENTAS */}
          <div style={{ backgroundColor: 'var(--bg-card)', padding: '30px', borderRadius: '12px', border: '1px solid var(--border-color)', height: '450px', boxShadow: 'var(--shadow-sm)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '25px' }}>
                <BarChart3 size={24} color="var(--color-primary)"/>
                <h3 style={{ margin: 0, color: 'var(--text-main)' }}>Comportamiento de Ventas (Últimos 7 días)</h3>
            </div>
            
            <ResponsiveContainer width="100%" height="90%">
              <BarChart data={stats.chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis 
                    dataKey="name" 
                    stroke="var(--text-muted)" 
                    tick={{ fill: 'var(--text-muted)' }}
                    axisLine={{ stroke: 'var(--border-color)' }}
                />
                <YAxis 
                    stroke="var(--text-muted)" 
                    tick={{ fill: 'var(--text-muted)' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value) => `$${value}`}
                />
                <Tooltip 
                  cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                  contentStyle={{ 
                    backgroundColor: 'var(--bg-card)', 
                    borderColor: 'var(--border-color)', 
                    color: 'var(--text-main)',
                    borderRadius: '8px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                  }}
                  itemStyle={{ color: 'var(--color-primary)', fontWeight: 'bold' }}
                  formatter={(value) => [formatMoney(value), 'Ventas']}
                />
                <Bar 
                    dataKey="ventas" 
                    fill="var(--color-primary)" 
                    radius={[6, 6, 0, 0]} 
                    barSize={50}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminDashboard;