import React, { useEffect, useState, useRef } from 'react';
import { db } from '@/src/lib/supabase';
import { Condominio, Morador } from '@/src/types';
import { useToast } from '@/src/components/Toast';
import { useLoading } from '@/src/components/LoadingOverlay';
import { Modal } from '@/src/components/Modal';
import { Search, UserPlus, Edit2, ShieldAlert, Trash2, Upload } from 'lucide-react';
import { cn, maskPhone, maskCPF } from '@/src/lib/utils';
import Papa from 'papaparse';

interface AdminMoradoresProps {
  condominio: Condominio;
}

export function AdminMoradores({ condominio }: AdminMoradoresProps) {
  const [moradores, setMoradores] = useState<Morador[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMorador, setEditingMorador] = useState<Morador | null>(null);
  const { showToast } = useToast();
  const { showLoad, hideLoad } = useLoading();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    nome: '',
    bloco: '',
    apartamento: '',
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
      const rows = await db.get('moradores', `condominio_id=eq.${condominio.id}&order=nome.asc&select=*`);
      setMoradores(rows);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMoradores();
  }, [condominio.id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nome || !formData.apartamento || !formData.email) {
      showToast('Preencha os campos obrigatórios!', 'danger');
      return;
    }

    showLoad(editingMorador ? 'Atualizando...' : 'Cadastrando...');
    try {
      if (editingMorador) {
        await db.patch('moradores', formData, `id=eq.${editingMorador.id}`);
        showToast('Morador atualizado!', 'success');
      } else {
        await db.post('moradores', {
          ...formData,
          condominio_id: condominio.id,
          ativo: true,
          primeiro_acesso: true,
          senha: formData.senha || '123456'
        });
        showToast('Morador cadastrado!', 'success');
      }
      setIsModalOpen(false);
      loadMoradores();
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  const toggleAtivo = async (id: string, currentStatus: boolean) => {
    try {
      await db.patch('moradores', { ativo: !currentStatus }, `id=eq.${id}`);
      showToast(currentStatus ? 'Morador bloqueado.' : 'Morador ativado.', 'info');
      loadMoradores();
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    }
  };

  const deleteMorador = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este morador?')) return;
    try {
      await db.delete('moradores', `id=eq.${id}`);
      showToast('Morador removido.', 'success');
      loadMoradores();
    } catch (err: any) {
      console.error('Erro ao excluir:', err);
      showToast('Erro ao excluir o morador.', 'danger');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    showLoad('Importando moradores...');
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          const moradoresImportados = results.data.map((row: any) => ({
            nome: row.nome,
            bloco: row.bloco || '',
            apartamento: row.apartamento,
            email: row.email,
            senha: row.senha || '123456',
            sexo: row.sexo || 'masculino',
            parentesco: row.parentesco || '',
            data_nascimento: row.data_nascimento || null,
            celular: row.celular || '',
            cpf: row.cpf || '',
            identidade: row.identidade || '',
            eh_proprietario: row.eh_proprietario === 'true',
            inquilino: row.inquilino === 'true',
            condominio_id: condominio.id,
            ativo: true,
            primeiro_acesso: true
          }));

          await db.post('moradores', moradoresImportados);
          showToast(`${moradoresImportados.length} moradores importados com sucesso!`, 'success');
          loadMoradores();
        } catch (err: any) {
          showToast('Erro ao importar: ' + err.message, 'danger');
        } finally {
          hideLoad();
        }
      },
      error: (err) => {
        showToast('Erro ao ler arquivo: ' + err.message, 'danger');
        hideLoad();
      }
    });
  };

  const filtered = moradores.filter(m => 
    m.nome.toLowerCase().includes(search.toLowerCase()) || 
    (m.bloco || '').toLowerCase().includes(search.toLowerCase()) ||
    m.apartamento.toLowerCase().includes(search.toLowerCase()) ||
    m.email.toLowerCase().includes(search.toLowerCase()) ||
    `${m.bloco || ''}${m.apartamento}`.toLowerCase().includes(search.replace(/\s/g, '').toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gz" size={18} />
          <input
            type="text"
            placeholder="Buscar morador..."
            className="input pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <input 
            type="file" 
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".csv"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="btn btn-outline w-full sm:w-auto"
          >
            <Upload size={18} />
            Importar CSV
          </button>
          <button 
            onClick={() => {
              setEditingMorador(null);
              setFormData({ 
                nome: '', 
                bloco: '', 
                apartamento: '', 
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
            className="btn btn-primary w-full sm:w-auto"
          >
            <UserPlus size={18} />
            Novo Morador
          </button>
        </div>
      </div>

      <div className="card">
        <div className="px-6 py-4 border-b border-black/5 flex items-center justify-between">
          <h3 className="font-bold text-sm uppercase tracking-wider text-gz">Moradores</h3>
          <span className="px-2.5 py-1 bg-cr2 text-gz rounded-full text-[10px] font-bold">
            {moradores.length} cadastrados
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cr border-b border-black/5">
                <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Morador</th>
                <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">{condominio.label_bloco || 'Bloco'}</th>
                <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Apto</th>
                <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">E-mail</th>
                <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Senha</th>
                <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Status</th>
                <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length > 0 ? (
                filtered.map((m) => (
                  <tr key={m.id} className="border-b border-black/5 hover:bg-az4 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-az3 flex items-center justify-center text-az font-bold text-xs uppercase">
                          {m.nome[0]}
                        </div>
                        <span className="font-semibold text-sm">{m.nome}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-cr2 text-gz rounded-lg text-[10px] font-bold">
                        {m.bloco || '-'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-az3 text-az rounded-lg text-[10px] font-bold">
                        {m.apartamento}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gz">{m.email}</td>
                    <td className="px-6 py-4">
                      <code className="bg-cr px-2 py-1 rounded text-[11px] font-mono">
                        {m.primeiro_acesso ? m.senha : '******'}
                      </code>
                    </td>
                    <td className="px-6 py-4">
                      {m.ativo ? (
                        <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-[10px] font-bold uppercase">Ativo</span>
                      ) : (
                        <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-[10px] font-bold uppercase">Inativo</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button 
                          onClick={() => {
                            setEditingMorador(m);
                            setFormData({ 
                              nome: m.nome, 
                              bloco: m.bloco || '', 
                              apartamento: m.apartamento, 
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
                        <button 
                          onClick={() => toggleAtivo(m.id, m.ativo)}
                          className={cn(
                            "p-2 border rounded-lg transition-colors",
                            m.ativo ? "bg-red-50 border-red-200 text-red-600 hover:bg-red-100" : "bg-green-50 border-green-200 text-green-600 hover:bg-green-100"
                          )}
                          title={m.ativo ? "Bloquear" : "Ativar"}
                        >
                          <ShieldAlert size={14} />
                        </button>
                        <button 
                          onClick={() => deleteMorador(m.id)}
                          className="p-2 bg-red-50 border border-red-200 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                          title="Excluir"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-gz text-sm">
                    Nenhum morador encontrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingMorador ? 'Editar Morador' : 'Novo Morador'}
        className="max-w-[800px]"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Nome</label>
              <input
                type="text"
                className="input"
                placeholder="Ex: João Silva"
                value={formData.nome}
                onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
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
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Parentesco</label>
              <input
                type="text"
                className="input"
                placeholder="Ex: Titular, Cônjuge, Filho..."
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
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">{condominio.label_bloco || 'Bloco'}</label>
              <input
                type="text"
                className="input"
                placeholder="Ex: A"
                value={formData.bloco}
                onChange={(e) => setFormData({ ...formData, bloco: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Apartamento</label>
              <input
                type="text"
                className="input"
                placeholder="Ex: 302"
                value={formData.apartamento}
                onChange={(e) => setFormData({ ...formData, apartamento: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 bg-cr rounded-xl border border-cr2">
              <input 
                type="checkbox" 
                id="eh_proprietario"
                className="w-4 h-4 rounded border-cr2 text-az focus:ring-az"
                checked={formData.eh_proprietario}
                onChange={(e) => setFormData({ ...formData, eh_proprietario: e.target.checked })}
              />
              <label htmlFor="eh_proprietario" className="text-sm font-semibold cursor-pointer">Proprietário?</label>
            </div>
            <div className="flex items-center gap-3 p-3 bg-cr rounded-xl border border-cr2">
              <input 
                type="checkbox" 
                id="inquilino"
                className="w-4 h-4 rounded border-cr2 text-az focus:ring-az"
                checked={formData.inquilino}
                onChange={(e) => setFormData({ ...formData, inquilino: e.target.checked })}
              />
              <label htmlFor="inquilino" className="text-sm font-semibold cursor-pointer">Inquilino?</label>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Senha Provisória</label>
            <input
              type="text"
              className="input"
              value={formData.senha}
              onChange={(e) => setFormData({ ...formData, senha: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-outline">Cancelar</button>
            <button type="submit" className="btn btn-primary">Salvar</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
