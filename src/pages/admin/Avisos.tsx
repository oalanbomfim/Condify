import React, { useEffect, useState } from 'react';
import { db, uploadFile } from '@/src/lib/supabase';
import { Condominio, Aviso } from '@/src/types';
import { useToast } from '@/src/components/Toast';
import { useLoading } from '@/src/components/LoadingOverlay';
import { Modal } from '@/src/components/Modal';
import { Megaphone, Plus, Edit2, Trash2, AlertTriangle, Info, Wrench, Shield, DollarSign, PartyPopper, Image as ImageIcon, X } from 'lucide-react';
import { cn } from '@/src/lib/utils';

interface AdminAvisosProps {
  condominio: Condominio;
}

export function AdminAvisos({ condominio }: AdminAvisosProps) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAviso, setEditingAviso] = useState<Aviso | null>(null);
  const { showToast } = useToast();
  const { showLoad, hideLoad } = useLoading();

  const [formData, setFormData] = useState({
    titulo: '',
    conteudo: '',
    categoria: 'geral' as Aviso['categoria'],
    urgente: false,
  });
  const [selectedFiles, setSelectedFiles] = useState<{ file: File; preview: string }[]>([]);

  const loadAvisos = async () => {
    try {
      const rows = await db.get('avisos', `condominio_id=eq.${condominio.id}&order=created_at.desc&select=*`);
      setAvisos(rows);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAvisos();
  }, [condominio.id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.titulo || !formData.conteudo) {
      showToast('Preencha título e mensagem!', 'danger');
      return;
    }

    showLoad(editingAviso ? 'Atualizando...' : 'Publicando...');
    try {
      if (editingAviso) {
        await db.patch('avisos', { ...formData }, `id=eq.${editingAviso.id}`);
        showToast('Aviso atualizado!', 'success');
      } else {
        await db.post('avisos', {
          ...formData,
          condominio_id: condominio.id
        });
        showToast('Aviso publicado!', 'success');
      }
      setIsModalOpen(false);
      loadAvisos();
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  const deleteAviso = async (id: string) => {
    if (!confirm('Excluir este aviso?')) return;
    try {
      await db.delete('avisos', `id=eq.${id}`);
      showToast('Aviso removido.', 'danger');
      loadAvisos();
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    }
  };

  const catConfig: Record<string, { icon: any; color: string; bg: string }> = {
    geral: { icon: Info, color: 'text-az', bg: 'bg-az3' },
    manutencao: { icon: Wrench, color: 'text-amber-600', bg: 'bg-amber-100' },
    seguranca: { icon: Shield, color: 'text-red-600', bg: 'bg-red-100' },
    eventos: { icon: PartyPopper, color: 'text-green-600', bg: 'bg-green-100' },
    financeiro: { icon: DollarSign, color: 'text-purple-600', bg: 'bg-purple-100' },
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button 
          onClick={() => {
            setEditingAviso(null);
            setFormData({ titulo: '', conteudo: '', categoria: 'geral', urgente: false });
            setSelectedFiles([]);
            setIsModalOpen(true);
          }}
          className="btn btn-primary"
        >
          <Plus size={18} />
          Novo Aviso
        </button>
      </div>

      <div className="space-y-4">
        {avisos.length > 0 ? (
          avisos.map((a) => {
            const config = catConfig[a.categoria] || catConfig.geral;
            return (
              <div key={a.id} className={cn(
                "rounded-2xl p-6 relative group transition-all",
                config.bg
              )}>
                {a.urgente && (
                  <div className="absolute -top-2 right-6 bg-red-600 text-white px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-lg">
                    URGENTE
                  </div>
                )}
                
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <config.icon size={20} className={config.color} />
                      <h4 className="font-bold text-mr">{a.titulo}</h4>
                    </div>
                    <p className="text-sm text-mr/80 leading-relaxed whitespace-pre-wrap">{a.conteudo}</p>
                    
                    {a.fotos && a.fotos.length > 0 && (
                      <div className="flex gap-2 flex-wrap mt-4">
                        {a.fotos.map((url, i) => (
                          <img 
                            key={i} 
                            src={url} 
                            className="w-20 h-20 object-cover rounded-lg border-2 border-black/10 cursor-pointer hover:scale-105 transition-transform" 
                            alt="anexo"
                            onClick={() => window.open(url, '_blank')}
                          />
                        ))}
                      </div>
                    )}
                    
                    <div className="text-[10px] text-gz font-bold mt-4 uppercase tracking-wider">
                      {new Date(a.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => {
                        setEditingAviso(a);
                        setFormData({ titulo: a.titulo, conteudo: a.conteudo, categoria: a.categoria, urgente: a.urgente });
                        setSelectedFiles([]);
                        setIsModalOpen(true);
                      }}
                      className="p-2 bg-white/50 hover:bg-white rounded-lg transition-colors"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button 
                      onClick={() => deleteAviso(a.id)}
                      className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-600 rounded-lg transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="card p-12 text-center text-gz">
            <Megaphone size={40} className="mx-auto mb-4 opacity-20" />
            <p className="font-semibold">Nenhum aviso publicado.</p>
          </div>
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingAviso ? 'Editar Aviso' : 'Novo Aviso'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Título</label>
            <input
              type="text"
              className="input"
              placeholder="Ex: Manutenção do Elevador"
              value={formData.titulo}
              onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Categoria</label>
              <select 
                className="input"
                value={formData.categoria}
                onChange={(e) => setFormData({ ...formData, categoria: e.target.value as Aviso['categoria'] })}
              >
                <option value="geral">Geral</option>
                <option value="manutencao">Manutenção</option>
                <option value="seguranca">Segurança</option>
                <option value="eventos">Eventos</option>
                <option value="financeiro">Financeiro</option>
              </select>
            </div>
            <div className="flex items-center gap-2 pt-6">
              <input 
                type="checkbox" 
                id="urgente" 
                className="w-4 h-4 rounded border-cr2 text-az focus:ring-az"
                checked={formData.urgente}
                onChange={(e) => setFormData({ ...formData, urgente: e.target.checked })}
              />
              <label htmlFor="urgente" className="text-xs font-bold text-red-600 uppercase tracking-wider cursor-pointer">Urgente</label>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Mensagem</label>
            <textarea
              className="input min-h-[120px]"
              placeholder="Digite o comunicado para os moradores..."
              value={formData.conteudo}
              onChange={(e) => setFormData({ ...formData, conteudo: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Fotos (Máx 3)</label>
            <div 
              className="border-2 border-dashed border-cr2 rounded-xl p-6 text-center cursor-pointer hover:border-az hover:bg-az4 transition-all"
              onClick={() => document.getElementById('aviso-upload')?.click()}
            >
              <ImageIcon className="mx-auto mb-2 text-gz2" size={24} />
              <div className="text-sm font-semibold text-gz">Clique para adicionar fotos</div>
              <input 
                id="aviso-upload" 
                type="file" 
                multiple 
                accept="image/*" 
                className="hidden" 
                onChange={(e) => {
                  if (e.target.files) {
                    const files = Array.from(e.target.files) as File[];
                    const newFiles = files.map(file => ({ file, preview: URL.createObjectURL(file) }));
                    setSelectedFiles(prev => [...prev, ...newFiles].slice(0, 3));
                  }
                }}
              />
            </div>

            {selectedFiles.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {selectedFiles.map((f, i) => (
                  <div key={i} className="relative w-16 h-16">
                    <img src={f.preview} className="w-full h-full object-cover rounded-lg border border-cr2" alt="preview" />
                    <button 
                      type="button"
                      onClick={() => setSelectedFiles(prev => prev.filter((_, idx) => idx !== i))}
                      className="absolute -top-2 -right-2 w-5 h-5 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px]"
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
            <button type="submit" className="btn btn-primary">Publicar Aviso</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
