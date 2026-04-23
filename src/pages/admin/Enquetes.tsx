import React, { useEffect, useState } from 'react';
import { db } from '@/src/lib/supabase';
import { Condominio, Enquete, OpcaoEnquete, VotoEnquete } from '@/src/types';
import { useToast } from '@/src/components/Toast';
import { useLoading } from '@/src/components/LoadingOverlay';
import { Modal } from '@/src/components/Modal';
import { Plus, Trash2, BarChart3, Clock, CheckCircle2, XCircle, Calendar as CalendarIcon } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { formatarData } from '@/src/lib/constants';

interface AdminEnquetesProps {
  condominio: Condominio;
}

interface EnqueteCardProps {
  key?: any;
  enq: Enquete;
  results: { texto: string; votos: number }[];
  onToggle: (id: string, current: boolean) => void | Promise<void>;
  onDelete: (id: string) => void | Promise<void>;
}

const EnqueteCard = ({ enq, results, onToggle, onDelete }: EnqueteCardProps) => {
  const totalVotos = results.reduce((acc, curr) => acc + curr.votos, 0);
  const isExpirada = new Date(enq.data_fim) < new Date();
  const ativa = enq.ativa && !isExpirada;

  return (
    <div className="card p-6 flex flex-col h-full">
      <div className="flex justify-between items-start gap-4 mb-4">
        <h4 className="font-display text-2xl font-black text-mr leading-tight flex-1 lowercase">{enq.titulo}</h4>
        {ativa ? (
          <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded-lg text-[10px] font-bold uppercase tracking-wider">Ativa</span>
        ) : (
          <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded-lg text-[10px] font-bold uppercase tracking-wider">Encerrada</span>
        )}
      </div>
      
      <p className="text-sm text-gz leading-relaxed mb-6 flex-1">{enq.descricao}</p>
      
      <div className="grid grid-cols-2 gap-y-3 mb-6">
        <div className="flex items-center gap-2 text-[10px] font-bold text-gz2 uppercase tracking-widest">
          <CalendarIcon size={14} className="text-az" />
          <span>Início: {formatarData(enq.created_at)}</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-bold text-gz2 uppercase tracking-widest">
          <Clock size={14} className="text-orange-500" />
          <span>Finaliza em: {formatarData(enq.data_fim)}</span>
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

      <div className="flex gap-2 mb-8">
        <button 
          onClick={() => onToggle(enq.id, enq.ativa)}
          className="w-10 h-10 flex items-center justify-center bg-amber-50 text-amber-600 border border-amber-100 rounded-xl hover:bg-amber-100 transition-colors"
          title={enq.ativa ? "Encerrar" : "Reativar"}
        >
          {enq.ativa ? <XCircle size={18} /> : <CheckCircle2 size={18} />}
        </button>
        <button 
          onClick={() => onDelete(enq.id)}
          className="w-10 h-10 flex items-center justify-center bg-red-50 text-red-600 border border-red-100 rounded-xl hover:bg-red-100 transition-colors"
          title="Excluir"
        >
          <Trash2 size={18} />
        </button>
      </div>

      <div className="space-y-4">
        {results.map((op, i) => {
          const percent = totalVotos > 0 ? Math.round((op.votos / totalVotos) * 100) : 0;
          return (
            <div key={i} className="space-y-2">
              <div className="flex justify-between text-[11px] font-bold uppercase tracking-widest">
                <span className="text-mr">{op.texto}</span>
                <span className="text-az">{op.votos} votos ({percent}%)</span>
              </div>
              <div className="h-2 bg-cr2 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-az transition-all duration-1000" 
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export function AdminEnquetes({ condominio }: AdminEnquetesProps) {
  const [enquetes, setEnquetes] = useState<Enquete[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEnquete, setSelectedEnquete] = useState<Enquete | null>(null);
  const [opcoes, setOpcoes] = useState<{ texto: string }[]>([{ texto: '' }, { texto: '' }]);
  const [results, setResults] = useState<Record<string, { texto: string; votos: number }[]>>({});
  
  const { showToast } = useToast();
  const { showLoad, hideLoad } = useLoading();

  const [formData, setFormData] = useState({
    titulo: '',
    descricao: '',
    data_fim: '',
  });

  const loadEnquetes = async () => {
    try {
      const rows = await db.get('enquetes', `condominio_id=eq.${condominio.id}&order=created_at.desc&select=*`);
      setEnquetes(rows || []);
      
      // Load results for each enquete
      const resultsMap: any = {};
      for (const enq of rows) {
        try {
          const ops = await db.get('opcoes_enquete', `enquete_id=eq.${enq.id}&select=*`);
          const votos = await db.get('votos_enquete', `enquete_id=eq.${enq.id}&select=opcao_id`);
          
          resultsMap[enq.id] = (ops || []).map((op: any) => ({
            texto: op.texto,
            votos: (votos || []).filter((v: any) => v.opcao_id === op.id).length
          }));
        } catch (err) {
          console.error(`Erro ao carregar resultados da enquete ${enq.id}:`, err);
          resultsMap[enq.id] = [];
        }
      }
      setResults(resultsMap);
    } catch (err) {
      console.error('Erro ao carregar enquetes:', err);
      showToast('Erro ao carregar enquetes.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEnquetes();
  }, [condominio.id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const validOpcoes = opcoes.filter(o => o.texto.trim() !== '');
    if (!formData.titulo || validOpcoes.length < 2 || !formData.data_fim) {
      showToast('Preencha o título, data fim e pelo menos 2 opções!', 'danger');
      return;
    }

    showLoad('Criando enquete...');
    try {
      const enq = await db.post('enquetes', {
        condominio_id: condominio.id,
        titulo: formData.titulo,
        descricao: formData.descricao,
        data_fim: `${formData.data_fim}T23:59:59`, // Set to end of day
        ativa: true
      });
      
      if (!enq || enq.length === 0) {
        throw new Error('Falha ao criar enquete no banco de dados.');
      }

      const enqId = enq[0].id;

      const optionsToInsert = validOpcoes.map(op => ({
        enquete_id: enqId,
        texto: op.texto
      }));

      await db.post('opcoes_enquete', optionsToInsert);

      showToast('Enquete criada com sucesso!', 'success');
      setIsModalOpen(false);
      loadEnquetes();
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  const toggleAtiva = async (id: string, current: boolean) => {
    try {
      await db.patch('enquetes', { ativa: !current }, `id=eq.${id}`);
      showToast(current ? 'Enquete encerrada.' : 'Enquete reativada.', 'info');
      loadEnquetes();
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    }
  };

  const deleteEnquete = async (id: string) => {
    if (!confirm('Excluir esta enquete e todos os votos?')) return;
    try {
      await db.delete('enquetes', `id=eq.${id}`);
      showToast('Enquete removida.', 'danger');
      loadEnquetes();
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button 
          onClick={() => {
            setFormData({ titulo: '', descricao: '', data_fim: '' });
            setOpcoes([{ texto: '' }, { texto: '' }]);
            setIsModalOpen(true);
          }}
          className="btn btn-primary"
        >
          <Plus size={18} />
          Nova Enquete
        </button>
      </div>

      <div className="space-y-10">
        {/* Enquetes Ativas */}
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-black/5" />
            <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gz2">Enquetes Ativas</h3>
            <div className="h-px flex-1 bg-black/5" />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {enquetes.filter(enq => enq.ativa && new Date(enq.data_fim) >= new Date()).length > 0 ? (
              enquetes.filter(enq => enq.ativa && new Date(enq.data_fim) >= new Date()).map((enq) => (
                <EnqueteCard 
                  key={enq.id} 
                  enq={enq} 
                  results={results[enq.id] || []} 
                  onToggle={toggleAtiva} 
                  onDelete={deleteEnquete} 
                />
              ))
            ) : (
              <div className="md:col-span-2 xl:col-span-3 py-10 text-center text-gz text-xs uppercase tracking-widest opacity-50">
                Nenhuma enquete ativa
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
            {enquetes.filter(enq => !enq.ativa || new Date(enq.data_fim) < new Date()).length > 0 ? (
              enquetes.filter(enq => !enq.ativa || new Date(enq.data_fim) < new Date()).map((enq) => (
                <EnqueteCard 
                  key={enq.id} 
                  enq={enq} 
                  results={results[enq.id] || []} 
                  onToggle={toggleAtiva} 
                  onDelete={deleteEnquete} 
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

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Nova Enquete"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Título da Enquete</label>
            <input
              type="text"
              className="input"
              placeholder="Ex: Reforma da Fachada"
              value={formData.titulo}
              onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Descrição (Opcional)</label>
            <textarea
              className="input min-h-[80px]"
              placeholder="Explique o objetivo da votação..."
              value={formData.descricao}
              onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Data de Encerramento</label>
            <input
              type="date"
              className="input"
              value={formData.data_fim}
              onChange={(e) => setFormData({ ...formData, data_fim: e.target.value })}
            />
          </div>

          <div className="space-y-3">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Opções de Voto</label>
            {opcoes.map((op, i) => (
              <div key={i} className="flex gap-2">
                <input
                  type="text"
                  className="input"
                  placeholder={`Opção ${i + 1}`}
                  value={op.texto}
                  onChange={(e) => {
                    const newOps = [...opcoes];
                    newOps[i].texto = e.target.value;
                    setOpcoes(newOps);
                  }}
                />
                {opcoes.length > 2 && (
                  <button 
                    type="button"
                    onClick={() => setOpcoes(opcoes.filter((_, idx) => idx !== i))}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
            ))}
            <button 
              type="button"
              onClick={() => setOpcoes([...opcoes, { texto: '' }])}
              className="text-xs font-bold text-az uppercase tracking-widest hover:underline"
            >
              + Adicionar Opção
            </button>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-outline">Cancelar</button>
            <button type="submit" className="btn btn-primary">Criar Enquete</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
