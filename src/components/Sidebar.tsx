import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  Calendar, 
  Clock, 
  ClipboardList, 
  Megaphone, 
  Users, 
  Building2,
  Home, 
  Settings, 
  CreditCard, 
  ChevronRight,
  LogOut,
  Menu,
  X,
  MessageSquare,
  PawPrint,
  Car,
  FileText
} from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { Condominio } from '@/src/types';

interface SidebarLink {
  id: string;
  label: string;
  icon: any;
  section: string;
  badge?: number;
}

interface SidebarProps {
  role: 'admin' | 'morador';
  user: any;
  condominio: Condominio;
  activePage: string;
  setActivePage: (page: string) => void;
  onLogout: () => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  pendingCounts?: { ocorrencias: number; reservas: number };
  plano?: string;
}

export function Sidebar({ 
  role, 
  user, 
  condominio, 
  activePage, 
  setActivePage, 
  onLogout,
  isOpen,
  setIsOpen,
  pendingCounts = { ocorrencias: 0, reservas: 0 },
  plano
}: SidebarProps) {
  
  const adminLinks: SidebarLink[] = [
    { id: 'dash', label: 'Visão Geral', icon: LayoutDashboard, section: 'Início' },
    { id: 'reservas', label: 'Reservas', icon: Calendar, section: 'Gestão', badge: pendingCounts.reservas },
    { id: 'desistencias', label: 'Desistências', icon: ClipboardList, section: 'Gestão' },
    { id: 'avisos', label: 'Mural de Avisos', icon: Megaphone, section: 'Gestão' },
    { id: 'moradores', label: 'Moradores', icon: Users, section: 'Gestão' },
    { id: 'colaboradores', label: 'Colaboradores', icon: Users, section: 'Gestão' },
    { id: 'unidades', label: 'Unidades', icon: Building2, section: 'Gestão' },
    { id: 'espacos', label: 'Espaços', icon: Home, section: 'Gestão' },
    { id: 'enquetes', label: 'Enquetes', icon: ClipboardList, section: 'Gestão' },
    { id: 'ocorrencias', label: 'Ocorrências', icon: MessageSquare, section: 'Gestão', badge: pendingCounts.ocorrencias },
    { id: 'relatorio_gestao', label: 'Relatório', icon: FileText, section: 'Gestão' },
    { id: 'pix', label: 'Configurar PIX', icon: CreditCard, section: 'Financeiro' },
    { id: 'relatorio_financeiro', label: 'Relatório', icon: FileText, section: 'Financeiro' },
    { id: 'planos', label: 'Planos e Assinatura', icon: CreditCard, section: 'Conta' },
    { id: 'config', label: 'Configurações', icon: Settings, section: 'Conta' },
    { id: 'relatorio_conta', label: 'Relatório', icon: FileText, section: 'Conta' },
  ];

  const moradorLinks: SidebarLink[] = [
    { id: 'mdash', label: 'Início', icon: LayoutDashboard, section: 'Início' },
    { id: 'mavisos', label: 'Mural de Avisos', icon: Megaphone, section: 'Comunidade' },
    { id: 'menquetes', label: 'Enquetes', icon: ClipboardList, section: 'Comunidade' },
    { id: 'mres', label: 'Fazer Reserva', icon: Calendar, section: 'Reservas' },
    { id: 'mhist', label: 'Minhas Reservas', icon: Clock, section: 'Reservas' },
    { id: 'mocorrencias', label: 'Ocorrências', icon: MessageSquare, section: 'Atendimento' },
    { id: 'mcolaboradores', label: 'Colaboradores', icon: Users, section: 'Comunidade' },
    { id: 'mmoradores', label: 'Moradores', icon: Users, section: 'Minha Unidade' },
    { id: 'manimais', label: 'Meus Animais', icon: PawPrint, section: 'Minha Unidade' },
    { id: 'mveiculos', label: 'Meus Veículos', icon: Car, section: 'Minha Unidade' },
    { id: 'mperf', label: 'Meu Perfil', icon: Users, section: 'Minha Unidade' },
  ];

  const [collapsedSections, setCollapsedSections] = useState<string[]>(['Gestão', 'Financeiro', 'Conta', 'Reservas', 'Atendimento', 'Comunidade', 'Minha Unidade']);

  const toggleSection = (section: string) => {
    setCollapsedSections(prev => 
      prev.includes(section) ? prev.filter(s => s !== section) : [...prev, section]
    );
  };

  const links = role === 'admin' 
    ? adminLinks.filter(link => {
        // Só mostra relatórios para os planos Profissional e Empresarial
        if (link.label === 'Relatório') {
          const p = plano?.toLowerCase();
          return p === 'profissional' || p === 'empresarial';
        }
        return true;
      }) 
    : moradorLinks;
  const sections = Array.from(new Set(links.map(l => l.section)));

  return (
    <>
      <div 
        className={cn(
          "fixed inset-0 bg-black/50 z-[399] md:hidden transition-opacity",
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={() => setIsOpen(false)}
      />
      
      <aside className={cn(
        "fixed top-0 left-0 h-full w-64 bg-mr text-white z-[400] flex flex-col transition-transform md:translate-x-0",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 font-display text-xl font-black text-blue-300 border-b border-white/10">
          Condi<span className="text-dou">fy</span>
        </div>

        <div className="p-4 bg-white/5 border-b border-white/5">
          <div className={cn(
            "inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full mb-2",
            role === 'admin' ? "bg-az text-white" : "bg-dou text-white"
          )}>
            {role === 'admin' ? 'Administrador' : 'Morador'}
          </div>
          <div className="text-sm font-semibold truncate">{user.nome}</div>
          <div className="text-[11px] opacity-50 truncate">
            {role === 'admin' ? condominio.nome : `${user.bloco ? `${user.bloco} - ` : ''}Apto ${user.apartamento}`}
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-4">
          {sections.map(section => (
            <div key={section}>
              {section !== 'Início' && (
                <button
                  onClick={() => toggleSection(section)}
                  className="w-full flex items-center justify-between px-6 py-2 text-[10px] font-bold uppercase tracking-widest text-white/30 hover:text-white/60 transition-colors"
                >
                  {section}
                  <ChevronRight size={14} className={cn("transition-transform", collapsedSections.includes(section) ? "" : "rotate-90")} />
                </button>
              )}
              {(section === 'Início' || !collapsedSections.includes(section)) && links.filter(l => l.section === section).map(link => (
                <button
                  key={link.id}
                  onClick={() => {
                    setActivePage(link.id);
                    setIsOpen(false);
                  }}
                  className={cn(
                    "w-full flex items-center justify-between px-6 py-2.5 text-sm font-medium transition-all border-l-4",
                    activePage === link.id 
                      ? "bg-az/20 border-blue-400 text-blue-200" 
                      : "border-transparent text-white/60 hover:text-white hover:bg-white/5"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <link.icon size={18} />
                    {link.label}
                  </div>
                  {link.badge !== undefined && link.badge > 0 && (
                    <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                      {link.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10">
          <button 
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 p-2.5 bg-red-500/10 text-red-300 border border-red-500/20 rounded-xl hover:bg-red-500/20 transition-all font-semibold text-sm"
          >
            <LogOut size={16} />
            Sair da conta
          </button>
        </div>
      </aside>
    </>
  );
}
