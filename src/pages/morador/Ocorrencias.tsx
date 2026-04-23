import React, { useEffect, useState } from 'react';
import { db, uploadFile } from '@/src/lib/supabase';
import { Morador, Condominio, Ocorrencia } from '@/src/types';
import { useToast } from '@/src/components/Toast';
import { useLoading } from '@/src/components/LoadingOverlay';
import { Modal } from '@/src/components/Modal';
import { 
  Plus, 
  Search, 
  Filter, 
  MessageSquare, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  Paperclip,
  X,
  ChevronRight,
  Pencil,
  Send
} from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { format } from 'date-fns';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

interface MoradorOcorrenciasProps {
  morador: Morador;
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

export function MoradorOcorrencias({ morador, condominio }: MoradorOcorrenciasProps) {
  const [ocorrencias, setOcorrencias] = useState<Ocorrencia[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedOcorrencia, setSelectedOcorrencia] = useState<Ocorrencia | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    titulo: '',
    categoria: 'solicitacao' as Ocorrencia['categoria'],
    descricao: '',
  });
  const [selectedFiles, setSelectedFiles] = useState<{ file: File; preview: string }[]>([]);
  
  const { showToast } = useToast();
  const { showLoad, hideLoad } = useLoading();

  const loadOcorrencias = async () => {
    try {
      const data = await db.get('ocorrencias', `morador_id=eq.${morador.id}&order=created_at.desc&select=*`);
      setOcorrencias(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOcorrencias();
  }, [morador.id]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files) as File[];
      const newFiles = files.map(file => ({
        file,
        preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : ''
      }));
      setSelectedFiles(prev => [...prev, ...newFiles].slice(0, 5));
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.titulo || !formData.descricao || formData.descricao === '<p><br></p>') {
      showToast('Preencha o título e a descrição!', 'danger');
      return;
    }

    showLoad('Enviando ocorrência...');
    try {
      let anexos: string[] = [];
      if (selectedFiles.length > 0) {
        anexos = await Promise.all(
          selectedFiles.map(f => uploadFile(f.file, 'ocorrencias'))
        );
      }

      await db.post('ocorrencias', {
        ...formData,
        morador_id: morador.id,
        condominio_id: condominio.id,
        anexos: anexos.length > 0 ? anexos : null,
        status: 'aberta'
      });

      showToast('Ocorrência registrada com sucesso!', 'success');
      setIsModalOpen(false);
      setFormData({ titulo: '', categoria: 'solicitacao', descricao: '' });
      setSelectedFiles([]);
      loadOcorrencias();
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  const [replyText, setReplyText] = useState('');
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

  const handleSendReply = async () => {
    if (!selectedOcorrencia || (!replyText && replyFiles.length === 0)) return;

    showLoad('Enviando resposta...');
    try {
      let anexos: string[] = [];
      if (replyFiles.length > 0) {
        anexos = await Promise.all(
          replyFiles.map(f => uploadFile(f.file, 'ocorrencias'))
        );
      }

      const novaMensagem = {
        id: crypto.randomUUID(),
        texto: replyText,
        autor_tipo: 'morador' as const,
        autor_nome: morador.nome,
        anexos: anexos.length > 0 ? anexos : undefined,
        created_at: new Date().toISOString()
      };

      const mensagensAtuais = selectedOcorrencia.mensagens || [];
      const novasMensagens = [...mensagensAtuais, novaMensagem];

      await db.patch('ocorrencias', { mensagens: novasMensagens }, `id=eq.${selectedOcorrencia.id}`);

      showToast('Resposta enviada!', 'success');
      setReplyText('');
      setReplyFiles([]);
      
      // Update local state
      const updatedOc = { ...selectedOcorrencia, mensagens: novasMensagens };
      setSelectedOcorrencia(updatedOc);
      setOcorrencias(prev => prev.map(oc => oc.id === updatedOc.id ? updatedOc : oc));
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  const modules = {
    toolbar: {
      container: [
        ['bold', 'italic', 'underline'],
        [{ 'list': 'ordered'}, { 'list': 'bullet' }],
        [{ 'align': [] }],
        ['undo', 'redo'],
        ['clean']
      ],
      handlers: {
        undo: function() {
          (this as any).quill.history.undo();
        },
        redo: function() {
          (this as any).quill.history.redo();
        }
      }
    },
    history: {
      delay: 1000,
      maxStack: 50,
      userOnly: true
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-mr">Minhas Ocorrências</h2>
          <p className="text-xs text-gz">Acompanhe suas solicitações e registros</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="btn btn-primary flex items-center gap-2"
        >
          <Plus size={18} />
          Nova Ocorrência
        </button>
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
              <h3 className="font-bold text-mr">Nenhuma ocorrência</h3>
              <p className="text-sm text-gz">Você ainda não registrou nenhuma ocorrência.</p>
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
                  setIsViewModalOpen(true);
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

      {/* Modal Nova Ocorrência */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Registrar Ocorrência"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="bg-az4 p-4 rounded-xl flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-az text-white rounded-lg flex items-center justify-center">
              <Pencil size={20} />
            </div>
            <div>
              <h5 className="text-sm font-bold text-az">Nova Solicitação</h5>
              <p className="text-[10px] text-az/70">Preencha os detalhes abaixo para que possamos ajudar.</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Assunto / Título</label>
            <input
              type="text"
              className="input"
              placeholder="Ex: Lâmpada queimada no corredor"
              value={formData.titulo}
              onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Tipo de Solicitação</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CATEGORIAS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFormData({ ...formData, categoria: cat.id as any })}
                  className={cn(
                    "flex flex-col items-center justify-center p-2 rounded-xl border-2 transition-all gap-1",
                    formData.categoria === cat.id 
                      ? "border-az bg-az4 text-az" 
                      : "border-cr2 bg-cr text-gz hover:border-az/30"
                  )}
                >
                  <div className={cn("w-2 h-2 rounded-full", cat.color)} />
                  <span className="text-[10px] font-bold uppercase">{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Descrição Detalhada</label>
            <div className="rich-text-editor">
              <ReactQuill 
                theme="snow" 
                value={formData.descricao} 
                onChange={(val) => setFormData({ ...formData, descricao: val })}
                modules={modules}
                placeholder="Descreva aqui o que aconteceu ou o que você precisa..."
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Anexos (Fotos ou Documentos)</label>
            <div 
              className="border-2 border-dashed border-cr2 rounded-xl p-6 text-center cursor-pointer hover:border-az hover:bg-az4 transition-all"
              onClick={() => document.getElementById('ocorrencia-files')?.click()}
            >
              <Paperclip className="mx-auto mb-2 text-gz2" size={24} />
              <div className="text-sm font-semibold text-gz">Clique para anexar arquivos</div>
              <div className="text-[10px] text-gz2 mt-1">Imagens, PDF — Máx 5 arquivos</div>
              <input 
                id="ocorrencia-files" 
                type="file" 
                multiple 
                className="hidden" 
                onChange={handleFileChange}
              />
            </div>

            {selectedFiles.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {selectedFiles.map((f, i) => (
                  <div key={i} className="relative w-16 h-16 group">
                    {f.preview ? (
                      <img src={f.preview} className="w-full h-full object-cover rounded-lg border border-cr2" alt="preview" />
                    ) : (
                      <div className="w-full h-full bg-cr border border-cr2 rounded-lg flex items-center justify-center text-[10px] text-gz font-bold break-all p-1">
                        {f.file.name.split('.').pop()?.toUpperCase()}
                      </div>
                    )}
                    <button 
                      type="button"
                      onClick={() => removeFile(i)}
                      className="absolute -top-2 -right-2 w-5 h-5 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px] shadow-lg"
                    >
                      <X size={10} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-outline">Cancelar</button>
            <button type="submit" className="btn btn-primary px-8">Enviar Registro</button>
          </div>
        </form>
      </Modal>

      {/* Modal Visualizar Ocorrência */}
      <Modal
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        title="Detalhes da Ocorrência"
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
              <div className="text-xs font-bold text-gz uppercase tracking-wider mb-2">Descrição</div>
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

            {selectedOcorrencia.resposta && (
              <div className="bg-az4 p-5 rounded-2xl border-2 border-az3 space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-az text-white rounded-lg flex items-center justify-center">
                    <MessageSquare size={16} />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-az uppercase">Resposta da Administração</h5>
                    {selectedOcorrencia.data_resposta && (
                      <span className="text-[9px] text-az/60 font-medium">
                        Respondido em {format(new Date(selectedOcorrencia.data_resposta), 'dd/MM/yyyy HH:mm')}
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-sm text-mr leading-relaxed">
                  {selectedOcorrencia.resposta}
                </div>
              </div>
            )}

            {/* Conversa Adicional */}
            {selectedOcorrencia.mensagens && selectedOcorrencia.mensagens.length > 0 && (
              <div className="space-y-4 pt-4 border-t border-black/5">
                <h5 className="text-xs font-bold text-gz uppercase tracking-wider">Conversa</h5>
                <div className="space-y-4">
                  {selectedOcorrencia.mensagens.map((msg) => (
                    <div 
                      key={msg.id} 
                      className={cn(
                        "flex flex-col max-w-[85%] space-y-1",
                        msg.autor_tipo === 'morador' ? "ml-auto items-end" : "mr-auto items-start"
                      )}
                    >
                      <div className="flex items-center gap-2 px-1">
                        <span className="text-[10px] font-bold text-mr">{msg.autor_nome}</span>
                        <span className="text-[9px] text-gz">{format(new Date(msg.created_at), 'dd/MM HH:mm')}</span>
                      </div>
                      <div className={cn(
                        "p-3 rounded-2xl text-sm",
                        msg.autor_tipo === 'morador' 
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
              </div>
            )}

            {/* Formulário de Resposta */}
            <div className="space-y-4 pt-4 border-t border-black/5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gz uppercase tracking-wider">Sua Resposta / Mais Informações</label>
                <textarea
                  className="input min-h-[80px] py-3 text-sm"
                  placeholder="Digite aqui sua resposta ou acrescente informações..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <button 
                    type="button"
                    onClick={() => document.getElementById('reply-files')?.click()}
                    className="flex items-center gap-2 text-xs font-bold text-az hover:text-az2 transition-colors"
                  >
                    <Paperclip size={14} />
                    Anexar Arquivos
                  </button>
                  <input 
                    id="reply-files" 
                    type="file" 
                    multiple 
                    className="hidden" 
                    onChange={handleReplyFileChange}
                  />
                  <button 
                    onClick={handleSendReply}
                    disabled={!replyText && replyFiles.length === 0}
                    className="btn btn-primary btn-sm px-6 flex items-center gap-2"
                  >
                    <Send size={14} />
                    Enviar Resposta
                  </button>
                </div>

                {replyFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {replyFiles.map((f, i) => (
                      <div key={i} className="relative w-12 h-12 group">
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

            <div className="flex justify-end pt-4">
              <button onClick={() => setIsViewModalOpen(false)} className="btn btn-primary px-8">Fechar</button>
            </div>
          </div>
        )}
      </Modal>

      <style>{`
        .rich-text-editor .ql-container {
          border-bottom-left-radius: 0.75rem;
          border-bottom-right-radius: 0.75rem;
          min-height: 150px;
          font-family: inherit;
        }
        .rich-text-editor .ql-toolbar {
          border-top-left-radius: 0.75rem;
          border-top-right-radius: 0.75rem;
          background: #f8fafc;
        }
        .rich-text-editor .ql-editor {
          font-size: 0.875rem;
        }
        .ql-undo:after {
          content: '↩';
          font-size: 16px;
        }
        .ql-redo:after {
          content: '↪';
          font-size: 16px;
        }
      `}</style>
    </div>
  );
}
