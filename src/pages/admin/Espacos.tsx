import React, { useEffect, useState } from 'react';
import { db, uploadFile } from '@/src/lib/supabase';
import { Condominio, Espaco } from '@/src/types';
import { useToast } from '@/src/components/Toast';
import { useLoading } from '@/src/components/LoadingOverlay';
import { Modal } from '@/src/components/Modal';
import { Plus, Edit2, Image as ImageIcon, Trash2, X } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { EICO } from '@/src/lib/constants';

interface AdminEspacosProps {
  condominio: Condominio;
}

export function AdminEspacos({ condominio }: AdminEspacosProps) {
  const [espacos, setEspacos] = useState<Espaco[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [spaceToDelete, setSpaceToDelete] = useState<Espaco | null>(null);
  const [activeReservations, setActiveReservations] = useState<any[]>([]);
  const [editingEspaco, setEditingEspaco] = useState<Espaco | null>(null);
  const { showToast } = useToast();
  const { showLoad, hideLoad } = useLoading();

  const [formData, setFormData] = useState({
    nome: '',
    capacidade: '',
    regra: '',
    termos_uso: '',
    mensagem_indisponivel: '',
    ico: 'outros',
    ativo: true,
    taxa_uso: '' as number | string,
    controle_chaves: false,
    permite_agendamento: true,
    antecedencia_maxima: 60,
    antecedencia_minima: 3,
    dias_cancelamento: 7,
    max_agendamentos_ativos: 1,
    funcionamento: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'],
    pix_chave: '',
    pix_tipo: 'cpf',
    permite_inadimplente: false,
    datas_bloqueadas: [] as string[],
    limite_mensal_morador: 0,
  });
  const [newBlockedDate, setNewBlockedDate] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<{ file: File; preview: string }[]>([]);

  const loadEspacos = async () => {
    try {
      const rows = await db.get('espacos', `condominio_id=eq.${condominio.id}&order=nome.asc&select=*`);
      setEspacos(rows);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEspacos();
  }, [condominio.id]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files) as File[];
      const newFiles = files.map(file => ({
        file,
        preview: URL.createObjectURL(file)
      }));
      setSelectedFiles(prev => [...prev, ...newFiles].slice(0, 6));
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nome) {
      showToast('Informe o nome do espaço!', 'danger');
      return;
    }

    showLoad(editingEspaco ? 'Atualizando...' : 'Criando...');
    try {
      let fotos: string[] = editingEspaco?.fotos || [];
      
      if (selectedFiles.length > 0) {
        const uploadedUrls = await Promise.all(
          selectedFiles.map(f => uploadFile(f.file, 'espacos'))
        );
        fotos = [...fotos, ...uploadedUrls];
      }

      const dataToSave = {
        ...formData,
        taxa_uso: formData.taxa_uso === '' ? 0 : Number(formData.taxa_uso),
        fotos: fotos.length > 0 ? fotos : null,
        datas_bloqueadas: formData.datas_bloqueadas
      };

      if (editingEspaco) {
        await db.patch('espacos', dataToSave, `id=eq.${editingEspaco.id}`);
        showToast('Espaço atualizado!', 'success');
      } else {
        await db.post('espacos', {
          ...dataToSave,
          condominio_id: condominio.id,
        });
        showToast('Espaço criado!', 'success');
      }
      setIsModalOpen(false);
      loadEspacos();
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  const toggleAtivo = async (id: string, currentStatus: boolean) => {
    try {
      await db.patch('espacos', { ativo: !currentStatus }, `id=eq.${id}`);
      showToast(currentStatus ? 'Espaço desativado.' : 'Espaço ativado.', 'info');
      loadEspacos();
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    }
  };

  const handleDeleteClick = async (espaco: Espaco) => {
    setSpaceToDelete(espaco);
    showLoad('Verificando reservas...');
    try {
      // Buscar reservas ativas (não canceladas e data >= hoje)
      const today = new Date().toISOString().split('T')[0];
      const res = await db.get('reservas', `espaco_id=eq.${espaco.id}&status=neq.cancelada&data=gte.${today}&select=*,morador:morador_id(nome,apartamento,bloco)`);
      setActiveReservations(res || []);
      setIsDeleteModalOpen(true);
    } catch (err: any) {
      showToast('Erro ao verificar reservas: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  const confirmDelete = async () => {
    if (!spaceToDelete) return;
    
    showLoad('Excluindo...');
    try {
      await db.delete('espacos', `id=eq.${spaceToDelete.id}`);
      showToast('Espaço excluído!', 'success');
      setIsDeleteModalOpen(false);
      setSpaceToDelete(null);
      loadEspacos();
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
          <button 
            onClick={() => {
              setEditingEspaco(null);
              setFormData({ 
                nome: '', 
                capacidade: '', 
                regra: '', 
                termos_uso: '',
                mensagem_indisponivel: '',
                ico: 'outros', 
                ativo: true,
                taxa_uso: '' as number | string,
                controle_chaves: false,
                permite_agendamento: true,
                antecedencia_maxima: 60,
                antecedencia_minima: 3,
                dias_cancelamento: 7,
                max_agendamentos_ativos: 1,
                funcionamento: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'],
                pix_chave: '',
                pix_tipo: 'cpf',
                permite_inadimplente: false,
                datas_bloqueadas: [],
                limite_mensal_morador: 0,
              });
              setNewBlockedDate('');
              setSelectedFiles([]);
              setIsModalOpen(true);
            }}
            className="btn btn-primary"
          >
          <Plus size={18} />
          Novo Espaço
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {espacos.map((e) => (
          <div key={e.id} className="card group hover:-translate-y-1 transition-all duration-300">
            <div className="h-24 bg-az4 flex items-center justify-center text-4xl">
              {EICO[e.ico || 'outros'] || '🏠'}
            </div>
            <div className="p-5">
              <h4 className="font-bold text-lg mb-1">{e.nome}</h4>
              <p className="text-gz text-xs mb-4">
                {e.capacidade || '-'} • {e.regra || '-'}
              </p>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={e.ativo} 
                      onChange={() => toggleAtivo(e.id, e.ativo)}
                      className="sr-only peer" 
                    />
                    <div className="w-9 h-5 bg-gz2 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-az"></div>
                  </label>
                  <span className={cn("text-[10px] font-bold uppercase", e.ativo ? "text-az" : "text-gz")}>
                    {e.ativo ? 'Ativo' : 'Inativo'}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => {
                      setEditingEspaco(e);
                      setFormData({ 
                        nome: e.nome, 
                        capacidade: e.capacidade || '', 
                        regra: e.regra || '', 
                        termos_uso: e.termos_uso || '',
                        mensagem_indisponivel: e.mensagem_indisponivel || '',
                        ico: e.ico || 'outros', 
                        ativo: e.ativo,
                        taxa_uso: e.taxa_uso || 0,
                        controle_chaves: e.controle_chaves || false,
                        permite_agendamento: e.permite_agendamento ?? true,
                        antecedencia_maxima: e.antecedencia_maxima || 60,
                        antecedencia_minima: e.antecedencia_minima || 3,
                        dias_cancelamento: e.dias_cancelamento || 7,
                        max_agendamentos_ativos: e.max_agendamentos_ativos || 1,
                        funcionamento: e.funcionamento || ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'],
                        pix_chave: e.pix_chave || '',
                        pix_tipo: e.pix_tipo || 'cpf',
                        permite_inadimplente: e.permite_inadimplente || false,
                        datas_bloqueadas: e.datas_bloqueadas || [],
                        limite_mensal_morador: e.limite_mensal_morador || 0,
                      });
                      setNewBlockedDate('');
                      setSelectedFiles([]);
                      setIsModalOpen(true);
                    }}
                    className="p-2 bg-cr border border-cr2 rounded-lg hover:bg-az3 hover:text-az transition-colors"
                  >
                    <Edit2 size={14} />
                  </button>
                  <button 
                    onClick={() => handleDeleteClick(e)}
                    className="p-2 bg-red-50 border border-red-200 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingEspaco ? 'Editar Espaço' : 'Novo Espaço'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Nome</label>
            <input
              type="text"
              className="input"
              placeholder="Ex: Salão de Festas"
              value={formData.nome}
              onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Capacidade</label>
              <input
                type="text"
                className="input"
                placeholder="Ex: 50 pessoas"
                value={formData.capacidade}
                onChange={(e) => setFormData({ ...formData, capacidade: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Regra</label>
              <input
                type="text"
                className="input"
                placeholder="Ex: Max 2x/mês"
                value={formData.regra}
                onChange={(e) => setFormData({ ...formData, regra: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Termos de Uso do Espaço</label>
            <textarea
              className="input min-h-[100px] resize-y"
              placeholder="Ex: É proibido som alto após as 22h. O lixo deve ser recolhido..."
              value={formData.termos_uso}
              onChange={(e) => setFormData({ ...formData, termos_uso: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Mensagem de Indisponibilidade</label>
            <textarea
              className="input min-h-[80px] resize-y"
              placeholder="Ex: Este espaço já está reservado para esta data. Por favor, escolha outro dia."
              value={formData.mensagem_indisponivel}
              onChange={(e) => setFormData({ ...formData, mensagem_indisponivel: e.target.value })}
            />
            <p className="text-[10px] text-gz2">Texto exibido quando um morador tenta reservar uma data já ocupada.</p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Ícone</label>
            <select 
              className="input"
              value={formData.ico}
              onChange={(e) => setFormData({ ...formData, ico: e.target.value })}
            >
              {Object.entries(EICO).map(([key, val]) => (
                <option key={key} value={key}>{val} {key.charAt(0).toUpperCase() + key.slice(1)}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Taxa de Uso (R$)</label>
              <input
                type="number"
                className="input"
                value={formData.taxa_uso}
                onChange={(e) => setFormData({ ...formData, taxa_uso: e.target.value === '' ? '' : Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1.5 flex items-end">
              <label className="flex items-center gap-2 cursor-pointer p-3 bg-cr border border-cr2 rounded-xl w-full">
                <input
                  type="checkbox"
                  checked={formData.controle_chaves}
                  onChange={(e) => setFormData({ ...formData, controle_chaves: e.target.checked })}
                  className="w-4 h-4 text-az rounded border-cr2 focus:ring-az"
                />
                <span className="text-xs font-bold text-gz uppercase">Controle de Chaves</span>
              </label>
            </div>
            <div className="space-y-1.5 flex items-end">
              <label className="flex flex-col gap-2 p-3 bg-cr border border-cr2 rounded-xl w-full">
                <span className="text-xs font-bold text-gz uppercase">Permite Inadimplente</span>
                <select
                  value={formData.permite_inadimplente ? "sim" : "nao"}
                  onChange={(e) => setFormData({ ...formData, permite_inadimplente: e.target.value === "sim" })}
                  className="input"
                >
                  <option value="nao">Não</option>
                  <option value="sim">Sim</option>
                </select>
              </label>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Bloquear Datas Específicas</label>
            <div className="flex gap-2">
              <input
                type="date"
                className="input flex-1"
                value={newBlockedDate}
                onChange={(e) => setNewBlockedDate(e.target.value)}
              />
              <button
                type="button"
                onClick={() => {
                  if (newBlockedDate && !formData.datas_bloqueadas.includes(newBlockedDate)) {
                    setFormData({
                      ...formData,
                      datas_bloqueadas: [...formData.datas_bloqueadas, newBlockedDate].sort()
                    });
                    setNewBlockedDate('');
                  }
                }}
                className="btn btn-primary px-4"
              >
                Adicionar
              </button>
            </div>
            
            {formData.datas_bloqueadas.length > 0 && (
              <div className="mt-3 p-3 bg-cr rounded-xl border border-cr2 space-y-2">
                <div className="text-[10px] font-bold text-gz uppercase tracking-widest mb-2">Datas Bloqueadas:</div>
                <div className="flex flex-wrap gap-2">
                  {formData.datas_bloqueadas.map((data) => (
                    <div key={data} className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-cr2 text-xs font-bold text-mr shadow-sm">
                      {new Date(data + 'T00:00:00').toLocaleDateString('pt-BR')}
                      <button
                        type="button"
                        onClick={() => {
                          setFormData({
                            ...formData,
                            datas_bloqueadas: formData.datas_bloqueadas.filter(d => d !== data)
                          });
                        }}
                        className="text-red-500 hover:text-red-700 transition-colors"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <p className="text-[10px] text-gz2">Datas selecionadas ficarão indisponíveis para reserva independente do dia da semana.</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Antecedência Mínima (Dias)</label>
              <input
                type="number"
                className="input"
                value={formData.antecedencia_minima}
                onChange={(e) => setFormData({ ...formData, antecedencia_minima: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Antecedência Máxima (Dias)</label>
              <input
                type="number"
                className="input"
                value={formData.antecedencia_maxima}
                onChange={(e) => setFormData({ ...formData, antecedencia_maxima: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Dias para Cancelamento</label>
              <input
                type="number"
                className="input"
                value={formData.dias_cancelamento}
                onChange={(e) => setFormData({ ...formData, dias_cancelamento: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Máx. Agendamentos Ativos</label>
              <input
                type="number"
                className="input"
                value={formData.max_agendamentos_ativos}
                onChange={(e) => setFormData({ ...formData, max_agendamentos_ativos: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Limite Mensal por Morador</label>
              <input
                type="number"
                className="input"
                placeholder="0 = Sem limite"
                value={formData.limite_mensal_morador}
                onChange={(e) => setFormData({ ...formData, limite_mensal_morador: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Funcionamento</label>
            <div className="flex flex-wrap gap-2">
              {['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'].map(dia => (
                <button
                  key={dia}
                  type="button"
                  onClick={() => {
                    const newFunc = formData.funcionamento.includes(dia)
                      ? formData.funcionamento.filter(d => d !== dia)
                      : [...formData.funcionamento, dia];
                    setFormData({ ...formData, funcionamento: newFunc });
                  }}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all border",
                    formData.funcionamento.includes(dia)
                      ? "bg-az border-az text-white"
                      : "bg-cr border-cr2 text-gz hover:border-az/30"
                  )}
                >
                  {dia}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 pt-4 border-t border-black/5">
            <h5 className="text-[10px] font-bold text-gz uppercase tracking-widest">Configuração PIX (Opcional)</h5>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gz uppercase tracking-wider">Tipo de Chave</label>
                <select 
                  className="input"
                  value={formData.pix_tipo}
                  onChange={(e) => setFormData({ ...formData, pix_tipo: e.target.value })}
                >
                  <option value="cpf">CPF</option>
                  <option value="cnpj">CNPJ</option>
                  <option value="email">E-mail</option>
                  <option value="celular">Celular</option>
                  <option value="aleatoria">Chave Aleatória</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gz uppercase tracking-wider">Chave PIX</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Ex: 000.000.000-00"
                  value={formData.pix_chave}
                  onChange={(e) => setFormData({ ...formData, pix_chave: e.target.value })}
                />
              </div>
            </div>
            <p className="text-[10px] text-gz2">Se deixado em branco, será usado o PIX geral do condomínio.</p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Fotos (Máx 6)</label>
            <div 
              className="border-2 border-dashed border-cr2 rounded-xl p-6 text-center cursor-pointer hover:border-az hover:bg-az4 transition-all"
              onClick={() => document.getElementById('file-upload')?.click()}
            >
              <ImageIcon className="mx-auto mb-2 text-gz2" size={24} />
              <div className="text-sm font-semibold text-gz">Clique para adicionar fotos</div>
              <div className="text-[10px] text-gz2 mt-1">JPG, PNG — Max 6 fotos</div>
              <input 
                id="file-upload" 
                type="file" 
                multiple 
                accept="image/*" 
                className="hidden" 
                onChange={handleFileChange}
              />
            </div>

            {selectedFiles.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {selectedFiles.map((f, i) => (
                  <div key={i} className="relative w-16 h-16">
                    <img src={f.preview} className="w-full h-full object-cover rounded-lg border border-cr2" alt="preview" />
                    <button 
                      type="button"
                      onClick={() => removeFile(i)}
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
            <button type="submit" className="btn btn-primary">Salvar</button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Excluir Espaço"
      >
        <div className="space-y-6">
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-xl">
            <div className="flex items-center gap-3 mb-2">
              <Trash2 className="text-red-600" size={20} />
              <h4 className="font-bold text-red-600">Confirmar Exclusão</h4>
            </div>
            <p className="text-sm text-red-800">
              Tem certeza que deseja excluir o espaço <strong>{spaceToDelete?.nome}</strong>? 
              Esta ação é irreversível e removerá todas as configurações associadas.
            </p>
          </div>

          {activeReservations.length > 0 ? (
            <div className="space-y-3">
              <h5 className="text-xs font-bold text-gz uppercase tracking-wider">Reservas Ativas Afetadas ({activeReservations.length})</h5>
              <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                {activeReservations.map((res) => (
                  <div key={res.id} className="p-3 bg-cr border border-cr2 rounded-xl text-xs">
                    <div className="flex justify-between font-bold text-mr mb-1">
                      <span>{res.morador?.nome || 'Morador'}</span>
                      <span>{new Date(res.data).toLocaleDateString('pt-BR')}</span>
                    </div>
                    <div className="text-gz">
                      Unidade: {res.morador?.apartamento} {res.morador?.bloco ? `• Bloco ${res.morador.bloco}` : ''}
                    </div>
                    <div className="text-gz">
                      Horário: {res.hora_inicio} às {res.hora_fim}
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-red-600 font-medium italic">
                * As reservas acima serão excluídas permanentemente junto com o espaço.
              </p>
            </div>
          ) : (
            <p className="text-sm text-gz">Não há reservas ativas para este espaço.</p>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-black/5">
            <button onClick={() => setIsDeleteModalOpen(false)} className="btn btn-outline">Cancelar</button>
            <button onClick={confirmDelete} className="btn bg-red-600 text-white hover:bg-red-700">
              Confirmar Exclusão
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
