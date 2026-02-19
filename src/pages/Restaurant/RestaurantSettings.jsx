import { useEffect, useState } from 'react';
import { db, auth, storage } from '../../firebase';
import { doc, getDoc, updateDoc, addDoc, collection } from 'firebase/firestore'; 
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useNavigate } from 'react-router-dom';
import ThemeToggle from '../../components/ui/ThemeToggle';
import { useTheme } from '../../hooks/useTheme';
import { ArrowLeft, Save, Loader, Camera, Phone, Clock, DollarSign, Store, Power } from 'lucide-react'; // Agregamos icono Power
import toast from 'react-hot-toast';

const CATEGORIES_OPTIONS = [
  "Hamburguesas", "Pizzas", "Tacos", "Sushi", "Comida Casera", 
  "Comida China", "Desayunos", "Bebidas", "Postres", "Mariscos", "Boneless & Wings"
];

const RestaurantSettings = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [restaurantId, setRestaurantId] = useState(null);
  const [isCreating, setIsCreating] = useState(false); 
  
  const [formData, setFormData] = useState({
    name: '', description: '', category: '', phone: '',
    deliveryTime: '', deliveryFee: '', image: '', 
    isOpen: true // <--- NUEVO CAMPO
  });
  
  const [imageFile, setImageFile] = useState(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const user = auth.currentUser;
        if (!user) { navigate('/'); return; }

        const userDoc = await getDoc(doc(db, "users", user.uid));
        const userData = userDoc.data();

        if (userData?.role !== 'restaurant') {
          navigate('/home');
          return;
        }

        if (userData.restaurantId) {
          setRestaurantId(userData.restaurantId);
          const restDoc = await getDoc(doc(db, "restaurants", userData.restaurantId));
          if (restDoc.exists()) {
            const data = restDoc.data();
            setFormData({
              name: data.name || '', description: data.description || '', category: data.category || '',
              phone: data.phone || '', deliveryTime: data.deliveryTime || '', deliveryFee: data.deliveryFee || '',
              image: data.image || '',
              isOpen: data.isOpen ?? true // <--- CARGAMOS EL ESTADO
            });
          }
        } else {
          setIsCreating(true); 
          toast("¡Bienvenido! Configura tu restaurante para comenzar.", { icon: '🧑‍🍳' });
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

  const handleFileChange = (e) => {
    if (e.target.files[0]) setImageFile(e.target.files[0]);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.phone || !formData.category) return toast.error("Completa los campos obligatorios");

    setSaving(true);
    
    const processSave = async () => {
        let finalImageUrl = formData.image;
        const user = auth.currentUser;
        const tempId = restaurantId || user.uid; 

        if (imageFile) {
          const storageRef = ref(storage, `restaurant-logos/${tempId}/${Date.now()}`);
          await uploadBytes(storageRef, imageFile);
          finalImageUrl = await getDownloadURL(storageRef);
        }

        if (isCreating) {
           const newRestaurantData = {
              ...formData,
              image: finalImageUrl,
              deliveryFee: Number(formData.deliveryFee),
              ownerId: user.uid,
              rating: 5.0,
              createdAt: new Date()
           };

           const docRef = await addDoc(collection(db, "restaurants"), newRestaurantData);
           await updateDoc(doc(db, "users", user.uid), { restaurantId: docRef.id });

           setRestaurantId(docRef.id);
           setIsCreating(false);
        } else {
           await updateDoc(doc(db, "restaurants", restaurantId), {
             ...formData,
             image: finalImageUrl,
             deliveryFee: Number(formData.deliveryFee)
           });
        }
    };

    toast.promise(processSave(), {
      loading: isCreating ? 'Creando tu restaurante...' : 'Guardando cambios...',
      success: isCreating ? '¡Restaurante Publicado! 🎉' : '¡Perfil actualizado!',
      error: 'Error al guardar'
    }).then(() => {
        setSaving(false);
        if(isCreating) navigate('/kitchen'); 
    }).catch((err) => {
        console.error(err);
        setSaving(false);
    });
  };

  if (loading) return <div style={{padding: '50px', textAlign: 'center'}}>Cargando...</div>;

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto', minHeight: '100vh' }}>
      
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          {!isCreating && (
             <button onClick={() => navigate('/kitchen')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
               <ArrowLeft />
             </button>
          )}
          <h1 style={{ margin: 0, color: 'var(--text-main)' }}>
             {isCreating ? 'Crear mi Restaurante' : 'Configuración'}
          </h1>
        </div>
        <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
      </header>

      {isCreating && (
         <div style={{ backgroundColor: '#E3F2FD', padding: '15px', borderRadius: '8px', marginBottom: '20px', color: '#0D47A1', display:'flex', gap:'10px', alignItems:'center' }}>
            <Store />
            <div>
               <strong>¡Bienvenido Chef!</strong>
               <p style={{margin:0, fontSize:'0.9rem'}}>Antes de recibir pedidos, necesitamos configurar el perfil público de tu negocio.</p>
            </div>
         </div>
      )}

      <div style={{ backgroundColor: 'var(--bg-card)', padding: '30px', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
        
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          <div style={{ textAlign: 'center', marginBottom: '20px' }}>
            <div style={{ position: 'relative', width: '100%', height: '200px', borderRadius: '12px', overflow: 'hidden', backgroundColor: '#eee', marginBottom: '10px' }}>
              <img 
                src={imageFile ? URL.createObjectURL(imageFile) : (formData.image || "https://via.placeholder.com/800x400?text=Sube+tu+Logo")} 
                alt="Portada" 
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <label style={{ position: 'absolute', bottom: '10px', right: '10px', backgroundColor: 'rgba(0,0,0,0.7)', color: 'white', padding: '8px 12px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.9rem' }}>
                <Camera size={18} /> {formData.image ? 'Cambiar' : 'Subir Foto'}
                <input type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />
              </label>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div className="form-group">
              <label style={{display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-main)'}}>Nombre del Negocio</label>
              <input type="text" className="auth-input" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required placeholder="Ej. Tacos El Paisa" />
            </div>

            <div className="form-group">
              <label style={{display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-main)'}}>Categoría Principal</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({...formData, category: e.target.value})}
                className="auth-input"
                style={{ width: '100%', backgroundColor: 'var(--bg-card)', color: 'var(--text-main)' }}
                required
              >
                <option value="">Selecciona una categoría...</option>
                {CATEGORIES_OPTIONS.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label style={{display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-main)'}}>Descripción Corta</label>
            <textarea className="auth-input" rows="3" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="¿Qué hace especial a tu comida?" />
          </div>

          <h3 style={{ margin: '10px 0 0 0', color: 'var(--color-primary)', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
            Datos Operativos
          </h3>

          {/* --- NUEVO: SWITCH DE ABIERTO / CERRADO --- */}
          {!isCreating && (
            <div style={{ backgroundColor: formData.isOpen ? '#E8F5E9' : '#FFEBEE', padding: '15px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: `1px solid ${formData.isOpen ? '#4CAF50' : '#F44336'}` }}>
               <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: formData.isOpen ? '#2E7D32' : '#C62828' }}>
                  <Power size={24} />
                  <div>
                     <strong style={{ display: 'block', fontSize: '1.1rem' }}>
                        {formData.isOpen ? 'Restaurante ABIERTO' : 'Restaurante CERRADO'}
                     </strong>
                     <span style={{ fontSize: '0.85rem' }}>
                        {formData.isOpen ? 'Los clientes pueden hacer pedidos ahora.' : 'Nadie podrá hacer pedidos hasta que lo abras.'}
                     </span>
                  </div>
               </div>
               
               {/* Toggle Switch Simple */}
               <label style={{ position: 'relative', display: 'inline-block', width: '50px', height: '24px' }}>
                  <input 
                     type="checkbox" 
                     checked={formData.isOpen} 
                     onChange={(e) => setFormData({...formData, isOpen: e.target.checked})}
                     style={{ opacity: 0, width: 0, height: 0 }}
                  />
                  <span style={{
                     position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0, 
                     backgroundColor: formData.isOpen ? '#4CAF50' : '#ccc', transition: '.4s', borderRadius: '34px'
                  }}>
                     <span style={{
                        position: 'absolute', height: '18px', width: '18px', left: formData.isOpen ? '28px' : '4px', 
                        bottom: '3px', backgroundColor: 'white', transition: '.4s', borderRadius: '50%'
                     }}></span>
                  </span>
               </label>
            </div>
          )}
          {/* ---------------------------------------- */}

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

          <button 
            type="submit" 
            className="btn-primary" 
            disabled={saving}
            style={{ marginTop: '20px', display: 'flex', justifyContent: 'center', gap: '10px', opacity: saving ? 0.7 : 1, width: '100%', padding: '15px', fontSize: '1.1rem' }}
          >
            {saving ? <><Loader className="spin" /> Procesando...</> : isCreating ? <><Store /> Publicar Restaurante</> : <><Save /> Guardar Cambios</>}
          </button>

        </form>
      </div>
    </div>
  );
};

export default RestaurantSettings;