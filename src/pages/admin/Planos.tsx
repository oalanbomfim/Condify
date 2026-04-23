import React, { useEffect, useState } from 'react';
import { db } from '@/src/lib/supabase';
import { Condominio, Assinatura } from '@/src/types';
import { useToast } from '@/src/components/Toast';
import { CheckCircle2, Info, Star } from 'lucide-react';
import { cn } from '@/src/lib/utils';

interface AdminPlanosProps {
  condominio: Condominio;
}

export function AdminPlanos({ condominio }: AdminPlanosProps) {
  const [assinatura, setAssinatura] = useState<Assinatura | null>(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    async function load() {
      try {
        const rows = await db.get('assinaturas', `condominio_id=eq.${condominio.id}&status=eq.ativo&order=data_vencimento.desc&limit=1&select=*`);
        if (rows && rows.length > 0) setAssinatura(rows[0]);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [condominio.id]);

  const PLANOS = [
    { id: 'basico', nome: 'Básico', preco: 149, itens: ['Até 50 unidades', '3 espaços de reserva', 'Calendário mensal', 'Gestão de moradores', 'Suporte via e-mail'] },
    { id: 'profissional', nome: 'Profissional', preco: 299, destaque: true, itens: ['Até 200 unidades', 'Espaços ilimitados', 'Calendário + horários', 'Relatórios completos', 'Suporte via chat'] },
    { id: 'empresarial', nome: 'Empresarial', preco: 499, itens: ['Até 500 unidades', 'Espaços ilimitados', 'Calendário + filtros bloco/torre', 'Relatórios avançados + exportação', 'Suporte prioritário via chat'] }
  ];

  const diasRestantes = assinatura ? Math.ceil((new Date(assinatura.data_vencimento).getTime() - new Date().getTime()) / 86400000) : 0;

  return (
    <div className="space-y-8">
      {assinatura ? (
        <div className="card p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <div className="text-2xl font-black font-display mb-1 uppercase">
              Plano {assinatura.plano}
            </div>
            <div className="text-sm text-gz">
              Renovação: <strong>{new Date(assinatura.data_vencimento).toLocaleDateString('pt-BR')}</strong>
            </div>
            {diasRestantes > 0 && diasRestantes <= 30 && (
              <div className="text-xs font-bold text-dou mt-1 uppercase tracking-wider">
                Vence em {diasRestantes} dia(s)
              </div>
            )}
          </div>
          <div className="flex gap-3">
            <span className="px-3 py-1.5 bg-green-100 text-green-700 rounded-full text-xs font-bold uppercase tracking-wider">Ativo</span>
            <button className="btn btn-primary px-6">Renovar</button>
          </div>
        </div>
      ) : (
        <div className="bg-az4 border-2 border-az3 rounded-2xl p-6 flex items-center gap-4">
          <Info className="text-az" size={24} />
          <div>
            <h4 className="font-bold text-az">Nenhuma assinatura ativa</h4>
            <p className="text-sm text-az/80">Escolha um plano abaixo para começar.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PLANOS.map((p) => {
          const isAtual = assinatura?.plano === p.id;
          return (
            <div 
              key={p.id} 
              className={cn(
                "card p-8 relative flex flex-col transition-all duration-300",
                isAtual ? "border-az bg-az4 ring-4 ring-az/5" : p.destaque ? "border-az/20" : ""
              )}
            >
              {p.destaque && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-az text-white px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest whitespace-nowrap shadow-lg">
                  Mais Popular
                </div>
              )}
              {isAtual && (
                <div className="absolute top-4 right-4">
                  <span className="px-2 py-1 bg-az text-white rounded-full text-[8px] font-black uppercase tracking-widest">Atual</span>
                </div>
              )}

              <div className="text-[10px] font-bold text-gz uppercase tracking-widest mb-2">{p.nome}</div>
              <div className="font-display text-4xl font-black mb-1">
                <span className="text-lg align-top mt-2 inline-block mr-1">R$</span>
                {p.preco}
              </div>
              <div className="text-xs text-gz mb-8">/mês por condomínio</div>

              <ul className="space-y-4 mb-10 flex-1">
                {p.itens.map((it, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-mr/80 border-b border-black/5 pb-3 last:border-0">
                    <CheckCircle2 size={16} className="text-az shrink-0 mt-0.5" />
                    {it}
                  </li>
                ))}
              </ul>

              <button className={cn("btn w-full py-3.5", isAtual ? "btn-primary" : "btn-outline")}>
                {isAtual ? 'Renovar' : 'Assinar'}
              </button>
            </div>
          );
        })}
      </div>

      <div className="bg-white border border-black/5 rounded-2xl p-6 flex items-start gap-4">
        <div className="w-10 h-10 bg-az3 text-az rounded-full flex items-center justify-center shrink-0">
          <Info size={20} />
        </div>
        <div>
          <h4 className="font-bold text-mr">Como funciona o pagamento?</h4>
          <p className="text-sm text-gz leading-relaxed">
            Ao clicar em assinar, entre em contato pelo e-mail <strong>contato@condify.com.br</strong> para ativar o plano. Integração com Mercado Pago em breve.
          </p>
        </div>
      </div>
    </div>
  );
}
