import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Lock, User, ArrowRight, ChefHat, Loader } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword 
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore'; // Agregamos getDoc
import { auth, db } from '../../firebase';
import { useTheme } from '../../hooks/useTheme'; 
import ThemeToggle from '../../components/ui/ThemeToggle'; 
import './Login.css';

const Login = () => {
  const [isLogin, setIsLogin] = useState(true);
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  // Estados del formulario
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isLogin) {
        // --- INICIAR SESIÓN ---
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Consultamos el rol del usuario para saber a dónde mandarlo
        const userDoc = await getDoc(doc(db, "users", user.uid));
        
        if (userDoc.exists()) {
          const userData = userDoc.data();
          
          if (userData.role === 'restaurant') {
            navigate('/kitchen'); // Va al panel de cocina
          } else if (userData.role === 'admin') {
            navigate('/home'); // (O /admin en el futuro)
          } else {
            navigate('/home'); // Clientes normales
          }
        } else {
          // Si por alguna razón no tiene documento, lo mandamos al home por defecto
          navigate('/home');
        }

      } else {
        // --- REGISTRO ---
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Guardamos en Firestore con el rol estandarizado en INGLÉS
        await setDoc(doc(db, "users", user.uid), {
          uid: user.uid,
          nombre: name,
          email: email,
          telefono: phone || "Sin teléfono",
          role: "client", // <--- IMPORTANTE: 'client' en inglés
          fecha_registro: new Date()
        });

        navigate('/home');
      }
    } catch (err) {
      console.error(err);
      if (err.code === 'auth/invalid-credential') setError('Correo o contraseña incorrectos.');
      else if (err.code === 'auth/email-already-in-use') setError('Este correo ya está registrado.');
      else if (err.code === 'auth/weak-password') setError('La contraseña debe tener al menos 6 caracteres.');
      else setError('Ocurrió un error. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div style={{ position: 'absolute', top: '20px', right: '20px' }}>
        <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="auth-card"
      >
        <div className="auth-logo"><ChefHat size={48} /></div>
        
        <h2 className="auth-title">{isLogin ? 'Bienvenido de nuevo' : 'Únete a PideDirecto'}</h2>
        <p className="auth-subtitle">
          {isLogin ? 'Ingresa tus credenciales' : 'Crea tu cuenta y pide sin comisiones'}
        </p>

        {error && <div style={{ color: '#ff4444', marginBottom: '15px', fontSize: '0.9rem', backgroundColor: 'rgba(255,0,0,0.1)', padding: '10px', borderRadius: '5px' }}>{error}</div>}

        <form onSubmit={handleAuth}>
          {!isLogin && (
            <>
              <div className="form-group">
                <User className="input-icon" size={20} />
                <input 
                  type="text" 
                  placeholder="Nombre Completo" 
                  className="auth-input" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required={!isLogin}
                />
              </div>
              <div className="form-group">
                <span className="input-icon" style={{fontSize: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>📱</span>
                <input 
                  type="tel" 
                  placeholder="Teléfono (Para pedidos)" 
                  className="auth-input" 
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required={!isLogin}
                />
              </div>
            </>
          )}

          <div className="form-group">
            <Mail className="input-icon" size={20} />
            <input 
              type="email" 
              placeholder="Correo Electrónico" 
              className="auth-input" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <Lock className="input-icon" size={20} />
            <input 
              type="password" 
              placeholder="Contraseña" 
              className="auth-input" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? <Loader className="spin" size={20} /> : (isLogin ? 'Iniciar Sesión' : 'Crear Cuenta')}
            {!loading && <ArrowRight size={20} />}
          </button>
        </form>

        <div className="auth-switch">
          {isLogin ? '¿No tienes cuenta?' : '¿Ya tienes cuenta?'}
          <span className="link-action" onClick={() => setIsLogin(!isLogin)}>
            {isLogin ? 'Regístrate aquí' : 'Ingresa aquí'}
          </span>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;