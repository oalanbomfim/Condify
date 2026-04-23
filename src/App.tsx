import React, { useState, useEffect } from 'react';
import { ToastProvider } from './components/Toast';
import { LoadingProvider } from './components/LoadingOverlay';
import { Login } from './components/Login';
import { Sidebar } from './components/Sidebar';
import { Condominio, Morador } from './types';
import { Menu } from 'lucide-react';
import { db } from './lib/supabase';

// Admin Pages
// import { AdminDashboard } from './pages/admin/Dashboard';
// import { AdminReservas } from './pages/admin/Reservas';
// ... other pages will be created in next steps

import { AdminDashboard } from './pages/admin/Dashboard';
import { AdminMoradores } from './pages/admin/Moradores';
import { AdminUnidades } from './pages/admin/Unidades';
import { AdminEspacos } from './pages/admin/Espacos';
import { AdminAvisos } from './pages/admin/Avisos';
import { AdminReservas } from './pages/admin/Reservas';
import { AdminDesistencias } from './pages/admin/Desistencias';
import { AdminPix } from './pages/admin/Pix';
import { AdminPlanos } from './pages/admin/Planos';
import { AdminConfig } from './pages/admin/Config';
import { AdminEnquetes } from './pages/admin/Enquetes';
import { AdminOcorrencias } from './pages/admin/Ocorrencias';
import { AdminColaboradores } from './pages/admin/Colaboradores';

import { MoradorReserva } from './pages/morador/Reserva';
import { MoradorHistorico } from './pages/morador/Historico';
import { MoradorAvisos } from './pages/morador/Avisos';
import { MoradorPerfil } from './pages/morador/Perfil';
import { MoradorEnquetes } from './pages/morador/Enquetes';
import { MoradorOcorrencias } from './pages/morador/Ocorrencias';
import { MoradorAnimais } from './pages/morador/Animais';
import { MoradorVeiculos } from './pages/morador/Veiculos';
import { MoradorMoradores } from './pages/morador/Moradores';
import { MoradorDashboard } from './pages/morador/Dashboard';
import { MoradorColaboradores } from './pages/morador/Colaboradores';

import { PrimeiroAcesso } from './components/PrimeiroAcesso';

import { Landing } from './pages/Landing';

export default function App() {
  const [session, setSession] = useState<{
    role: 'admin' | 'morador';
    user: any;
    condominio: Condominio;
  } | null>(null);
  const [activePage, setActivePage] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [pendingCounts, setPendingCounts] = useState({ ocorrencias: 0, reservas: 0 });
  const [subscription, setSubscription] = useState<any>(null);
  const [showLogin, setShowLogin] = useState(false);

  useEffect(() => {
    if (session?.role === 'admin') {
      const fetchPending = async () => {
        try {
          // Get spaces first to filter reservations
          const esps = await db.get('espacos', `condominio_id=eq.${session.condominio.id}&select=id`);
          const espacoIds = esps.map((e: any) => e.id);
          
          const [ocs, res, subs] = await Promise.all([
            db.get('ocorrencias', `condominio_id=eq.${session.condominio.id}&status=in.(aberta,em_analise)&select=id`),
            espacoIds.length > 0 
              ? db.get('reservas', `espaco_id=in.(${espacoIds.join(',')})&status=in.(aguardando_pagamento,aguardando_confirmacao,aguardando_aprovacao)&select=id`)
              : Promise.resolve([]),
            db.get('assinaturas', `condominio_id=eq.${session.condominio.id}&status=eq.ativo&order=data_vencimento.desc&limit=1&select=*`)
          ]);
          
          setPendingCounts({
            ocorrencias: ocs.length,
            reservas: res.length
          });

          if (subs && subs.length > 0) {
            setSubscription(subs[0]);
          } else {
            setSubscription(null);
          }
        } catch (err) {
          console.error('Error fetching pending counts:', err);
        }
      };
      fetchPending();
      // Refresh every 5 minutes
      const interval = setInterval(fetchPending, 5 * 60 * 1000);
      return () => clearInterval(interval);
    }
  }, [session]);

  const handleLogin = (role: 'admin' | 'morador', user: any, condominio: Condominio) => {
    setSession({ role, user, condominio });
    setActivePage(role === 'admin' ? 'dash' : 'mdash');
  };

  const handleLogout = () => {
    setSession(null);
    setActivePage('');
    setShowLogin(false);
  };

  if (!session) {
    if (showLogin) {
      return (
        <ToastProvider>
          <LoadingProvider>
            <div className="relative">
              <button 
                onClick={() => setShowLogin(false)}
                className="absolute top-6 left-6 z-50 btn btn-outline bg-white/50 backdrop-blur-sm"
              >
                Voltar para o Início
              </button>
              <Login onLogin={handleLogin} />
            </div>
          </LoadingProvider>
        </ToastProvider>
      );
    }

    return (
      <ToastProvider>
        <LoadingProvider>
          <Landing onGoToLogin={() => setShowLogin(true)} />
        </LoadingProvider>
      </ToastProvider>
    );
  }

  if (session.role === 'morador' && session.user.primeiro_acesso) {
    return (
      <ToastProvider>
        <LoadingProvider>
          <PrimeiroAcesso 
            morador={session.user} 
            onComplete={(newMorador) => setSession({ ...session, user: newMorador })} 
          />
        </LoadingProvider>
      </ToastProvider>
    );
  }

  const renderPage = () => {
    if (session.role === 'admin') {
      switch (activePage) {
        case 'dash': return <AdminDashboard condominio={session.condominio} />;
        case 'unidades': return <AdminUnidades condominio={session.condominio} />;
        case 'reservas': return <AdminReservas condominio={session.condominio} />;
        case 'desistencias': return <AdminDesistencias condominio={session.condominio} />;
        case 'moradores': return <AdminMoradores condominio={session.condominio} />;
        case 'espacos': return <AdminEspacos condominio={session.condominio} />;
        case 'avisos': return <AdminAvisos condominio={session.condominio} />;
        case 'enquetes': return <AdminEnquetes condominio={session.condominio} />;
        case 'ocorrencias': return <AdminOcorrencias condominio={session.condominio} />;
        case 'colaboradores': return <AdminColaboradores condominio={session.condominio} />;
        case 'pix': return <AdminPix condominio={session.condominio} />;
        case 'planos': return <AdminPlanos condominio={session.condominio} />;
        case 'config': return <AdminConfig condominio={session.condominio} />;
        case 'relatorio_gestao': return <div className="text-gz text-center py-20">Relatórios de Gestão em desenvolvimento...</div>;
        case 'relatorio_financeiro': return <div className="text-gz text-center py-20">Relatórios Financeiros em desenvolvimento...</div>;
        case 'relatorio_conta': return <div className="text-gz text-center py-20">Relatórios da Conta em desenvolvimento...</div>;
        default: return <div className="text-gz text-center py-20">Página {activePage} em desenvolvimento...</div>;
      }
    } else {
      switch (activePage) {
        case 'mdash': return <MoradorDashboard morador={session.user} condominio={session.condominio} setActivePage={setActivePage} />;
        case 'mres': return <MoradorReserva morador={session.user} condominio={session.condominio} />;
        case 'mhist': return <MoradorHistorico morador={session.user} condominio={session.condominio} />;
        case 'mavisos': return <MoradorAvisos condominio={session.condominio} />;
        case 'menquetes': return <MoradorEnquetes morador={session.user} />;
        case 'mocorrencias': return <MoradorOcorrencias morador={session.user} condominio={session.condominio} />;
        case 'manimais': return <MoradorAnimais morador={session.user} />;
        case 'mveiculos': return <MoradorVeiculos morador={session.user} />;
        case 'mmoradores': return <MoradorMoradores morador={session.user} condominio={session.condominio} />;
        case 'mcolaboradores': return <MoradorColaboradores condominio={session.condominio} />;
        case 'mperf': return <MoradorPerfil morador={session.user} />;
        default: return <div className="text-gz text-center py-20">Página {activePage} em desenvolvimento...</div>;
      }
    }
  };

  return (
    <ToastProvider>
      <LoadingProvider>
        <div className="flex h-screen overflow-hidden bg-cr">
          <Sidebar
            role={session.role}
            user={session.user}
            condominio={session.condominio}
            activePage={activePage}
            setActivePage={setActivePage}
            onLogout={handleLogout}
            isOpen={isSidebarOpen}
            setIsOpen={setIsSidebarOpen}
            pendingCounts={pendingCounts}
            plano={subscription?.plano}
          />

          <main className="flex-1 flex flex-col min-w-0 overflow-hidden md:ml-64">
            <header className="h-16 bg-white border-b border-black/5 flex items-center justify-between px-6 shadow-sm z-10">
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => setIsSidebarOpen(true)}
                  className="p-2 bg-mr text-white rounded-lg md:hidden"
                >
                  <Menu size={20} />
                </button>
                <h1 className="font-display text-xl font-black text-mr">
                  {activePage === 'dash' && 'Visão Geral'}
                  {activePage === 'unidades' && 'Explorador de Unidades'}
                  {activePage === 'reservas' && 'Reservas'}
                  {activePage === 'desistencias' && 'Desistências'}
                  {activePage === 'avisos' && 'Mural de Avisos'}
                  {activePage === 'enquetes' && 'Enquetes e Votações'}
                  {activePage === 'ocorrencias' && 'Ocorrências'}
                  {activePage === 'colaboradores' && 'Colaboradores'}
                  {activePage === 'moradores' && 'Moradores'}
                  {activePage === 'espacos' && 'Espaços'}
                  {activePage === 'pix' && 'Configurar PIX'}
                  {activePage === 'planos' && 'Planos e Assinatura'}
                  {activePage === 'config' && 'Configurações'}
                  {activePage === 'relatorio_gestao' && 'Relatórios de Gestão'}
                  {activePage === 'relatorio_financeiro' && 'Relatórios Financeiros'}
                  {activePage === 'relatorio_conta' && 'Relatórios da Conta'}
                  {activePage === 'mdash' && 'Início'}
                  {activePage === 'mres' && 'Fazer Reserva'}
                  {activePage === 'mhist' && 'Minhas Reservas'}
                  {activePage === 'mavisos' && 'Mural de Avisos'}
                  {activePage === 'menquetes' && 'Enquetes'}
                  {activePage === 'mocorrencias' && 'Ocorrências'}
                  {activePage === 'manimais' && 'Meus Animais'}
                  {activePage === 'mveiculos' && 'Meus Veículos'}
                  {activePage === 'mmoradores' && 'Moradores da Unidade'}
                  {activePage === 'mcolaboradores' && 'Colaboradores'}
                  {activePage === 'mperf' && 'Meu Perfil'}
                </h1>
              </div>
            </header>

            <div className="flex-1 overflow-y-auto p-6">
              {renderPage()}
            </div>
          </main>
        </div>
      </LoadingProvider>
    </ToastProvider>
  );
}

