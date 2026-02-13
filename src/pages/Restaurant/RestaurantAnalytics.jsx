import { useEffect, useState } from 'react';
import { db, auth } from '../../firebase';
import { collection, query, where, getDocs, orderBy, limit, doc, getDoc } from 'firebase/firestore';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { ArrowLeft, DollarSign } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const RestaurantAnalytics = () => {
  const [metrics, setMetrics] = useState({
    totalIncome: 0,
    paymentMethods: [],
    topDishes: []
  });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAnalytics = async () => {
      const user = auth.currentUser;
      if (!user) return;
      
      const userDoc = await getDoc(doc(db, "users", user.uid));
      if (!userDoc.exists() || !userDoc.data().restaurantId) return;
      
      const restId = userDoc.data().restaurantId;

      const q = query(
        collection(db, "orders"),
        where("restaurantId", "==", restId),
        where("status", "==", "completado"),
        orderBy("createdAt", "desc"),
        limit(100)
      );

      const snapshot = await getDocs(q);
      const orders = snapshot.docs.map(d => d.data());

      const income = orders.reduce((acc, curr) => acc + curr.finalTotal, 0);

      const paymentCounts = { cash: 0, card: 0 };
      orders.forEach(o => {
        const method = o.paymentMethod || 'cash';
        paymentCounts[method] = (paymentCounts[method] || 0) + 1;
      });
      const paymentData = [
        { name: 'Efectivo', value: paymentCounts.cash },
        { name: 'Tarjeta', value: paymentCounts.card }
      ];

      const dishCounts = {};
      orders.forEach(o => {
        o.items.forEach(item => {
          dishCounts[item.name] = (dishCounts[item.name] || 0) + item.quantity;
        });
      });
      
      const topDishes = Object.entries(dishCounts)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      setMetrics({ totalIncome: income, paymentMethods: paymentData, topDishes });
      setLoading(false);
    };

    fetchAnalytics();
  }, []);

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto', minHeight: '100vh' }}>
       <button onClick={() => navigate('/kitchen')} style={{marginBottom: '20px', background:'none', border:'none', cursor:'pointer', display: 'flex', alignItems: 'center', gap: '5px', color: 'var(--text-muted)'}}>
         <ArrowLeft size={20}/> Volver al Panel
       </button>
       
       <h1 style={{color: 'var(--text-main)'}}>Reporte de Rendimiento</h1>
       <p style={{color: 'var(--text-muted)'}}>Análisis de los últimos 100 pedidos completados.</p>

       {loading ? <p>Calculando estadísticas...</p> : (
         <div style={{ display: 'flex', flexDirection: 'column', gap: '30px', marginTop: '30px' }}>
            
            {/* 1. TARJETA DE INGRESOS */}
            <div style={{ backgroundColor: 'var(--bg-card)', padding: '25px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '20px', boxShadow: 'var(--shadow-sm)', border: '1px solid var(--border-color)' }}>
               <div style={{ background: '#E3F2FD', padding: '15px', borderRadius: '50%', color: '#2196F3' }}>
                  <DollarSign size={32}/>
               </div>
               <div>
                 <h3 style={{margin: '0 0 5px 0', color: 'var(--text-muted)', fontSize: '0.9rem'}}>Ingresos Totales (Muestra)</h3>
                 <h1 style={{margin:0, color: 'var(--text-main)', fontSize: '2rem'}}>${new Intl.NumberFormat('es-MX').format(metrics.totalIncome)}</h1>
               </div>
            </div>

            {/* 2. GRÁFICA TOP PLATILLOS */}
            <div style={{ backgroundColor: 'var(--bg-card)', padding: '25px', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
               <h3 style={{color: 'var(--text-main)', marginBottom: '20px'}}>Top 5 Platillos Más Vendidos</h3>
               {/* Contenedor con altura fija OBLIGATORIO para Recharts */}
               <div style={{ width: '100%', height: '300px' }}>
                 <ResponsiveContainer width="100%" height="100%">
                   <BarChart data={metrics.topDishes} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                     <XAxis type="number" hide />
                     <YAxis type="category" dataKey="name" width={150} tick={{fontSize: 12, fill: 'var(--text-muted)'}} />
                     <Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 2px 8px rgba(0,0,0,0.1)'}} />
                     <Bar dataKey="count" fill="#FF8042" radius={[0, 4, 4, 0]} barSize={30} />
                   </BarChart>
                 </ResponsiveContainer>
               </div>
            </div>

            {/* 3. GRÁFICA MÉTODOS DE PAGO */}
            <div style={{ backgroundColor: 'var(--bg-card)', padding: '25px', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
               <h3 style={{color: 'var(--text-main)', marginBottom: '20px'}}>Preferencia de Pago</h3>
               <div style={{ width: '100%', height: '300px' }}>
                 <ResponsiveContainer width="100%" height="100%">
                   <PieChart>
                     <Pie 
                        data={metrics.paymentMethods} 
                        cx="50%" cy="50%" 
                        innerRadius={60} // Hacemos un anillo (Donut chart) se ve más moderno
                        outerRadius={100} 
                        paddingAngle={5}
                        dataKey="value" 
                        label
                      >
                       {metrics.paymentMethods.map((entry, index) => (
                         <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="var(--bg-card)" strokeWidth={2} />
                       ))}
                     </Pie>
                     <Tooltip />
                   </PieChart>
                 </ResponsiveContainer>
               </div>
               <div style={{textAlign:'center', fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '-20px'}}>
                  Efectivo vs Tarjeta
               </div>
            </div>

         </div>
       )}
    </div>
  );
};

export default RestaurantAnalytics;