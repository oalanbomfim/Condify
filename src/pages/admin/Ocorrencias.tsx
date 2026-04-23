import React, { useEffect, useState } from 'react';
import { db, uploadFile } from '@/src/lib/supabase';
import { Condominio, Ocorrencia } from '@/src/types';
import { useToast } from '@/src/components/Toast';
import { useLoading } from '@/src/components/LoadingOverlay';
import { Modal } from '@/src/components/Modal';
import { 
  Search, 
  Filter, 
  MessageSquare, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  ChevronRight,
  User,
  Home,
  X,
  Send,
  Paperclip
} from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { format } from 'date-fns';

interface AdminOcorrenciasProps {
  condominio: Condominio;
}

const CATEGORIAS = [
  { id: 'duvida', label: 'Dúvida', color: 'bg-blue-500' },
  { id: 'elogio', label: 'Elogio', color: 'bg-green-500' },
  { id: 'limpeza', label: 'Limpeza', color: 'bg-cyan-500' },
  { id: 'manutencao', label: 'Manutenção', color: 'bg-orange-500' },
  { id: 'reclamacao', label: 'Reclamação', color: 'bg-red-500' },
  { id: 'seguranca', label: 'Segurança', color: 'bg-slate-800' },
  { id: 'solicitacao', label: 'Solicitação', color: 'bg-purple-500' },
  { id: 'sugestao', label: 'Sugestão', color: 'bg-pink-500' },
];

const STATUS_LABELS = {
  aberta: { label: 'Aberta', color: 'text-orange-600 bg-orange-50', icon: Clock },
  em_analise: { label: 'Em Análise', color: 'text-blue-600 bg-blue-50', icon: Search },
  respondida: { label: 'Respondida', color: 'text-purple-600 bg-purple-50', icon: MessageSquare },
  resolvida: { label: 'Resolvida', color: 'text-green-600 bg-green-50', icon: CheckCircle2 },
};

export function AdminOcorrencias({ condominio }: AdminOcorrenciasProps) {
  const [ocorrencias, setOcorrencias] = useState<Ocorrencia[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOcorrencia, setSelectedOcorrencia] = useState<Ocorrencia | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [resposta, setResposta] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterCategoria, setFilterCategoria] = useState<string>('all');
  
  const { showToast } = useToast();
  const { showLoad, hideLoad } = useLoading();

  const loadOcorrencias = async () => {
    try {
      let query = `condominio_id=eq.${condominio.id}&order=created_at.desc&select=*,moradores(nome,apartamento,bloco)`;
      if (filterStatus !== 'all') {
        query += `&status=eq.${filterStatus}`;
      }
      if (filterCategoria !== 'all') {
        query += `&categoria=eq.${filterCategoria}`;
      }
      const data = await db.get('ocorrencias', query);
      setOcorrencias(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOcorrencias();
  }, [condominio.id, filterStatus, filterCategoria]);

  const [replyFiles, setReplyFiles] = useState<{ file: File; preview: string }[]>([]);

  const handleReplyFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files) as File[];
      const newFiles = files.map(file => ({
        file,
        preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : ''
      }));
      setReplyFiles(prev => [...prev, ...newFiles].slice(0, 5));
    }
  };

  const removeReplyFile = (index: number) => {
    setReplyFiles(prev => prev.filter((_, i) => i !== index));
  };

  const [newMessageText, setNewMessageText] = useState('');

  const handleResponder = async (status: Ocorrencia['status']) => {
    if (!selectedOcorrencia) return;

    showLoad('Atualizando ocorrência...');
    try {
      const updateData: any = { status };
      
      if (resposta !== selectedOcorrencia.resposta) {
        updateData.resposta = resposta;
        updateData.data_resposta = new Date().toISOString();
        if (status === 'aberta') {
          updateData.status = 'respondida';
        }
      }

      await db.patch('ocorrencias', updateData, `id=eq.${selectedOcorrencia.id}`);
      
      showToast('Ocorrência atualizada!', 'success');
      setIsModalOpen(false);
      loadOcorrencias();
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-mr">Gestão de Ocorrências</h2>
          <p className="text-xs text-gz">Visualize e responda às solicitações dos moradores</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-gz2" />
            <select 
              className="input py-1.5 text-xs w-40"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="all">Todos os Status</option>
              <option value="aberta">Abertas</option>
              <option value="em_analise">Em Análise</option>
              <option value="respondida">Respondidas</option>
              <option value="resolvida">Resolvidas</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <select 
              className="input py-1.5 text-xs w-40"
              value={filterCategoria}
              onChange={(e) => setFilterCategoria(e.target.value)}
            >
              <option value="all">Todas as Categorias</option>
              {CATEGORIAS.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {loading ? (
          <div className="py-20 text-center text-gz">Carregando...</div>
        ) : ocorrencias.length === 0 ? (
          <div className="card p-12 text-center space-y-4">
            <div className="w-16 h-16 bg-cr rounded-full flex items-center justify-center mx-auto text-gz2">
              <AlertCircle size={32} />
            </div>
            <div>
              <h3 className="font-bold text-mr">Nenhuma ocorrência encontrada</h3>
              <p className="text-sm text-gz">Não há registros com os filtros selecionados.</p>
            </div>
          </div>
        ) : (
          ocorrencias.map((oc) => {
            const StatusIcon = STATUS_LABELS[oc.status].icon;
            const cat = CATEGORIAS.find(c => c.id === oc.categoria);
            
            return (
              <div 
                key={oc.id} 
                className="card group hover:border-az/30 transition-all cursor-pointer overflow-hidden"
                onClick={() => {
                  setSelectedOcorrencia(oc);
                  setResposta(oc.resposta || '');
                  setIsModalOpen(true);
                }}
              >
                <div className="flex flex-col md:flex-row md:items-center p-5 gap-4">
                  <div className={cn(
                    "w-2 h-12 rounded-full hidden md:block",
                    cat?.color || 'bg-gz2'
                  )} />
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={cn(
                        "text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full text-white",
                        cat?.color || 'bg-gz2'
                      )}>
                        {cat?.label || oc.categoria}
                      </span>
                      <span className="text-[10px] text-gz font-medium">
                        {format(new Date(oc.created_at), 'dd/MM/yyyy HH:mm')}
                      </span>
                    </div>
                    <h4 className="font-bold text-mr truncate">{oc.titulo}</h4>
                    <div className="flex items-center gap-3 mt-1 text-[10px] text-gz2 font-bold uppercase">
                      <div className="flex items-center gap-1">
                        <User size={10} />
                        {oc.moradores?.nome}
                      </div>
                      <div className="flex items-center gap-1">
                        <Home size={10} />
                        {oc.moradores?.bloco ? `${oc.moradores.bloco} - ` : ''}Apto {oc.moradores?.apartamento}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-bold uppercase",
                      STATUS_LABELS[oc.status].color
                    )}>
                      <StatusIcon size={12} />
                      {STATUS_LABELS[oc.status].label}
                    </div>
                    <ChevronRight size={18} className="text-gz2 group-hover:text-az transition-colors" />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Gerenciar Ocorrência"
      >
        {selectedOcorrencia && (
          <div className="space-y-6">
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className={cn(
                    "text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full text-white",
                    CATEGORIAS.find(c => c.id === selectedOcorrencia.categoria)?.color || 'bg-gz2'
                  )}>
                    {CATEGORIAS.find(c => c.id === selectedOcorrencia.categoria)?.label || selectedOcorrencia.categoria}
                  </span>
                  <span className="text-[10px] text-gz font-medium">
                    Registrado em {format(new Date(selectedOcorrencia.created_at), 'dd/MM/yyyy HH:mm')}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-mr">{selectedOcorrencia.titulo}</h3>
                <div className="flex items-center gap-3 mt-1 text-[11px] text-gz font-bold uppercase">
                  <span className="text-az">{selectedOcorrencia.moradores?.nome}</span>
                  <span className="text-gz2">•</span>
                  <span>{selectedOcorrencia.moradores?.bloco ? `${selectedOcorrencia.moradores.bloco} - ` : ''}Apto {selectedOcorrencia.moradores?.apartamento}</span>
                </div>
              </div>
              <div className={cn(
                "flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-bold uppercase",
                STATUS_LABELS[selectedOcorrencia.status].color
              )}>
                {selectedOcorrencia.status === 'resolvida' ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                {STATUS_LABELS[selectedOcorrencia.status].label}
              </div>
            </div>

            <div className="bg-cr p-4 rounded-2xl border border-cr2">
              <div className="text-xs font-bold text-gz uppercase tracking-wider mb-2">Descrição do Morador</div>
              <div 
                className="text-sm text-mr prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: selectedOcorrencia.descricao }}
              />
            </div>

            {selectedOcorrencia.anexos && selectedOcorrencia.anexos.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-gz uppercase tracking-wider">Anexos</div>
                <div className="flex flex-wrap gap-2">
                  {selectedOcorrencia.anexos.map((url, i) => (
                    <a 
                      key={i} 
                      href={url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="w-20 h-20 rounded-xl border border-cr2 overflow-hidden hover:border-az transition-all group relative"
                    >
                      {url.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                        <img src={url} className="w-full h-full object-cover" alt="anexo" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="w-full h-full bg-cr flex items-center justify-center text-[10px] font-bold text-gz">
                          DOC
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <Search size={16} className="text-white" />
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-4 pt-4 border-t border-black/5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-gz uppercase tracking-wider">Resposta Principal</label>
                  {selectedOcorrencia.data_resposta && (
                    <span className="text-[10px] text-gz font-medium italic">
                      Última atualização: {format(new Date(selectedOcorrencia.data_resposta), 'dd/MM HH:mm')}
                    </span>
                  )}
                </div>
                <textarea
                  className="input min-h-[100px] py-3 text-sm"
                  placeholder="Esta é a resposta oficial que aparece no topo para o morador..."
                  value={resposta}
                  onChange={(e) => setResposta(e.target.value)}
                />
                <div className="flex justify-end">
                  <button 
                    onClick={() => handleResponder(selectedOcorrencia.status)}
                    className="text-xs font-bold text-az hover:underline"
                  >
                    {selectedOcorrencia.resposta ? 'Salvar Alterações na Resposta Principal' : 'Definir Resposta Principal'}
                  </button>
                </div>
              </div>

              {/* Conversa Adicional */}
              <div className="space-y-4 pt-4 border-t border-black/5">
                <h5 className="text-xs font-bold text-gz uppercase tracking-wider">Conversa / Histórico de Interações</h5>
                
                {selectedOcorrencia.mensagens && selectedOcorrencia.mensagens.length > 0 ? (
                  <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                    {selectedOcorrencia.mensagens.map((msg) => (
                      <div 
                        key={msg.id} 
                        className={cn(
                          "flex flex-col max-w-[85%] space-y-1",
                          msg.autor_tipo === 'admin' ? "ml-auto items-end" : "mr-auto items-start"
                        )}
                      >
                        <div className="flex items-center gap-2 px-1">
                          <span className="text-[10px] font-bold text-mr">{msg.autor_nome}</span>
                          <span className="text-[9px] text-gz">{format(new Date(msg.created_at), 'dd/MM HH:mm')}</span>
                        </div>
                        <div className={cn(
                          "p-3 rounded-2xl text-sm",
                          msg.autor_tipo === 'admin' 
                            ? "bg-az text-white rounded-tr-none" 
                            : "bg-cr border border-cr2 text-mr rounded-tl-none"
                        )}>
                          {msg.texto}
                        </div>
                        {msg.anexos && msg.anexos.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-1">
                            {msg.anexos.map((url, idx) => (
                              <a 
                                key={idx} 
                                href={url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="w-12 h-12 rounded-lg border border-cr2 overflow-hidden hover:border-az transition-all"
                              >
                                {url.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                                  <img src={url} className="w-full h-full object-cover" alt="anexo" referrerPolicy="no-referrer" />
                                ) : (
                                  <div className="w-full h-full bg-cr flex items-center justify-center text-[8px] font-bold text-gz">DOC</div>
                                )}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[10px] text-gz italic text-center py-4">Nenhuma mensagem adicional ainda.</p>
                )}
              </div>

              {/* Nova Mensagem */}
              <div className="space-y-3 pt-4 border-t border-black/5 bg-az4/30 p-4 rounded-2xl">
                <h6 className="text-[10px] font-bold text-az uppercase tracking-widest">Nova Mensagem na Conversa</h6>
                <textarea
                  className="input min-h-[80px] py-3 text-sm bg-white"
                  placeholder="Envie uma mensagem adicional ou peça mais informações..."
                  value={newMessageText}
                  onChange={(e) => setNewMessageText(e.target.value)}
                />
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <button 
                      type="button"
                      onClick={() => document.getElementById('admin-reply-files')?.click()}
                      className="flex items-center gap-2 text-xs font-bold text-az hover:text-az2 transition-colors"
                    >
                      <Paperclip size={14} />
                      Anexar Arquivos
                    </button>
                    <input 
                      id="admin-reply-files" 
                      type="file" 
                      multiple 
                      className="hidden" 
                      onChange={handleReplyFileChange}
                    />
                    <button 
                      onClick={async () => {
                        if (!newMessageText && replyFiles.length === 0) return;
                        
                        showLoad('Enviando mensagem...');
                        try {
                          let anexos: string[] = [];
                          if (replyFiles.length > 0) {
                            anexos = await Promise.all(
                              replyFiles.map(f => uploadFile(f.file, 'ocorrencias'))
                            );
                          }

                          const novaMsg = {
                            id: crypto.randomUUID(),
                            texto: newMessageText,
                            autor_tipo: 'admin' as const,
                            autor_nome: 'Administração',
                            anexos: anexos.length > 0 ? anexos : undefined,
                            created_at: new Date().toISOString()
                          };

                          const msgs = [...(selectedOcorrencia.mensagens || []), novaMsg];
                          await db.patch('ocorrencias', { mensagens: msgs }, `id=eq.${selectedOcorrencia.id}`);
                          
                          showToast('Mensagem enviada!', 'success');
                          setNewMessageText('');
                          setReplyFiles([]);
                          loadOcorrencias();
                          // Update local state to show message immediately
                          setSelectedOcorrencia({ ...selectedOcorrencia, mensagens: msgs });
                        } catch (err: any) {
                          showToast('Erro: ' + err.message, 'danger');
                        } finally {
                          hideLoad();
                        }
                      }}
                      className="btn btn-primary btn-sm px-6 flex items-center gap-2"
                    >
                      <Send size={14} />
                      Enviar Mensagem
                    </button>
                  </div>

                  {replyFiles.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {replyFiles.map((f, i) => (
                        <div key={i} className="relative w-10 h-10 group">
                          {f.preview ? (
                            <img src={f.preview} className="w-full h-full object-cover rounded-lg border border-cr2" alt="preview" />
                          ) : (
                            <div className="w-full h-full bg-cr border border-cr2 rounded-lg flex items-center justify-center text-[8px] text-gz font-bold break-all p-1">
                              {f.file.name.split('.').pop()?.toUpperCase()}
                            </div>
                          )}
                          <button 
                            type="button"
                            onClick={() => removeReplyFile(i)}
                            className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-600 text-white rounded-full flex items-center justify-center text-[8px] shadow-lg"
                          >
                            <X size={8} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button 
                  onClick={() => handleResponder('em_analise')}
                  className="btn bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100 flex-1"
                >
                  Marcar em Análise
                </button>
                <button 
                  onClick={() => handleResponder('resolvida')}
                  className="btn bg-green-50 text-green-600 border-green-200 hover:bg-green-100 flex-1"
                >
                  Marcar como Resolvida
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
