
import { useEffect } from 'react';

export const useDebug = () => {
  useEffect(() => {
    // Log environment info
    console.log('App version:', import.meta.env.PROD ? 'production' : 'development');
    console.log('Window location:', window.location.href);
    
    // Create a global error handler to catch unhandled errors
    window.addEventListener('error', (event) => {
      console.error('Global error caught:', event.error);
    });
    
    // Create a global promise rejection handler
    window.addEventListener('unhandledrejection', (event) => {
      console.error('Unhandled promise rejection:', event.reason);
    });
  }, []);
};
