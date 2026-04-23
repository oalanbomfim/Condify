import React, { useEffect, useState } from 'react';
import { db } from '@/src/lib/supabase';
import { Condominio, Morador } from '@/src/types';
import { useToast } from '@/src/components/Toast';
import { useLoading } from '@/src/components/LoadingOverlay';
import { Modal } from '@/src/components/Modal';
import { Search, UserPlus, Edit2, Trash2, Users } from 'lucide-react';
import { cn, maskPhone, maskCPF } from '@/src/lib/utils';

interface MoradorMoradoresProps {
  morador: Morador;
  condominio: Condominio;
}

export function MoradorMoradores({ morador, condominio }: MoradorMoradoresProps) {
  const [moradores, setMoradores] = useState<Morador[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMorador, setEditingMorador] = useState<Morador | null>(null);
  const { showToast } = useToast();
  const { showLoad, hideLoad } = useLoading();

  const [formData, setFormData] = useState({
    nome: '',
    email: '',
    senha: '',
    sexo: 'masculino' as 'masculino' | 'feminino' | 'outro',
    parentesco: '',
    data_nascimento: '',
    celular: '',
    cpf: '',
    identidade: '',
    eh_proprietario: false,
    inquilino: false,
  });

  const loadMoradores = async () => {
    try {
      // Filter by same unit (bloco and apartamento)
      const query = `condominio_id=eq.${condominio.id}&apartamento=eq.${morador.apartamento}${morador.bloco ? `&bloco=eq.${morador.bloco}` : ''}&order=nome.asc&select=*`;
      const rows = await db.get('moradores', query);
      setMoradores(rows);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMoradores();
  }, [condominio.id, morador.apartamento, morador.bloco]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nome || !formData.email) {
      showToast('Preencha os campos obrigatórios!', 'danger');
      return;
    }

    showLoad(editingMorador ? 'Atualizando...' : 'Cadastrando...');
    try {
      if (editingMorador && !morador.eh_proprietario && editingMorador.eh_proprietario) {
        showToast('Apenas proprietários podem editar outros proprietários!', 'warn');
        hideLoad();
        return;
      }

      if (!morador.eh_proprietario && formData.eh_proprietario) {
        showToast('Apenas proprietários podem definir novos proprietários!', 'warn');
        hideLoad();
        return;
      }

      const payload = {
        ...formData,
        bloco: morador.bloco,
        apartamento: morador.apartamento,
        condominio_id: condominio.id,
        ativo: true,
        primeiro_acesso: true,
        senha: formData.senha || '123456'
      };

      if (editingMorador) {
        await db.patch('moradores', payload, `id=eq.${editingMorador.id}`);
        showToast('Cadastro atualizado!', 'success');
      } else {
        await db.post('moradores', payload);
        showToast('Novo morador cadastrado!', 'success');
      }
      setIsModalOpen(false);
      loadMoradores();
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  const deleteMorador = async (id: string) => {
    const target = moradores.find(m => m.id === id);
    
    if (id === morador.id) {
      showToast('Você não pode excluir seu próprio cadastro!', 'warn');
      return;
    }

    if (!morador.eh_proprietario && target?.eh_proprietario) {
      showToast('Apenas proprietários podem remover outros proprietários!', 'warn');
      return;
    }

    if (!confirm('Tem certeza que deseja excluir este morador?')) return;
    try {
      await db.delete('moradores', `id=eq.${id}`);
      showToast('Morador removido.', 'danger');
      loadMoradores();
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    }
  };

  const filtered = moradores.filter(m => 
    m.nome.toLowerCase().includes(search.toLowerCase()) || 
    m.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-mr flex items-center gap-2">
            <Users className="text-az" />
            Moradores da Unidade
          </h2>
          <p className="text-xs text-gz font-medium">Gerencie quem mora ou é proprietário desta unidade</p>
        </div>
        <button 
          onClick={() => {
            setEditingMorador(null);
            setFormData({ 
              nome: '', 
              email: '', 
              senha: '123456',
              sexo: 'masculino',
              parentesco: '',
              data_nascimento: '',
              celular: '',
              cpf: '',
              identidade: '',
              eh_proprietario: false,
              inquilino: false
            });
            setIsModalOpen(true);
          }}
          className="btn btn-primary"
        >
          <UserPlus size={18} />
          Adicionar Pessoa
        </button>
      </div>

      <div className="card">
        <div className="px-6 py-4 border-b border-black/5 flex items-center justify-between">
          <div className="relative max-w-xs w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gz" size={16} />
            <input
              type="text"
              placeholder="Buscar..."
              className="input pl-10 h-9 text-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span className="text-[10px] font-bold text-gz uppercase">
            {moradores.length} pessoas na unidade {morador.bloco ? `${morador.bloco} - ` : ''}{morador.apartamento}
          </span>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cr border-b border-black/5">
                <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Nome</th>
                <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Parentesco</th>
                <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Tipo</th>
                <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Contato</th>
                <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Ações</th>
              </tr>
            </thead>
            <tbody>
              {/* Proprietários */}
              {filtered.filter(m => m.eh_proprietario).length > 0 && (
                <tr className="bg-mr/5">
                  <td colSpan={5} className="px-6 py-2 text-[10px] font-black uppercase tracking-widest text-mr/40">Proprietários</td>
                </tr>
              )}
              {filtered.filter(m => m.eh_proprietario).map((m) => (
                <tr key={m.id} className="border-b border-black/5 hover:bg-az4 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-mr/10 flex items-center justify-center text-mr font-bold text-xs uppercase">
                        {m.nome[0]}
                      </div>
                      <div>
                        <div className="font-semibold text-sm">{m.nome}</div>
                        <div className="text-[10px] text-gz">{m.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-mr font-medium">
                    {m.parentesco || '-'}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1">
                      <span className="px-2 py-0.5 bg-mr text-white rounded text-[9px] font-bold uppercase">Proprietário</span>
                      {m.inquilino && (
                        <span className="px-2 py-0.5 bg-az text-white rounded text-[9px] font-bold uppercase">Inquilino</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gz">
                    {m.celular || '-'}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      {morador.eh_proprietario && (
                        <>
                          <button 
                            onClick={() => {
                              setEditingMorador(m);
                              setFormData({ 
                                nome: m.nome, 
                                email: m.email, 
                                senha: m.senha || '',
                                sexo: m.sexo || 'masculino',
                                parentesco: m.parentesco || '',
                                data_nascimento: m.data_nascimento || '',
                                celular: m.celular || '',
                                cpf: m.cpf || '',
                                identidade: m.identidade || '',
                                eh_proprietario: m.eh_proprietario || false,
                                inquilino: m.inquilino || false
                              });
                              setIsModalOpen(true);
                            }}
                            className="p-2 bg-cr border border-cr2 rounded-lg hover:bg-az3 hover:text-az transition-colors"
                            title="Editar"
                          >
                            <Edit2 size={14} />
                          </button>
                          {m.id !== morador.id && (
                            <button 
                              onClick={() => deleteMorador(m.id)}
                              className="p-2 bg-red-50 border border-red-200 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                              title="Excluir"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {/* Moradores */}
              {filtered.filter(m => !m.eh_proprietario).length > 0 && (
                <tr className="bg-az/5">
                  <td colSpan={5} className="px-6 py-2 text-[10px] font-black uppercase tracking-widest text-az/40">Moradores</td>
                </tr>
              )}
              {filtered.filter(m => !m.eh_proprietario).map((m) => (
                <tr key={m.id} className="border-b border-black/5 hover:bg-az4 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-az3 flex items-center justify-center text-az font-bold text-xs uppercase">
                        {m.nome[0]}
                      </div>
                      <div>
                        <div className="font-semibold text-sm">{m.nome}</div>
                        <div className="text-[10px] text-gz">{m.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-mr font-medium">
                    {m.parentesco || '-'}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1">
                      {m.inquilino && (
                        <span className="px-2 py-0.5 bg-az text-white rounded text-[9px] font-bold uppercase">Inquilino</span>
                      )}
                      <span className="px-2 py-0.5 bg-cr2 text-gz rounded text-[9px] font-bold uppercase">Morador</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gz">
                    {m.celular || '-'}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      {(morador.eh_proprietario || m.id === morador.id) && (
                        <button 
                          onClick={() => {
                            setEditingMorador(m);
                            setFormData({ 
                              nome: m.nome, 
                              email: m.email, 
                              senha: m.senha || '',
                              sexo: m.sexo || 'masculino',
                              parentesco: m.parentesco || '',
                              data_nascimento: m.data_nascimento || '',
                              celular: m.celular || '',
                              cpf: m.cpf || '',
                              identidade: m.identidade || '',
                              eh_proprietario: m.eh_proprietario || false,
                              inquilino: m.inquilino || false
                            });
                            setIsModalOpen(true);
                          }}
                          className="p-2 bg-cr border border-cr2 rounded-lg hover:bg-az3 hover:text-az transition-colors"
                          title="Editar"
                        >
                          <Edit2 size={14} />
                        </button>
                      )}
                      {m.id !== morador.id && morador.eh_proprietario && (
                        <button 
                          onClick={() => deleteMorador(m.id)}
                          className="p-2 bg-red-50 border border-red-200 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                          title="Excluir"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingMorador ? 'Editar Cadastro' : 'Novo Cadastro'}
        className="max-w-[800px]"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Nome Completo</label>
              <input
                type="text"
                className="input"
                placeholder="Ex: Maria Oliveira"
                value={formData.nome}
                onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Sexo</label>
              <select 
                className="input"
                value={formData.sexo}
                onChange={(e) => setFormData({ ...formData, sexo: e.target.value as any })}
              >
                <option value="masculino">Masculino</option>
                <option value="feminino">Feminino</option>
                <option value="outro">Outro</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">E-mail</label>
              <input
                type="email"
                className="input"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Parentesco</label>
              <input
                type="text"
                className="input"
                placeholder="Ex: Cônjuge, Filho, Inquilino..."
                value={formData.parentesco}
                onChange={(e) => setFormData({ ...formData, parentesco: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Data de Nascimento</label>
              <input
                type="date"
                className="input"
                value={formData.data_nascimento}
                onChange={(e) => setFormData({ ...formData, data_nascimento: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Celular</label>
              <input
                type="text"
                className="input"
                placeholder="(00) 00000-0000"
                value={formData.celular}
                onChange={(e) => setFormData({ ...formData, celular: maskPhone(e.target.value) })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">CPF</label>
              <input
                type="text"
                className="input"
                placeholder="000.000.000-00"
                value={formData.cpf}
                onChange={(e) => setFormData({ ...formData, cpf: maskCPF(e.target.value) })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Identidade (RG)</label>
              <input
                type="text"
                className="input"
                value={formData.identidade}
                onChange={(e) => setFormData({ ...formData, identidade: e.target.value })}
              />
            </div>
            <div className={cn(
              "flex items-center gap-3 p-3 bg-cr rounded-xl border border-cr2 mt-6",
              !morador.eh_proprietario && "opacity-50 cursor-not-allowed"
            )}>
              <input 
                type="checkbox" 
                id="m_eh_proprietario"
                className="w-4 h-4 rounded border-cr2 text-az focus:ring-az"
                checked={formData.eh_proprietario}
                onChange={(e) => setFormData({ ...formData, eh_proprietario: e.target.checked })}
                disabled={!morador.eh_proprietario}
              />
              <label htmlFor="m_eh_proprietario" className="text-sm font-semibold cursor-pointer">Proprietário?</label>
            </div>
            <div className="flex items-center gap-3 p-3 bg-cr rounded-xl border border-cr2 mt-6">
              <input 
                type="checkbox" 
                id="m_inquilino"
                className="w-4 h-4 rounded border-cr2 text-az focus:ring-az"
                checked={formData.inquilino}
                onChange={(e) => setFormData({ ...formData, inquilino: e.target.checked })}
              />
              <label htmlFor="m_inquilino" className="text-sm font-semibold cursor-pointer">Inquilino?</label>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Senha de Acesso</label>
            <input
              type="text"
              className="input"
              placeholder="Senha para o morador acessar o sistema"
              value={formData.senha}
              onChange={(e) => setFormData({ ...formData, senha: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-black/5">
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-outline">Cancelar</button>
            <button type="submit" className="btn btn-primary px-8">Salvar</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
