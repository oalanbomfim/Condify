import React, { useEffect, useState } from 'react';
import { db } from '@/src/lib/supabase';
import { Condominio, Morador, Aviso, Ocorrencia } from '@/src/types';
import { 
  Users, 
  Car, 
  PawPrint, 
  Calendar, 
  Megaphone, 
  MessageSquare,
  ChevronRight,
  Clock,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { formatarData } from '@/src/lib/constants';

interface MoradorDashboardProps {
  morador: Morador;
  condominio: Condominio;
  setActivePage: (page: string) => void;
}

export function MoradorDashboard({ morador, condominio, setActivePage }: MoradorDashboardProps) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [ocorrencias, setOcorrencias] = useState<Ocorrencia[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [avs, ocs] = await Promise.all([
          db.get('avisos', `condominio_id=eq.${condominio.id}&order=created_at.desc&limit=3`),
          db.get('ocorrencias', `morador_id=eq.${morador.id}&order=created_at.desc&limit=4`)
        ]);

        setAvisos(avs);
        setOcorrencias(ocs);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [condominio.id, morador.id]);

  const quickActions = [
    { id: 'mres', label: 'Nova Reserva', icon: Calendar, color: 'bg-az', textColor: 'text-white' },
    { id: 'mocorrencias', label: 'Abrir Ocorrência', icon: MessageSquare, color: 'bg-mr', textColor: 'text-white' },
    { id: 'mveiculos', label: 'Cadastrar Veículo', icon: Car, color: 'bg-dou', textColor: 'text-white' },
    { id: 'manimais', label: 'Cadastrar Animal', icon: PawPrint, color: 'bg-green-600', textColor: 'text-white' },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Welcome & Unit Info Header */}
      <div className="card bg-gradient-to-br from-mr to-blue-900 text-white overflow-hidden relative shadow-sm">
        
        {/* Condo Photo Space at the top */}
        <div className="relative w-full h-24 md:h-32 bg-black/20 group">
          <img 
            src="https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=1200&q=80" 
            alt="Foto do Condomínio" 
            className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:opacity-60 transition-opacity duration-500"
            referrerPolicy="no-referrer"
          />
          
          {/* Transparent shape with condo name */}
          <div className="absolute top-4 left-4 right-4 md:top-6 md:left-8 md:right-8 flex items-start">
            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-3 md:px-6 shadow-lg">
              <h2 className="text-sm md:text-xl font-black text-white drop-shadow-md truncate">
                {condominio.nome}
              </h2>
            </div>
          </div>
        </div>

        <div className="relative z-10 p-6 md:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white">
                Olá, <span className="text-az3">{morador.nome.split(' ')[0]}</span>! 👋
              </h1>
              <p className="text-sm text-white/80 font-medium mt-1">
                Bem-vindo ao seu portal do morador.
              </p>
            </div>
          </div>
        </div>
        <Users size={400} className="absolute -right-20 -bottom-20 text-white/5 pointer-events-none" />
      </div>

      {/* Quick Actions */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-widest text-gz">Ações Rápidas</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {quickActions.map((action) => (
            <button
              key={action.id}
              onClick={() => setActivePage(action.id)}
              className="group flex flex-col items-center justify-center p-4 bg-white rounded-2xl border border-black/5 shadow-sm hover:border-az/30 transition-all text-center space-y-2"
            >
              <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", action.color, action.textColor)}>
                <action.icon size={20} />
              </div>
              <span className="text-[10px] font-bold text-gz uppercase">{action.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Últimos Avisos */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-widest text-gz flex items-center gap-2">
            <Megaphone size={16} className="text-az" />
            Últimos Avisos
          </h3>
          <button 
            onClick={() => setActivePage('mavisos')}
            className="text-[10px] font-bold text-az uppercase hover:underline"
          >
            Ver todos
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {avisos.length > 0 ? (
            avisos.map((aviso) => (
              <div key={aviso.id} className="card p-5 hover:border-az/30 transition-colors cursor-pointer" onClick={() => setActivePage('mavisos')}>
                <div className="flex items-center gap-2 mb-2">
                  <span className={cn(
                    "px-2 py-0.5 rounded text-[9px] font-bold uppercase",
                    aviso.urgente ? "bg-red-100 text-red-600" : "bg-az3 text-az"
                  )}>
                    {aviso.urgente ? 'Urgente' : 'Normal'}
                  </span>
                  <span className="text-[10px] text-gz font-medium">{formatarData(aviso.created_at)}</span>
                </div>
                <h4 className="font-bold text-mr mb-1 line-clamp-1">{aviso.titulo}</h4>
                <p className="text-xs text-gz line-clamp-2 leading-relaxed">{aviso.conteudo}</p>
              </div>
            ))
          ) : (
            <div className="col-span-3 text-center py-10 text-gz text-xs italic bg-white rounded-3xl border border-black/5">Nenhum aviso recente.</div>
          )}
        </div>
      </div>

      {/* Minhas Ocorrências */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-widest text-gz flex items-center gap-2">
            <MessageSquare size={16} className="text-az" />
            Minhas Ocorrências
          </h3>
          <button 
            onClick={() => setActivePage('mocorrencias')}
            className="text-[10px] font-bold text-az uppercase hover:underline"
          >
            Ver todas
          </button>
        </div>
        <div className="space-y-4">
          {ocorrencias.length > 0 ? (
            ocorrencias.map((oc) => (
              <div key={oc.id} className="card p-5 hover:border-az/30 transition-colors cursor-pointer" onClick={() => setActivePage('mocorrencias')}>
                <div className="flex items-center justify-between mb-2">
                  <span className={cn(
                    "px-2 py-0.5 rounded text-[9px] font-bold uppercase flex items-center gap-1",
                    oc.status === 'aberta' ? "bg-yellow-100 text-yellow-700" :
                    oc.status === 'em_analise' ? "bg-blue-100 text-blue-700" :
                    "bg-green-100 text-green-700"
                  )}>
                    {oc.status === 'resolvida' ? <CheckCircle2 size={10} /> : <AlertCircle size={10} />}
                    {oc.status.replace('_', ' ')}
                  </span>
                  <span className="text-[10px] text-gz font-medium">{formatarData(oc.created_at)}</span>
                </div>
                <h4 className="font-bold text-mr mb-1 line-clamp-1">{oc.titulo}</h4>
              </div>
            ))
          ) : (
            <div className="text-center py-10 text-gz text-xs italic bg-white rounded-3xl border border-black/5">Nenhuma ocorrência registrada.</div>
          )}
        </div>
      </div>
    </div>
  );
}
