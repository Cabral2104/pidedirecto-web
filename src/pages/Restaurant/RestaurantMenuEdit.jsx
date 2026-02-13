import { useEffect, useState } from 'react';
import { db, auth, storage } from '../../firebase';
import { collection, query, where, getDocs, addDoc, deleteDoc, updateDoc, doc, getDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useNavigate } from 'react-router-dom';
import ThemeToggle from '../../components/ui/ThemeToggle';
import { useTheme } from '../../hooks/useTheme';
import { ArrowLeft, Trash2, Plus, Edit, Save, Loader } from 'lucide-react';
import toast from 'react-hot-toast'; // <--- 1. IMPORTAR TOAST

const RestaurantMenuEdit = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [restaurantId, setRestaurantId] = useState(null);
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    image: '',
    popular: false
  });
  const [imageFile, setImageFile] = useState(null);

  // ... (El useEffect de permisos se queda IGUAL, no cambia nada) ...
  useEffect(() => {
    const checkPermissions = async () => {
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
        loadProducts(userData.restaurantId);
      } catch (error) {
        console.error("Error:", error);
        toast.error("Error cargando permisos"); // <--- EJEMPLO DE ERROR
      }
    };
    checkPermissions();
  }, [navigate]);

  const loadProducts = async (restId) => {
    const q = query(collection(db, "products"), where("restaurantId", "==", restId));
    const snapshot = await getDocs(q);
    setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    setLoading(false);
  };

  const handleFileChange = (e) => {
    if (e.target.files[0]) setImageFile(e.target.files[0]);
  };

  // --- FUNCIÓN GUARDAR MEJORADA CON TOAST PROMISE ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.price) return toast.error("Nombre y Precio son obligatorios");

    setUploading(true);
    
    // Usamos toast.promise para mostrar: Cargando -> Éxito -> Error automáticamente
    const savingPromise = new Promise(async (resolve, reject) => {
      try {
        let finalImageUrl = formData.image;

        if (imageFile) {
          const storageRef = ref(storage, `menu-images/${restaurantId}/${Date.now()}-${imageFile.name}`);
          await uploadBytes(storageRef, imageFile);
          finalImageUrl = await getDownloadURL(storageRef);
        }

        const productData = {
          name: formData.name,
          description: formData.description,
          price: Number(formData.price),
          category: formData.category,
          image: finalImageUrl,
          popular: formData.popular,
          restaurantId: restaurantId
        };

        if (editId) {
          await updateDoc(doc(db, "products", editId), productData);
          setEditId(null);
        } else {
          await addDoc(collection(db, "products"), { ...productData, createdAt: new Date() });
        }

        // Limpieza
        setFormData({ name: '', description: '', price: '', category: '', image: '', popular: false });
        setImageFile(null);
        document.getElementById('fileInput').value = "";
        loadProducts(restaurantId);
        
        resolve(); // ¡Éxito!
      } catch (error) {
        console.error(error);
        reject(error); // ¡Error!
      } finally {
        setUploading(false);
      }
    });

    // Esta línea hace toda la magia visual
    toast.promise(savingPromise, {
      loading: 'Guardando platillo...',
      success: '¡Platillo guardado con éxito!',
      error: 'Error al guardar el platillo',
    });
  };

  const handleEditClick = (product) => {
    setEditId(product.id);
    setFormData({
      name: product.name, description: product.description, price: product.price,
      category: product.category, image: product.image, popular: product.popular
    });
    setImageFile(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast("Modo edición activado", { icon: '✏️' }); // <--- Notificación sutil
  };

  const handleCancelEdit = () => {
    setEditId(null);
    setFormData({ name: '', description: '', price: '', category: '', image: '', popular: false });
    setImageFile(null);
  };

  // --- ELIMINAR CON CONFIRMACIÓN BONITA ---
  const handleDelete = (id) => {
    // En lugar de window.confirm, lanzamos un toast especial
    toast((t) => (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <span style={{fontWeight: 'bold'}}>¿Eliminar este platillo?</span>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            onClick={() => {
              confirmDelete(id);
              toast.dismiss(t.id); // Cierra el toast
            }}
            style={{ backgroundColor: '#D32F2F', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer' }}
          >
            Sí, eliminar
          </button>
          <button 
            onClick={() => toast.dismiss(t.id)}
            style={{ backgroundColor: '#ddd', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer' }}
          >
            Cancelar
          </button>
        </div>
      </div>
    ), { duration: 5000 }); // Se queda 5 segundos esperando respuesta
  };

  const confirmDelete = async (id) => {
    try {
      await deleteDoc(doc(db, "products", id));
      loadProducts(restaurantId);
      toast.success("Platillo eliminado");
    } catch (error) {
      toast.error("Error al eliminar");
    }
  };

  // ... (El return del componente es casi igual, solo verifica que usemos handleSubmit) ...
  return (
    <div style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto', minHeight: '100vh' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <button onClick={() => navigate('/kitchen')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
            <ArrowLeft />
          </button>
          <h1 style={{ margin: 0, color: 'var(--text-main)' }}>Mi Menú </h1>
        </div>
        <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '30px' }}>
        
        {/* FORMULARIO */}
        <div style={{ backgroundColor: 'var(--bg-card)', padding: '20px', borderRadius: '12px', height: 'fit-content', border: '1px solid var(--border-color)', position: 'sticky', top: '20px' }}>
          <h3 style={{ marginTop: 0, color: 'var(--text-main)', display: 'flex', justifyContent: 'space-between' }}>
            {editId ? '✏️ Editando Platillo' : ' Nuevo Platillo'}
            {editId && <button onClick={handleCancelEdit} style={{fontSize: '0.8rem', background: 'none', border: 'none', color: 'red', cursor: 'pointer'}}>Cancelar</button>}
          </h3>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <input type="text" placeholder="Nombre del platillo" className="auth-input" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
            <textarea placeholder="Descripción" className="auth-input" rows="3" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
            
            <div style={{ display: 'flex', gap: '10px' }}>
              <input type="number" placeholder="Precio" className="auth-input" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} required />
              <input type="text" placeholder="Categoría (Ej: Tacos)" className="auth-input" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} />
            </div>

            <div style={{ border: '1px dashed var(--border-color)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
              <label style={{ cursor: 'pointer', display: 'block', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                {imageFile ? `Archivo: ${imageFile.name}` : (formData.image ? 'Cambiar imagen (Opcional)' : '📸 Subir foto del platillo')}
                <input id="fileInput" type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />
              </label>
            </div>
            
            {formData.image && !imageFile && (
              <div style={{ fontSize: '0.8rem', color: 'var(--color-primary)' }}>Imagen actual guardada</div>
            )}

            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-main)', cursor: 'pointer' }}>
              <input type="checkbox" checked={formData.popular} onChange={e => setFormData({...formData, popular: e.target.checked})} />
              Marcar como "Popular" ⭐
            </label>

            <button type="submit" className="btn-primary" disabled={uploading} style={{ display: 'flex', justifyContent: 'center', gap: '8px', opacity: uploading ? 0.7 : 1 }}>
              {uploading ? <><Loader className="spin" size={20}/> Guardando...</> : (editId ? <><Save size={20}/> Actualizar</> : <><Plus size={20}/> Agregar</>)}
            </button>
          </form>
        </div>

        {/* LISTA DE PLATILLOS */}
        <div>
          <h3 style={{ marginTop: 0, color: 'var(--text-main)' }}>Platillos Activos ({products.length})</h3>
          
          {loading ? <p>Cargando...</p> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              {products.map(p => (
                <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '15px', backgroundColor: 'var(--bg-card)', padding: '12px', borderRadius: '8px', border: editId === p.id ? '2px solid var(--color-primary)' : '1px solid var(--border-color)', transition: 'all 0.3s' }}>
                  <img src={p.image || "https://via.placeholder.com/100?text=No+Img"} alt={p.name} style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '6px', backgroundColor: '#eee' }} />
                  <div style={{ flex: 1 }}>
                    <h4 style={{ margin: '0 0 5px 0', color: 'var(--text-main)' }}>{p.name}</h4>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>${p.price} • {p.category}</p>
                    {p.popular && <span style={{fontSize:'0.7rem', background: '#FFF3E0', color: '#FF9800', padding: '2px 6px', borderRadius: '4px'}}>Popular</span>}
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={() => handleEditClick(p)} title="Editar" style={{ background: 'var(--bg-body)', color: 'var(--text-main)', border: '1px solid var(--border-color)', padding: '8px', borderRadius: '6px', cursor: 'pointer' }}>
                      <Edit size={16} />
                    </button>
                    <button onClick={() => handleDelete(p.id)} title="Eliminar" style={{ background: '#FFEBEE', color: '#D32F2F', border: 'none', padding: '8px', borderRadius: '6px', cursor: 'pointer' }}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RestaurantMenuEdit;