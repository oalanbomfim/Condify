import React, { useEffect, useState } from 'react';
import { db } from '@/src/lib/supabase';
import { Morador, Enquete, OpcaoEnquete, VotoEnquete } from '@/src/types';
import { useToast } from '@/src/components/Toast';
import { useLoading } from '@/src/components/LoadingOverlay';
import { Modal } from '@/src/components/Modal';
import { BarChart3, Clock, CheckCircle2, Circle, Calendar as CalendarIcon, XCircle, Eye } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { formatarData } from '@/src/lib/constants';

interface MoradorEnquetesProps {
  morador: Morador;
}

export function MoradorEnquetes({ morador }: MoradorEnquetesProps) {
  const [enquetes, setEnquetes] = useState<Enquete[]>([]);
  const [opcoes, setOpcoes] = useState<Record<string, OpcaoEnquete[]>>({});
  const [meusVotos, setMeusVotos] = useState<Record<string, string>>({}); // enquete_id -> opcao_id
  const [results, setResults] = useState<Record<string, Record<string, number>>>({}); // enquete_id -> {opcao_id -> count}
  const [loading, setLoading] = useState(true);
  
  const [changingVote, setChangingVote] = useState<Record<string, boolean>>({}); // enquete_id -> boolean
  
  const { showToast } = useToast();
  const { showLoad, hideLoad } = useLoading();

  const loadData = async () => {
    try {
      const rows = await db.get('enquetes', `condominio_id=eq.${morador.condominio_id}&order=created_at.desc&select=*`);
      setEnquetes(rows || []);

      const opsMap: any = {};
      const votosMap: any = {};
      const resultsMap: any = {};

      for (const enq of rows) {
        try {
          const ops = await db.get('opcoes_enquete', `enquete_id=eq.${enq.id}&select=*`);
          opsMap[enq.id] = ops || [];

          const meuVoto = await db.get('votos_enquete', `enquete_id=eq.${enq.id}&morador_id=eq.${morador.id}&select=opcao_id`);
          if (meuVoto && meuVoto.length > 0) {
            votosMap[enq.id] = meuVoto[0].opcao_id;
          }

          const todosVotos = await db.get('votos_enquete', `enquete_id=eq.${enq.id}&select=opcao_id`);
          const counts: any = {};
          (ops || []).forEach((o: any) => {
            counts[o.id] = (todosVotos || []).filter((v: any) => v.opcao_id === o.id).length;
          });
          resultsMap[enq.id] = counts;
        } catch (err) {
          console.error(`Erro ao carregar dados da enquete ${enq.id}:`, err);
        }
      }

      setOpcoes(opsMap);
      setMeusVotos(votosMap);
      setResults(resultsMap);
      setChangingVote({});
    } catch (err) {
      console.error('Erro ao carregar enquetes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [morador.condominio_id]);

  const handleVote = async (enqueteId: string, opcaoId: string) => {
    showLoad('Registrando voto...');
    try {
      // Check if already voted
      const existing = await db.get('votos_enquete', `enquete_id=eq.${enqueteId}&morador_id=eq.${morador.id}`);
      
      if (existing && existing.length > 0) {
        // Update existing vote
        await db.patch('votos_enquete', { opcao_id: opcaoId }, `id=eq.${existing[0].id}`);
        showToast('Voto alterado com sucesso!', 'success');
      } else {
        // Create new vote
        await db.post('votos_enquete', {
          enquete_id: enqueteId,
          morador_id: morador.id,
          opcao_id: opcaoId
        });
        showToast('Voto registrado com sucesso!', 'success');
      }
      loadData();
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  const activeEnquetes = enquetes.filter(enq => enq.ativa && new Date(enq.data_fim) >= new Date());
  const finishedEnquetes = enquetes.filter(enq => !enq.ativa || new Date(enq.data_fim) < new Date());

  return (
    <div className="space-y-10">
      {/* Enquetes Ativas */}
      <section className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-black/5" />
          <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gz2">Enquetes Ativas</h3>
          <div className="h-px flex-1 bg-black/5" />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {activeEnquetes.length > 0 ? (
            activeEnquetes.map((enq) => (
              <EnqueteCard 
                key={enq.id} 
                enq={enq} 
                opcoes={opcoes[enq.id] || []}
                meuVoto={meusVotos[enq.id]}
                results={results[enq.id] || {}}
                onVote={handleVote}
                changingVote={changingVote}
                setChangingVote={setChangingVote}
              />
            ))
          ) : (
            <div className="md:col-span-2 xl:col-span-3 py-10 text-center text-gz text-xs uppercase tracking-widest opacity-50">
              Nenhuma enquete ativa no momento
            </div>
          )}
        </div>
      </section>

      {/* Enquetes Finalizadas */}
      <section className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-black/5" />
          <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gz2">Enquetes Finalizadas</h3>
          <div className="h-px flex-1 bg-black/5" />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {finishedEnquetes.length > 0 ? (
            finishedEnquetes.map((enq) => (
              <EnqueteCard 
                key={enq.id} 
                enq={enq} 
                opcoes={opcoes[enq.id] || []}
                meuVoto={meusVotos[enq.id]}
                results={results[enq.id] || {}}
                onVote={handleVote}
                changingVote={changingVote}
                setChangingVote={setChangingVote}
              />
            ))
          ) : (
            <div className="md:col-span-2 xl:col-span-3 py-10 text-center text-gz text-xs uppercase tracking-widest opacity-50">
              Nenhuma enquete finalizada
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

interface EnqueteCardProps {
  key?: any;
  enq: Enquete;
  opcoes: OpcaoEnquete[];
  meuVoto?: string;
  results: Record<string, number>;
  onVote: (enqueteId: string, opcaoId: string) => void | Promise<void>;
  changingVote: Record<string, boolean>;
  setChangingVote: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
}

const EnqueteCard = ({ enq, opcoes, meuVoto, results, onVote, changingVote, setChangingVote }: EnqueteCardProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const totalVotos = (Object.values(results) as number[]).reduce((a, b) => a + b, 0);
  const isExpirada = new Date(enq.data_fim) < new Date();
  const ativa = enq.ativa && !isExpirada;

  return (
    <>
      <div className="card p-6 flex flex-col h-full hover:border-az/30 transition-all group">
        <div className="flex justify-between items-start gap-4 mb-4">
          <h4 className="font-display text-2xl font-black text-mr leading-tight flex-1 lowercase truncate">{enq.titulo}</h4>
          {ativa ? (
            <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded-lg text-[10px] font-bold uppercase tracking-wider">Ativa</span>
          ) : (
            <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded-lg text-[10px] font-bold uppercase tracking-wider">Encerrada</span>
          )}
        </div>
        
        <div className="flex items-center gap-2 text-[10px] font-bold text-gz2 uppercase tracking-widest mb-6">
          <Clock size={14} className="text-orange-500" />
          <span>Finaliza em: {formatarData(enq.data_fim)}</span>
        </div>

        <button 
          onClick={() => setIsModalOpen(true)}
          className="mt-auto btn bg-cr hover:bg-cr2 text-mr border-cr2 flex items-center justify-center gap-2 py-2 text-xs font-bold uppercase tracking-widest transition-all"
        >
          <Eye size={14} />
          Ver tudo
        </button>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setChangingVote(prev => ({ ...prev, [enq.id]: false }));
        }}
        title="Detalhes da Enquete"
      >
        <div className="space-y-6">
          <div className="flex justify-between items-start gap-4">
            <h4 className="font-display text-3xl font-black text-mr leading-tight lowercase">{enq.titulo}</h4>
            {ativa ? (
              <span className="px-2 py-1 bg-green-100 text-green-700 rounded-lg text-[10px] font-bold uppercase tracking-wider">Ativa</span>
            ) : (
              <span className="px-2 py-1 bg-red-100 text-red-700 rounded-lg text-[10px] font-bold uppercase tracking-wider">Encerrada</span>
            )}
          </div>

          <p className="text-sm text-gz leading-relaxed bg-cr p-4 rounded-2xl border border-cr2">{enq.descricao}</p>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2 text-[10px] font-bold text-gz2 uppercase tracking-widest">
              <CalendarIcon size={14} className="text-az" />
              <span>Início: {formatarData(enq.created_at)}</span>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-bold text-gz2 uppercase tracking-widest">
              <Clock size={14} className="text-orange-500" />
              <span>Fim: {formatarData(enq.data_fim)}</span>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-bold text-gz2 uppercase tracking-widest">
              <CheckCircle2 size={14} className="text-green-500" />
              <span>{totalVotos} votos totais</span>
            </div>
            <div className={cn(
              "flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest",
              ativa ? "text-green-600" : "text-red-600"
            )}>
              {ativa ? <Clock size={14} /> : <XCircle size={14} />}
              <span>{ativa ? "Em andamento" : "Finalizada"}</span>
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-black/5">
            {opcoes.map((op) => {
              const isSelected = meuVoto === op.id;
              const votos = results[op.id] || 0;
              const percent = totalVotos > 0 ? Math.round((votos / totalVotos) * 100) : 0;

              if ((meuVoto || isExpirada || !enq.ativa) && !changingVote[enq.id]) {
                return (
                  <div key={op.id} className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-bold uppercase tracking-widest">
                      <span className={cn("flex items-center gap-2", isSelected ? "text-az" : "text-mr")}>
                        {op.texto}
                        {isSelected && <CheckCircle2 size={12} />}
                      </span>
                      <span className="text-gz">{percent}%</span>
                    </div>
                    <div className="h-2 bg-cr2 rounded-full overflow-hidden">
                      <div 
                        className={cn("h-full transition-all duration-1000", isSelected ? "bg-az" : "bg-gz2")} 
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              }

              return (
                <button
                  key={op.id}
                  onClick={() => onVote(enq.id, op.id)}
                  className={cn(
                    "w-full flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left group",
                    isSelected ? "border-az bg-az4" : "border-cr2 bg-cr hover:border-az hover:bg-az4"
                  )}
                >
                  <div className={cn(
                    "w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors",
                    isSelected ? "border-az" : "border-gz2 group-hover:border-az"
                  )}>
                    <div className={cn(
                      "w-2 h-2 rounded-full bg-az transition-opacity",
                      isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                    )} />
                  </div>
                  <span className={cn(
                    "text-xs font-bold transition-colors",
                    isSelected ? "text-az" : "text-mr group-hover:text-az"
                  )}>{op.texto}</span>
                </button>
              );
            })}
          </div>

          {meuVoto && ativa && !changingVote[enq.id] && (
            <div className="mt-6 flex flex-col gap-3">
              <div className="p-3 bg-az4 border border-az3 rounded-xl text-center">
                <p className="text-[10px] font-bold text-az uppercase tracking-widest">Você já votou nesta enquete</p>
              </div>
              <button 
                onClick={() => setChangingVote(prev => ({ ...prev, [enq.id]: true }))}
                className="btn bg-cr hover:bg-cr2 text-gz2 hover:text-az text-[10px] font-bold uppercase tracking-widest transition-all"
              >
                Mudar meu voto
              </button>
            </div>
          )}
          
          {meuVoto && changingVote[enq.id] && (
            <button 
              onClick={() => setChangingVote(prev => ({ ...prev, [enq.id]: false }))}
              className="w-full mt-4 text-[10px] font-bold text-gz2 uppercase tracking-widest hover:text-mr transition-colors text-center"
            >
              Cancelar alteração
            </button>
          )}

          {meuVoto && !ativa && (
            <div className="mt-6 p-3 bg-az4 border border-az3 rounded-xl text-center">
              <p className="text-[10px] font-bold text-az uppercase tracking-widest">Voto registrado (Enquete encerrada)</p>
            </div>
          )}

          {isExpirada && !meuVoto && (
            <div className="mt-6 p-3 bg-red-50 border border-red-100 rounded-xl text-center">
              <p className="text-[10px] font-bold text-red-600 uppercase tracking-widest">Esta enquete expirou e não aceita mais votos</p>
            </div>
          )}

          {!enq.ativa && !isExpirada && !meuVoto && (
            <div className="mt-6 p-3 bg-red-50 border border-red-100 rounded-xl text-center">
              <p className="text-[10px] font-bold text-red-600 uppercase tracking-widest">Esta enquete foi encerrada pela administração</p>
            </div>
          )}
        </div>
      </Modal>
    </>
  );
};
