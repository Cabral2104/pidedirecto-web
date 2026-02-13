import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useTheme } from '../../hooks/useTheme';
import { db, auth } from '../../firebase';
import { collection, addDoc, Timestamp, doc, getDoc } from 'firebase/firestore';
import ThemeToggle from '../../components/ui/ThemeToggle';
import { ArrowLeft, Loader, MessageCircle, MapPin, Store, User, CreditCard, Banknote } from 'lucide-react';
import toast from 'react-hot-toast'; 
import './Checkout.css';

const Checkout = () => {
  const navigate = useNavigate();
  const { cart, cartTotal, clearCart, currentRestaurantId } = useCart(); 
  const { theme, toggleTheme } = useTheme();
  
  const [loading, setLoading] = useState(false);
  
  // Datos del Cliente y Restaurante
  const [customerInfo, setCustomerInfo] = useState({ name: '', phone: '' });
  const [restaurantPhone, setRestaurantPhone] = useState('');
  const [restaurantDeliveryFee, setRestaurantDeliveryFee] = useState(0);

  // --- ESTADOS DEL PEDIDO ---
  const [orderType, setOrderType] = useState('delivery'); // 'delivery' | 'pickup'
  const [address, setAddress] = useState(''); 
  const [paymentMethod, setPaymentMethod] = useState('cash'); // 'cash' | 'card'
  const [cashAmount, setCashAmount] = useState(''); // Con cuánto va a pagar
  
  // Cálculos Financieros
  const deliveryCost = orderType === 'delivery' ? Number(restaurantDeliveryFee) : 0;
  const finalTotal = cartTotal + deliveryCost;
  const changeAmount = cashAmount ? Number(cashAmount) - finalTotal : 0;

  // 1. Cargar Datos Iniciales
  useEffect(() => {
    const fetchData = async () => {
      if (auth.currentUser) {
        // A. Cargar Cliente
        const userRef = doc(db, "users", auth.currentUser.uid);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          setCustomerInfo({
            name: userSnap.data().nombre || "Cliente",
            phone: userSnap.data().telefono || ""
          });
        }

        // B. Cargar Restaurante
        if (currentRestaurantId) {
          const restRef = doc(db, "restaurants", currentRestaurantId);
          const restSnap = await getDoc(restRef);
          if (restSnap.exists()) {
             const data = restSnap.data();
             setRestaurantPhone(data.phone || ""); 
             setRestaurantDeliveryFee(data.deliveryFee || 0); 
          }
        }
      }
    };
    fetchData();
  }, [currentRestaurantId]);

  const formatMoney = (amount) => {
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount);
  };

  // 2. Generar Link de WhatsApp (TEXTO LIMPIO Y COMPLETO)
  const createWhatsAppLink = (orderId) => {
    let message = `Hola! Soy *${customerInfo.name}* y realice un pedido desde *PideDirecto*.`;
    
    // Tipo de Entrega
    if (orderType === 'pickup') {
      message += `\n\n*PASARE A RECOGER*`;
    } else {
      message += `\n\n*ENVIO A DOMICILIO*`;
      message += `\nDireccion: ${address}`;
    }

    // Detalle de Items
    message += `\n\n*DETALLE DEL PEDIDO:*`;
    cart.forEach(item => {
      message += `\n- ${item.quantity}x ${item.name}`; 
    });

    // Desglose Financiero
    message += `\n\n*TOTAL A PAGAR: ${formatMoney(finalTotal)}*`;
    
    // Información de Pago
    if (paymentMethod === 'cash') {
      message += `\nMetodo de pago: Efectivo`;
      
      // LOGICA CORRECTA: Solo mostramos cambio si es a domicilio
      if (orderType === 'delivery') {
        message += `\nPagare con: $${cashAmount}`;
        message += `\nCambio necesario: ${formatMoney(changeAmount)}`;
      } else {
        message += `\n(Pagare en caja)`;
      }
    } else {
      message += `\nMetodo de pago: Tarjeta / Transferencia`;
    }

    message += `\n\nContacto: ${customerInfo.phone}`;
    message += `\nRef: #${orderId.slice(-5).toUpperCase()}`;

    // Codificamos para URL
    return `https://wa.me/${restaurantPhone}?text=${encodeURIComponent(message)}`;
  };

  // 3. Procesar Orden
  const handlePlaceOrder = async () => {
    if (!auth.currentUser) return toast.error("Debes iniciar sesion para pedir.");
    if (!restaurantPhone) return toast.error("Error: El restaurante no tiene WhatsApp configurado.");
    
    // A) Validación Dirección
    if (orderType === 'delivery') {
      if (!address || address.trim().length < 5) {
        toast.error("La direccion es obligatoria para envios.");
        document.getElementById('addressInput')?.focus();
        return; 
      }
    }

    // B) Validación Pago en Efectivo (SOLO SI ES DOMICILIO)
    if (orderType === 'delivery' && paymentMethod === 'cash') {
      if (!cashAmount) {
        toast.error("Por favor indica con cuanto vas a pagar.");
        document.getElementById('cashInput')?.focus();
        return;
      }
      if (Number(cashAmount) < finalTotal) {
        toast.error(`El monto debe ser mayor o igual al total (${formatMoney(finalTotal)})`);
        return;
      }
    }

    setLoading(true);

    try {
      const orderData = {
        userId: auth.currentUser.uid,
        userEmail: auth.currentUser.email,
        customerName: customerInfo.name,
        customerPhone: customerInfo.phone,
        restaurantId: currentRestaurantId,
        items: cart,
        total: cartTotal,
        deliveryFee: deliveryCost,
        finalTotal: finalTotal,
        
        // Datos Logísticos y Financieros
        orderType: orderType, 
        deliveryAddress: orderType === 'delivery' ? address : 'Recoger en tienda',
        paymentMethod: paymentMethod,
        
        // Si es delivery guardamos el cambio, si es pickup va en 0
        paymentAmount: (orderType === 'delivery' && paymentMethod === 'cash') ? Number(cashAmount) : 0,
        changeRequired: (orderType === 'delivery' && paymentMethod === 'cash') ? changeAmount : 0,

        status: 'nuevo',
        createdAt: Timestamp.now(),
      };

      const docRef = await addDoc(collection(db, "orders"), orderData);
      const whatsappUrl = createWhatsAppLink(docRef.id);

      clearCart();
      window.location.href = whatsappUrl;

    } catch (error) {
      console.error("Error:", error);
      toast.error("Hubo un error tecnico al procesar el pedido.");
    } finally {
      setLoading(false);
    }
  };

  // Estilos para Grid de Botones
  const optionButtonStyle = (isSelected, color) => ({
    padding: '15px', 
    borderRadius: '12px', 
    cursor: 'pointer',
    border: isSelected ? `2px solid ${color}` : '1px solid var(--border-color)',
    backgroundColor: isSelected ? `${color}10` : 'var(--bg-card)', 
    color: isSelected ? color : 'var(--text-muted)',
    display: 'flex', 
    flexDirection: 'column', 
    alignItems: 'center', 
    gap: '8px',
    transition: 'all 0.2s ease',
    width: '100%'
  });

  return (
    <div className="checkout-container">
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <button 
          onClick={() => navigate(-1)} 
          style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', gap: '8px', color: 'var(--text-muted)' }}
        >
          <ArrowLeft /> Volver
        </button>
        <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
      </header>

      <h1 className="checkout-title">Confirmar Pedido</h1>

      {cart.length === 0 ? (
        <div className="empty-cart"><h2>Tu carrito esta vacio</h2></div>
      ) : (
        <>
          {/* --- 1. METODO DE ENTREGA --- */}
          <div style={{ marginBottom: '30px' }}>
            <h3 style={{ color: 'var(--text-main)', marginBottom: '15px', fontSize: '1.1rem' }}>Metodo de Entrega</h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              <button 
                onClick={() => setOrderType('delivery')}
                style={optionButtonStyle(orderType === 'delivery', '#FF5722')}
              >
                <MapPin size={26} />
                <span style={{fontWeight: 'bold'}}>Envio a Domicilio</span>
                <span style={{ fontSize: '0.8rem', backgroundColor: 'var(--bg-body)', padding: '2px 8px', borderRadius: '10px' }}>
                  Costo: {formatMoney(restaurantDeliveryFee)}
                </span>
              </button>

              <button 
                onClick={() => setOrderType('pickup')}
                style={optionButtonStyle(orderType === 'pickup', '#4CAF50')}
              >
                <Store size={26} />
                <span style={{fontWeight: 'bold'}}>Recoger en Tienda</span>
                <span style={{ fontSize: '0.8rem', backgroundColor: '#E8F5E9', color: '#2E7D32', padding: '2px 8px', borderRadius: '10px', fontWeight: 'bold' }}>
                  Ahorras envio
                </span>
              </button>
            </div>
          </div>

          {/* INPUT DIRECCIÓN */}
          {orderType === 'delivery' && (
            <div style={{ marginBottom: '30px', animation: 'fadeIn 0.3s ease' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: 'var(--text-main)' }}>
                Direccion de Entrega <span style={{color: 'red'}}>*</span>
              </label>
              <textarea
                id="addressInput"
                placeholder="Calle, Numero, Colonia y Referencias..."
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                rows="3"
                className="auth-input"
                style={{ width: '100%', resize: 'none', fontFamily: 'inherit', fontSize: '1rem' }}
              />
            </div>
          )}

          {/* --- 2. FORMA DE PAGO --- */}
          <div style={{ marginBottom: '30px' }}>
            <h3 style={{ color: 'var(--text-main)', marginBottom: '15px', fontSize: '1.1rem' }}>Forma de Pago</h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              <button 
                onClick={() => setPaymentMethod('cash')}
                style={optionButtonStyle(paymentMethod === 'cash', '#2196F3')}
              >
                <Banknote size={26} />
                <span style={{fontWeight: 'bold'}}>Efectivo</span>
              </button>

              <button 
                onClick={() => setPaymentMethod('card')}
                style={optionButtonStyle(paymentMethod === 'card', '#9C27B0')}
              >
                <CreditCard size={26} />
                <span style={{fontWeight: 'bold'}}>Tarjeta / Transf.</span>
              </button>
            </div>
          </div>

          {/* INPUT DINERO (Solo efectivo Y Solo si es Domicilio) */}
          {paymentMethod === 'cash' && orderType === 'delivery' && (
            <div style={{ marginBottom: '30px', animation: 'fadeIn 0.3s ease' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: 'var(--text-main)' }}>
                ¿Con cuanto vas a pagar? <span style={{color: 'red'}}>*</span>
              </label>
              <input
                id="cashInput"
                type="number"
                placeholder="Ej: 200"
                value={cashAmount}
                onChange={(e) => setCashAmount(e.target.value)}
                className="auth-input"
                style={{ width: '100%' }}
              />
              {Number(cashAmount) >= finalTotal && (
                <div style={{ marginTop: '8px', color: '#4CAF50', fontWeight: 'bold', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Banknote size={16}/> Cambio a devolver: {formatMoney(changeAmount)}
                </div>
              )}
            </div>
          )}

          {/* RESUMEN FINANCIERO */}
          <div className="checkout-summary">
            
            {/* BLOQUE DE CONTACTO */}
            <div style={{ marginBottom: '20px', padding: '12px', backgroundColor: 'var(--bg-body)', borderRadius: '8px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '12px', border: '1px solid var(--border-color)' }}>
              <div style={{backgroundColor: 'var(--bg-card)', padding: '8px', borderRadius: '50%'}}>
                 <User size={20} color="var(--text-muted)" />
              </div>
              <div>
                <div style={{fontWeight: 'bold', color: 'var(--text-main)'}}>Cliente: {customerInfo.name}</div>
                <div style={{color: 'var(--text-muted)'}}>{customerInfo.phone}</div>
              </div>
            </div>

            <div className="summary-row">
                <span>Subtotal</span>
                <span>{formatMoney(cartTotal)}</span>
            </div>
            
            <div className="summary-row" style={{ color: orderType === 'pickup' ? '#2E7D32' : 'var(--text-muted)' }}>
              <span>Envio</span>
              <span>{orderType === 'pickup' ? 'GRATIS' : formatMoney(restaurantDeliveryFee)}</span>
            </div>
            
            <div className="summary-total">
                <span>Total a Pagar</span>
                <span>{formatMoney(finalTotal)}</span>
            </div>

            <button 
              className="btn-confirm" 
              onClick={handlePlaceOrder}
              disabled={loading}
              style={{ backgroundColor: '#25D366', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }} 
            >
              {loading ? <Loader className="spin" /> : <MessageCircle fill="white" />}
              <span>Confirmar por WhatsApp</span>
            </button>
            
            <button 
                onClick={() => navigate(-1)}
                style={{ width: '100%', marginTop: '15px', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', textDecoration: 'underline' }}
            >
                Cancelar
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default Checkout;