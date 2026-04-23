import React, { useEffect, useState } from 'react';
import { db } from '@/src/lib/supabase';
import { Condominio, Aviso } from '@/src/types';
import { Info, Wrench, Shield, DollarSign, PartyPopper, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/src/lib/utils';

interface MoradorAvisosProps {
  condominio: Condominio;
}

export function MoradorAvisos({ condominio }: MoradorAvisosProps) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const rows = await db.get('avisos', `condominio_id=eq.${condominio.id}&order=urgente.desc,created_at.desc&select=*`);
        setAvisos(rows);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [condominio.id]);

  const catConfig: Record<string, { icon: any; color: string; bg: string }> = {
    geral: { icon: Info, color: 'text-az', bg: 'bg-az3' },
    manutencao: { icon: Wrench, color: 'text-amber-600', bg: 'bg-amber-100' },
    seguranca: { icon: Shield, color: 'text-red-600', bg: 'bg-red-100' },
    eventos: { icon: PartyPopper, color: 'text-green-600', bg: 'bg-green-100' },
    financeiro: { icon: DollarSign, color: 'text-purple-600', bg: 'bg-purple-100' },
  };

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="px-6 py-4 border-b border-black/5 flex items-center justify-between">
          <h3 className="font-bold text-sm uppercase tracking-wider text-gz">Mural de Avisos</h3>
          <span className="px-2.5 py-1 bg-cr2 text-gz rounded-full text-[10px] font-bold">
            {avisos.length} aviso(s)
          </span>
        </div>
        
        {avisos.length > 0 ? (
          <div className="p-6 space-y-4">
            {avisos.map((a) => {
              const config = catConfig[a.categoria] || catConfig.geral;
              const isExpanded = expandedId === a.id;
              
              return (
                <div 
                  key={a.id} 
                  className={cn(
                    "rounded-2xl p-6 relative transition-all cursor-pointer hover:opacity-90",
                    config.bg
                  )}
                  onClick={() => setExpandedId(isExpanded ? null : a.id)}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      {a.urgente && (
                        <div className="inline-block bg-red-600 text-white px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider mb-4 shadow-lg">
                          URGENTE
                        </div>
                      )}
                      
                      <div className="flex items-center gap-2 mb-1">
                        <config.icon size={20} className={config.color} />
                        <h4 className="font-bold text-mr text-lg">{a.titulo}</h4>
                      </div>
                      
                      <div className="text-[10px] text-gz font-bold uppercase tracking-wider">
                        {new Date(a.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                      </div>
                    </div>
                    <div className="text-gz">
                      {isExpanded ? <ChevronUp size={24} /> : <ChevronDown size={24} />}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t border-black/5 animate-in slide-in-from-top-2 duration-300">
                      <p className="text-sm text-mr/80 leading-relaxed whitespace-pre-wrap">{a.conteudo}</p>
                      
                      {a.fotos && a.fotos.length > 0 && (
                        <div className="flex gap-2 flex-wrap mt-4">
                          {a.fotos.map((url, i) => (
                            <img 
                              key={i} 
                              src={url} 
                              className="w-24 h-24 object-cover rounded-xl border-2 border-black/10 cursor-pointer hover:scale-105 transition-transform" 
                              alt="anexo"
                              onClick={(e) => {
                                e.stopPropagation();
                                window.open(url, '_blank');
                              }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-20 text-center text-gz">
            <p className="font-semibold">Nenhum aviso no momento.</p>
          </div>
        )}
      </div>
    </div>
  );
}
