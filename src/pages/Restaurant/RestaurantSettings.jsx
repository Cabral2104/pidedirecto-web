import { useEffect, useState } from 'react';
import { db, auth, storage } from '../../firebase';
import { doc, getDoc, updateDoc, addDoc, collection } from 'firebase/firestore'; // Importamos addDoc y collection
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useNavigate } from 'react-router-dom';
import ThemeToggle from '../../components/ui/ThemeToggle';
import { useTheme } from '../../hooks/useTheme';
import { ArrowLeft, Save, Loader, Camera, Phone, Clock, DollarSign, Store } from 'lucide-react'; // Icono Store nuevo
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
  const [isCreating, setIsCreating] = useState(false); // Nuevo estado: ¿Estamos creando o editando?
  
  const [formData, setFormData] = useState({
    name: '', description: '', category: '', phone: '',
    deliveryTime: '', deliveryFee: '', image: ''
  });
  
  const [imageFile, setImageFile] = useState(null);

  // 1. CARGAR DATOS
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

        // CASO 1: YA TIENE RESTAURANTE (EDICIÓN)
        if (userData.restaurantId) {
          setRestaurantId(userData.restaurantId);
          const restDoc = await getDoc(doc(db, "restaurants", userData.restaurantId));
          if (restDoc.exists()) {
            const data = restDoc.data();
            setFormData({
              name: data.name || '', description: data.description || '', category: data.category || '',
              phone: data.phone || '', deliveryTime: data.deliveryTime || '', deliveryFee: data.deliveryFee || '',
              image: data.image || ''
            });
          }
        } 
        // CASO 2: NO TIENE RESTAURANTE (CREACIÓN)
        else {
          setIsCreating(true); // Activamos modo creación
          toast("👋 ¡Bienvenido! Configura tu restaurante para comenzar.", { icon: '🧑‍🍳' });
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

  // 2. GUARDAR (CREAR O ACTUALIZAR)
  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.phone || !formData.category) return toast.error("Completa los campos obligatorios");

    setSaving(true);
    
    // Promesa principal
    const processSave = async () => {
        let finalImageUrl = formData.image;
        const user = auth.currentUser;

        // A. Subir Imagen (si hay nueva)
        // Nota: Si estamos creando y no hay ID aún, usaremos el UID del usuario como carpeta temporal o generamos uno
        const tempId = restaurantId || user.uid; 

        if (imageFile) {
          const storageRef = ref(storage, `restaurant-logos/${tempId}/${Date.now()}`);
          await uploadBytes(storageRef, imageFile);
          finalImageUrl = await getDownloadURL(storageRef);
        }

        // B. GUARDAR EN FIRESTORE
        if (isCreating) {
           // --- MODO CREAR ---
           const newRestaurantData = {
              ...formData,
              image: finalImageUrl,
              deliveryFee: Number(formData.deliveryFee),
              ownerId: user.uid, // Importante: Vincular al dueño
              rating: 5.0, // Rating inicial
              createdAt: new Date()
           };

           // 1. Crear documento en 'restaurants'
           const docRef = await addDoc(collection(db, "restaurants"), newRestaurantData);
           
           // 2. Actualizar al usuario con el nuevo ID
           await updateDoc(doc(db, "users", user.uid), {
             restaurantId: docRef.id
           });

           setRestaurantId(docRef.id);
           setIsCreating(false); // Ya no estamos creando, ahora editamos
        } else {
           // --- MODO EDITAR ---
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
        // Si acabamos de crear, redirigir al panel principal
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
          {/* Si está creando, no mostramos el botón volver para obligarlo a terminar */}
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
          
          {/* IMAGEN DE PORTADA */}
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

          {/* CAMPOS (Igual que antes) */}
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

          {/* DATOS OPERATIVOS */}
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
              A este número llegarán los pedidos.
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

          {/* BOTÓN GUARDAR DINÁMICO */}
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