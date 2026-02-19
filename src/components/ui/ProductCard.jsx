import { motion } from 'framer-motion';
import { Plus, Minus } from 'lucide-react';
import { useCart } from '../../context/CartContext'; 

const ProductCard = ({ product, isClosed }) => {
  const { addToCart, removeFromCart, cart } = useCart(); 

  const formatPrice = (amount) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
    }).format(amount);
  };

  // Buscar si el producto ya está en el carrito
  const cartItem = cart?.find(item => item.id === product.id);
  const quantity = cartItem ? cartItem.quantity : 0;

  return (
    <motion.div 
      className="product-card"
      whileHover={!isClosed ? { y: -5, boxShadow: 'var(--shadow-md)' } : {}}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{
        backgroundColor: 'var(--bg-card)',
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
        border: '1px solid var(--border-color)',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        opacity: isClosed ? 0.6 : 1 // Si está cerrado, se ve opaco
      }}
    >
      <div style={{ height: '180px', overflow: 'hidden', position: 'relative' }}>
        <img src={product.image || "https://via.placeholder.com/300?text=Platillo"} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        {product.popular && (
          <span style={{
            position: 'absolute', top: '10px', left: '10px', backgroundColor: 'var(--color-accent)',
            color: 'white', padding: '4px 8px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 'bold'
          }}>
            Popular
          </span>
        )}
      </div>

      <div style={{ padding: '16px', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <h3 style={{ margin: '0 0 8px 0', fontSize: '1.1rem', color: 'var(--text-main)' }}>{product.name}</h3>
        <p style={{ margin: '0 0 16px 0', fontSize: '0.9rem', color: 'var(--text-muted)', flex: 1 }}>{product.description}</p>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--color-primary)' }}>
            {formatPrice(product.price)}
          </span>
          
          {/* CONTROLES INTELIGENTES DE CARRITO */}
          {quantity > 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', backgroundColor: 'var(--bg-body)', borderRadius: '20px', padding: '4px 8px', border: '1px solid var(--border-color)' }}>
              <button onClick={() => removeFromCart(product.id)} disabled={isClosed} style={{ background: 'none', border: 'none', cursor: isClosed ? 'not-allowed' : 'pointer', color: 'var(--text-main)', display: 'flex', alignItems: 'center' }}>
                <Minus size={16}/>
              </button>
              <span style={{ fontWeight: 'bold', color: 'var(--text-main)', minWidth: '15px', textAlign: 'center' }}>
                {quantity}
              </span>
              <button onClick={() => addToCart(product, product.restaurantId)} disabled={isClosed} style={{ background: 'none', border: 'none', cursor: isClosed ? 'not-allowed' : 'pointer', color: 'var(--text-main)', display: 'flex', alignItems: 'center' }}>
                <Plus size={16}/>
              </button>
            </div>
          ) : (
             <motion.button
              whileTap={!isClosed ? { scale: 0.9 } : {}}
              onClick={() => !isClosed && addToCart(product, product.restaurantId)}
              disabled={isClosed}
              style={{
                backgroundColor: isClosed ? 'gray' : 'var(--color-primary)', color: 'white', border: 'none',
                borderRadius: '50%', width: '36px', height: '36px', display: 'flex',
                alignItems: 'center', justifyContent: 'center', cursor: isClosed ? 'not-allowed' : 'pointer'
              }}
            >
              <Plus size={20} />
            </motion.button>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default ProductCard;