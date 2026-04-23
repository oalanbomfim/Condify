import React, { createContext, useContext, useState } from 'react';

interface LoadingContextType {
  showLoad: (message?: string) => void;
  hideLoad: () => void;
}

const LoadingContext = createContext<LoadingContextType | undefined>(undefined);

export function LoadingProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState<{ show: boolean; message: string }>({
    show: false,
    message: 'Carregando...',
  });

  const showLoad = (message: string = 'Carregando...') => setLoading({ show: true, message });
  const hideLoad = () => setLoading({ show: false, message: '' });

  return (
    <LoadingContext.Provider value={{ showLoad, hideLoad }}>
      {children}
      {loading.show && (
        <div className="fixed inset-0 z-[9000] bg-az/80 backdrop-blur-sm flex flex-col items-center justify-center gap-4">
          <div className="w-11 h-11 border-4 border-white/30 border-t-white rounded-full animate-spin" />
          <p className="text-white font-semibold text-lg">{loading.message}</p>
        </div>
      )}
    </LoadingContext.Provider>
  );
}

export function useLoading() {
  const context = useContext(LoadingContext);
  if (!context) throw new Error('useLoading must be used within a LoadingProvider');
  return context;
}
