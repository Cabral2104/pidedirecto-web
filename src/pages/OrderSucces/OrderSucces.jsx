import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle, Home } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';
import ThemeToggle from '../../components/ui/ThemeToggle';

const OrderSuccess = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      justifyContent: 'center', 
      minHeight: '100vh', 
      padding: '20px', 
      textAlign: 'center',
      backgroundColor: 'var(--bg-body)'
    }}>
      
      <div style={{ position: 'absolute', top: '20px', right: '20px' }}>
        <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
      </div>

      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 20 }}
      >
        <CheckCircle size={100} color="var(--color-accent)" style={{ marginBottom: '20px' }} />
      </motion.div>

      <h1 style={{ color: 'var(--text-main)', fontSize: '2rem', marginBottom: '10px' }}>
        ¡Pedido Recibido!
      </h1>
      
      <p style={{ color: 'var(--text-muted)', maxWidth: '400px', marginBottom: '40px' }}>
        Tu orden ha sido enviada al restaurante. Pronto comenzarán a preparar tus alimentos.
      </p>

      <button 
        onClick={() => navigate('/home')}
        style={{
          padding: '15px 30px',
          backgroundColor: 'var(--color-primary)',
          color: 'white',
          border: 'none',
          borderRadius: '50px',
          fontSize: '1.1rem',
          fontWeight: 'bold',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          boxShadow: '0 4px 15px rgba(255, 87, 34, 0.4)'
        }}
      >
        <Home size={20} />
        Volver al Inicio
      </button>
    </div>
  );
};

export default OrderSuccess;