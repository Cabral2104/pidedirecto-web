import { useEffect, useState } from 'react';
import { db, auth, storage } from '../../firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useNavigate } from 'react-router-dom';
import ThemeToggle from '../../components/ui/ThemeToggle';
import { useTheme } from '../../hooks/useTheme';
import { ArrowLeft, Save, Loader, Camera, Phone, Clock, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';

const RestaurantSettings = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [restaurantId, setRestaurantId] = useState(null);
  
  // Estado del Formulario
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    phone: '',        // Vital para WhatsApp
    deliveryTime: '', // Ej: 30-40 min
    deliveryFee: '',  // Ej: 35
    image: ''
  });
  
  const [imageFile, setImageFile] = useState(null);

  // 1. Cargar Datos del Restaurante
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const user = auth.currentUser;
        if (!user) { navigate('/'); return; }

        const userDoc = await getDoc(doc(db, "users", user.uid));
        const userData = userDoc.data();

        if (userData?.role !== 'restaurant' || !userData?.restaurantId) {
          navigate('/home');
          return;
        }

        setRestaurantId(userData.restaurantId);

        // Obtener datos actuales del restaurante
        const restDoc = await getDoc(doc(db, "restaurants", userData.restaurantId));
        if (restDoc.exists()) {
          const data = restDoc.data();
          setFormData({
            name: data.name || '',
            description: data.description || '',
            category: data.category || '',
            phone: data.phone || '',
            deliveryTime: data.deliveryTime || '',
            deliveryFee: data.deliveryFee || '',
            image: data.image || ''
          });
        }
      } catch (error) {
        toast.error("Error cargando configuración");
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, [navigate]);

  // 2. Manejar Archivo de Imagen
  const handleFileChange = (e) => {
    if (e.target.files[0]) setImageFile(e.target.files[0]);
  };

  // 3. Guardar Cambios
  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.phone) return toast.error("Nombre y Teléfono son obligatorios");

    setSaving(true);
    const savePromise = new Promise(async (resolve, reject) => {
      try {
        let finalImageUrl = formData.image;

        // Si hay nueva imagen, subirla
        if (imageFile) {
          const storageRef = ref(storage, `restaurant-logos/${restaurantId}/${Date.now()}`);
          await uploadBytes(storageRef, imageFile);
          finalImageUrl = await getDownloadURL(storageRef);
        }

        // Actualizar Firestore
        await updateDoc(doc(db, "restaurants", restaurantId), {
          ...formData,
          image: finalImageUrl,
          deliveryFee: Number(formData.deliveryFee) // Asegurar que sea número
        });

        resolve();
      } catch (error) {
        reject(error);
      } finally {
        setSaving(false);
      }
    });

    toast.promise(savePromise, {
      loading: 'Actualizando perfil...',
      success: '¡Perfil actualizado!',
      error: 'Error al guardar cambios'
    });
  };

  if (loading) return <div style={{padding: '50px', textAlign: 'center'}}>Cargando configuración...</div>;

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto', minHeight: '100vh' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <button onClick={() => navigate('/kitchen')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
            <ArrowLeft />
          </button>
          <h1 style={{ margin: 0, color: 'var(--text-main)' }}>Configuración</h1>
        </div>
        <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
      </header>

      <div style={{ backgroundColor: 'var(--bg-card)', padding: '30px', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
        
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* SECCIÓN IMAGEN */}
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <div style={{ position: 'relative', width: '100%', height: '200px', borderRadius: '12px', overflow: 'hidden', backgroundColor: '#eee', marginBottom: '10px' }}>
              <img 
                src={imageFile ? URL.createObjectURL(imageFile) : (formData.image || "https://via.placeholder.com/800x400?text=Sin+Imagen")} 
                alt="Portada" 
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <label style={{ position: 'absolute', bottom: '10px', right: '10px', backgroundColor: 'rgba(0,0,0,0.7)', color: 'white', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.9rem' }}>
                <Camera size={18} /> Cambiar Portada
                <input type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />
              </label>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>Esta imagen aparecerá en la lista de restaurantes.</p>
          </div>

          {/* DATOS BÁSICOS */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div className="form-group">
              <label style={{display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-main)'}}>Nombre del Negocio</label>
              <input type="text" className="auth-input" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
            </div>
            <div className="form-group">
              <label style={{display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-main)'}}>Categoría (Ej: Pizzas)</label>
              <input type="text" className="auth-input" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} />
            </div>
          </div>

          <div className="form-group">
            <label style={{display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-main)'}}>Descripción Corta</label>
            <textarea className="auth-input" rows="3" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
          </div>

          {/* DATOS OPERATIVOS (IMPORTANTE) */}
          <h3 style={{ margin: '10px 0 0 0', color: 'var(--color-primary)', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
            Datos Operativos
          </h3>

          <div className="form-group">
            <label style={{display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-main)'}}>
              <Phone size={18} /> Teléfono para WhatsApp (Sin +)
            </label>
            <input 
              type="number" 
              placeholder="Ej: 528661234567" 
              className="auth-input" 
              value={formData.phone} 
              onChange={e => setFormData({...formData, phone: e.target.value})} 
              required 
              style={{ borderColor: formData.phone ? 'var(--border-color)' : 'red' }}
            />
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '5px' }}>
              A este número llegarán los pedidos. Debe incluir clave lada y país (Ej: 52 para México).
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div className="form-group">
              <label style={{display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-main)'}}>
                <Clock size={18} /> Tiempo de Entrega
              </label>
              <input type="text" placeholder="Ej: 30-45 min" className="auth-input" value={formData.deliveryTime} onChange={e => setFormData({...formData, deliveryTime: e.target.value})} />
            </div>
            <div className="form-group">
              <label style={{display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-main)'}}>
                <DollarSign size={18} /> Costo de Envío
              </label>
              <input type="number" placeholder="Ej: 35" className="auth-input" value={formData.deliveryFee} onChange={e => setFormData({...formData, deliveryFee: e.target.value})} />
            </div>
          </div>

          {/* BOTÓN GUARDAR */}
          <button 
            type="submit" 
            className="btn-primary" 
            disabled={saving}
            style={{ marginTop: '20px', display: 'flex', justifyContent: 'center', gap: '10px', opacity: saving ? 0.7 : 1 }}
          >
            {saving ? <><Loader className="spin" /> Guardando...</> : <><Save /> Guardar Cambios</>}
          </button>

        </form>
      </div>
    </div>
  );
};

export default RestaurantSettings;