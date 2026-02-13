import { useEffect, useState } from 'react';

export const useTheme = () => {
  // 1. Leemos la preferencia guardada o usamos 'light' por defecto
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'light';
  });

  // 2. Este efecto se ejecuta cada vez que cambia el 'theme'
  useEffect(() => {
    const body = document.body;
    
    if (theme === 'dark') {
      body.classList.add('dark-mode');
    } else {
      body.classList.remove('dark-mode');
    }

    // Guardamos la preferencia para el futuro
    localStorage.setItem('theme', theme);
  }, [theme]);

  // 3. Función para alternar
  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === 'light' ? 'dark' : 'light'));
  };

  return { theme, toggleTheme };
};