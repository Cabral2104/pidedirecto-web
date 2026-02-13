import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { useCart } from '../../context/CartContext'; // <-- Importamos el Hook

const ProductCard = ({ product }) => {
  const { addToCart } = useCart(); // <-- Extraemos la función

  const formatPrice = (amount) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
    }).format(amount);
  };

  const handleAdd = () => {
    // Le pasamos el producto completo y el ID del restaurante al que pertenece
    addToCart(product, product.restaurantId);
  };

  return (
    <motion.div 
      className="product-card"
      whileHover={{ y: -5, boxShadow: 'var(--shadow-md)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{
        backgroundColor: 'var(--bg-card)',
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
        border: '1px solid var(--border-color)',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative'
      }}
    >
      <div style={{ height: '180px', overflow: 'hidden', position: 'relative' }}>
        <img src={product.image} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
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
          
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={handleAdd} // <-- Conectamos el evento click
            style={{
              backgroundColor: 'var(--color-primary)', color: 'white', border: 'none',
              borderRadius: '50%', width: '36px', height: '36px', display: 'flex',
              alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
            }}
          >
            <Plus size={20} />
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
};

export default ProductCard;