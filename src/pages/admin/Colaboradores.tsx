import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Plus, 
  Search, 
  Trash2, 
  Edit2, 
  Save, 
  X,
  Briefcase,
  Phone,
  Mail,
  Clock,
  UserPlus
} from 'lucide-react';
import { db } from '../../lib/supabase';
import { Condominio, Colaborador } from '../../types';
import { useToast } from '../../components/Toast';
import { Modal } from '../../components/Modal';
import { cn } from '../../lib/utils';

interface AdminColaboradoresProps {
  condominio: Condominio;
}

export function AdminColaboradores({ condominio }: AdminColaboradoresProps) {
  const [colaboradores, setColaboradores] = useState<Colaborador[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingColaborador, setEditingColaborador] = useState<Colaborador | null>(null);
  const { showToast } = useToast();

  const [formData, setFormData] = useState<Partial<Colaborador>>({
    nome: '',
    cargo: '',
    categoria: 'gestao',
    telefone: '',
    email: '',
    horario: '',
    foto_url: ''
  });

  const formatPhone = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    if (numbers.length <= 11) {
      return numbers
        .replace(/(\d{2})(\d)/, '($1) $2')
        .replace(/(\d{5})(\d)/, '$1-$2')
        .replace(/(-\d{4})\d+?$/, '$1');
    }
    return value.substring(0, 15);
  };

  useEffect(() => {
    fetchColaboradores();
  }, [condominio.id]);

  const fetchColaboradores = async () => {
    try {
      setLoading(true);
      const data = await db.get('colaboradores', `condominio_id=eq.${condominio.id}`);
      setColaboradores(data || []);
    } catch (err) {
      console.error('Error fetching colaboradores:', err);
      showToast('Erro ao carregar colaboradores', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingColaborador) {
        await db.patch('colaboradores', {
          ...formData,
          condominio_id: condominio.id
        }, `id=eq.${editingColaborador.id}`);
        showToast('Colaborador atualizado com sucesso', 'success');
      } else {
        await db.post('colaboradores', {
          ...formData,
          condominio_id: condominio.id,
          created_at: new Date().toISOString()
        });
        showToast('Colaborador adicionado com sucesso', 'success');
      }
      setIsModalOpen(false);
      setEditingColaborador(null);
      setFormData({
        nome: '',
        cargo: '',
        categoria: 'gestao',
        telefone: '',
        email: '',
        horario: '',
        foto_url: ''
      });
      fetchColaboradores();
    } catch (err) {
      console.error('Error saving colaborador:', err);
      showToast('Erro ao salvar colaborador', 'danger');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja remover este colaborador?')) return;
    try {
      await db.delete('colaboradores', `id=eq.${id}`);
      showToast('Colaborador removido com sucesso', 'success');
      fetchColaboradores();
    } catch (err) {
      console.error('Error deleting colaborador:', err);
      showToast('Erro ao remover colaborador', 'danger');
    }
  };

  const filteredColaboradores = colaboradores.filter(c => 
    c.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.cargo.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const gestao = filteredColaboradores.filter(c => c.categoria === 'gestao');
  const outros = filteredColaboradores.filter(c => c.categoria === 'outros');

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gz" size={18} />
          <input
            type="text"
            placeholder="Buscar por nome ou cargo..."
            className="input pl-10 w-full"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button 
          onClick={() => {
            setEditingColaborador(null);
            setFormData({
              nome: '',
              cargo: '',
              categoria: 'gestao',
              telefone: '',
              email: '',
              horario: '',
              foto_url: ''
            });
            setIsModalOpen(true);
          }}
          className="btn btn-primary"
        >
          <UserPlus size={18} />
          Novo Colaborador
        </button>
      </div>

      {loading ? (
        <div className="text-center py-20">
          <div className="animate-spin w-8 h-8 border-4 border-az border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-gz">Carregando colaboradores...</p>
        </div>
      ) : (
        <div className="space-y-12">
          {/* Gestão Section */}
          <section className="space-y-6">
            <div className="flex items-center gap-3 pb-2 border-b border-black/5">
              <div className="w-10 h-10 bg-az/10 text-az rounded-xl flex items-center justify-center">
                <Briefcase size={20} />
              </div>
              <div>
                <h2 className="text-xl font-black text-mr">Administração / Gestão</h2>
                <p className="text-xs text-gz font-bold uppercase tracking-widest">Responsáveis pela gestão do condomínio</p>
              </div>
            </div>

            {gestao.length === 0 ? (
              <div className="card p-8 text-center text-gz bg-white/50">
                Nenhum colaborador cadastrado nesta categoria.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                {gestao.map((c, index) => (
                  <ColaboradorCard 
                    key={`${c.id}-${index}`} 
                    colaborador={c} 
                    onEdit={() => {
                      setEditingColaborador(c);
                      setFormData(c);
                      setIsModalOpen(true);
                    }}
                    onDelete={() => handleDelete(c.id)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Outros Section */}
          <section className="space-y-6">
            <div className="flex items-center gap-3 pb-2 border-b border-black/5">
              <div className="w-10 h-10 bg-dou/10 text-dou rounded-xl flex items-center justify-center">
                <Users size={20} />
              </div>
              <div>
                <h2 className="text-xl font-black text-mr">Demais Colaboradores</h2>
                <p className="text-xs text-gz font-bold uppercase tracking-widest">Funcionários e prestadores de serviço</p>
              </div>
            </div>

            {outros.length === 0 ? (
              <div className="card p-8 text-center text-gz bg-white/50">
                Nenhum colaborador cadastrado nesta categoria.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                {outros.map((c, index) => (
                  <ColaboradorCard 
                    key={`${c.id}-${index}`} 
                    colaborador={c} 
                    onEdit={() => {
                      setEditingColaborador(c);
                      setFormData(c);
                      setIsModalOpen(true);
                    }}
                    onDelete={() => handleDelete(c.id)}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingColaborador ? 'Editar Colaborador' : 'Adicionar Colaborador'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="label">Nome Completo</label>
              <input
                type="text"
                required
                className="input w-full"
                value={formData.nome}
                onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
              />
            </div>
            
            <div>
              <label className="label">Cargo / Função</label>
              <input
                type="text"
                required
                className="input w-full"
                value={formData.cargo}
                onChange={(e) => setFormData({ ...formData, cargo: e.target.value })}
              />
            </div>

            <div>
              <label className="label">Categoria</label>
              <select
                className="input w-full"
                value={formData.categoria}
                onChange={(e) => setFormData({ ...formData, categoria: e.target.value as any })}
              >
                <option value="gestao">Administração / Gestão</option>
                <option value="outros">Outros Colaboradores</option>
              </select>
            </div>

            <div>
              <label className="label">Telefone</label>
              <input
                type="text"
                className="input w-full"
                placeholder="(00) 00000-0000"
                maxLength={15}
                value={formData.telefone}
                onChange={(e) => setFormData({ ...formData, telefone: formatPhone(e.target.value) })}
              />
            </div>

            <div>
              <label className="label">E-mail</label>
              <input
                type="email"
                className="input w-full"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>

            <div className="md:col-span-2">
              <label className="label">Horário de Atendimento / Trabalho</label>
              <input
                type="text"
                placeholder="Ex: Seg a Sex, 08:00 às 18:00"
                className="input w-full"
                value={formData.horario}
                onChange={(e) => setFormData({ ...formData, horario: e.target.value })}
              />
            </div>

            <div className="md:col-span-2">
              <label className="label">URL da Foto (opcional)</label>
              <input
                type="url"
                className="input w-full"
                value={formData.foto_url}
                onChange={(e) => setFormData({ ...formData, foto_url: e.target.value })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-outline">
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary">
              <Save size={18} />
              Salvar Colaborador
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function ColaboradorCard({ 
  colaborador, 
  onEdit, 
  onDelete 
}: { 
  colaborador: Colaborador; 
  onEdit: () => void; 
  onDelete: () => void;
}) {
  return (
    <div className="card p-4 flex items-center gap-4 hover:border-az transition-all group relative">
      <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-cr overflow-hidden flex-shrink-0 border border-black/5">
        {colaborador.foto_url ? (
          <img src={colaborador.foto_url} alt={colaborador.nome} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          <Users className="text-gz/30" size={28} />
        )}
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-black text-mr leading-tight truncate">{colaborador.nome}</h3>
            <p className="text-xs sm:text-sm font-bold text-az truncate">{colaborador.cargo}</p>
          </div>
          <div className="flex gap-1 sm:opacity-0 group-hover:opacity-100 transition-opacity">
            <button onClick={onEdit} className="p-1.5 text-gz hover:text-az hover:bg-az/10 rounded-lg transition-colors">
              <Edit2 size={14} />
            </button>
            <button onClick={onDelete} className="p-1.5 text-gz hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors">
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 pt-2 border-t border-black/5">
          {colaborador.telefone && (
            <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-gz">
              <Phone size={12} className="text-az" />
              {colaborador.telefone}
            </div>
          )}
          {colaborador.email && (
            <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-gz">
              <Mail size={12} className="text-az" />
              <span className="truncate max-w-[120px] sm:max-w-none">{colaborador.email}</span>
            </div>
          )}
          {colaborador.horario && (
            <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-gz">
              <Clock size={12} className="text-az" />
              {colaborador.horario}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
