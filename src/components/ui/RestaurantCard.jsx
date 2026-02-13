import { motion } from 'framer-motion';
import { Clock, Star, MapPin } from 'lucide-react';

const RestaurantCard = ({ restaurant, onClick }) => {
  return (
    <motion.div 
      className="restaurant-card"
      whileHover={{ y: -5, boxShadow: 'var(--shadow-md)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onClick={onClick}
      style={{
        backgroundColor: 'var(--bg-card)',
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
        border: '1px solid var(--border-color)',
        display: 'flex',
        flexDirection: 'column',
        cursor: 'pointer',
        transition: 'border-color 0.3s'
      }}
    >
      {/* Imagen de Portada del Negocio */}
      <div style={{ height: '160px', overflow: 'hidden', position: 'relative' }}>
        <img 
          src={restaurant.image} 
          alt={restaurant.name} 
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
        {/* Etiqueta de Categoría Principal */}
        <div style={{
          position: 'absolute',
          bottom: '10px',
          left: '10px',
          backgroundColor: 'var(--bg-card)',
          color: 'var(--text-main)',
          padding: '4px 10px',
          borderRadius: 'var(--radius-sm)',
          fontSize: '0.75rem',
          fontWeight: '600',
          boxShadow: 'var(--shadow-sm)'
        }}>
          {restaurant.category}
        </div>
      </div>

      {/* Información del Negocio */}
      <div style={{ padding: '16px', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <h3 style={{ margin: '0 0 8px 0', fontSize: '1.2rem', color: 'var(--text-main)' }}>
            {restaurant.name}
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--color-primary)', fontWeight: 'bold' }}>
            <Star size={16} fill="var(--color-primary)" />
            <span>{restaurant.rating}</span>
          </div>
        </div>
        
        <p style={{ margin: '0 0 16px 0', fontSize: '0.9rem', color: 'var(--text-muted)', flex: 1 }}>
          {restaurant.description}
        </p>
        
        {/* Metadatos (Tiempo y Ubicación) */}
        <div style={{ 
          display: 'flex', 
          gap: '16px', 
          borderTop: '1px solid var(--border-color)', 
          paddingTop: '12px',
          color: 'var(--text-muted)',
          fontSize: '0.85rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Clock size={16} />
            <span>{restaurant.deliveryTime}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <MapPin size={16} />
            <span>Envío: {new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(restaurant.deliveryFee)}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default RestaurantCard;