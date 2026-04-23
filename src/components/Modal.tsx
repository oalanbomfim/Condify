import React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/src/lib/utils';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
}

export function Modal({ isOpen, onClose, title, children, className }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-[500] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={cn(
        "bg-white rounded-[20px] p-8 w-full max-h-[88vh] overflow-y-auto relative animate-pop shadow-2xl", 
        !className?.includes('max-w-') && "max-w-[520px]",
        className
      )}>
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-2 bg-cr hover:bg-red-50 hover:text-red-600 rounded-full transition-colors"
        >
          <X size={18} />
        </button>
        <h2 className="font-display text-xl font-black mb-6">{title}</h2>
        {children}
      </div>
    </div>
  );
}
