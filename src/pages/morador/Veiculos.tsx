import React, { useEffect, useState } from 'react';
import { db } from '@/src/lib/supabase';
import { Morador, Veiculo } from '@/src/types';
import { useToast } from '@/src/components/Toast';
import { useLoading } from '@/src/components/LoadingOverlay';
import { Modal } from '@/src/components/Modal';
import { 
  Plus, 
  Trash2, 
  Edit2, 
  Car, 
  Bike,
  Truck,
  Search,
  Check
} from 'lucide-react';
import { cn } from '@/src/lib/utils';

interface MoradorVeiculosProps {
  morador: Morador;
}

const TIPOS_VEICULO = [
  { id: 'carro', label: 'Carro', icon: Car },
  { id: 'moto', label: 'Moto', icon: Bike },
  { id: 'bicicleta', label: 'Bicicleta', icon: Bike },
  { id: 'carretinha', label: 'Carretinha', icon: Truck },
];

export function MoradorVeiculos({ morador }: MoradorVeiculosProps) {
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVeiculo, setEditingVeiculo] = useState<Veiculo | null>(null);
  const { showToast } = useToast();
  const { showLoad, hideLoad } = useLoading();

  const [formData, setFormData] = useState({
    tipo: 'carro' as any,
    placa: '',
    marca: '',
    modelo: '',
    cor: '',
    ano: new Date().getFullYear(),
  });

  const loadVeiculos = async () => {
    try {
      const rows = await db.get('veiculos', `morador_id=eq.${morador.id}&order=created_at.desc`);
      setVeiculos(rows);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVeiculos();
  }, [morador.id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.marca || !formData.modelo || !formData.cor) {
      showToast('Preencha os campos obrigatórios!', 'danger');
      return;
    }

    showLoad(editingVeiculo ? 'Atualizando...' : 'Cadastrando...');
    try {
      const payload = {
        ...formData,
        morador_id: morador.id,
        condominio_id: morador.condominio_id,
        ano: Number(formData.ano)
      };

      if (editingVeiculo) {
        await db.patch('veiculos', payload, `id=eq.${editingVeiculo.id}`);
        showToast('Veículo atualizado com sucesso!', 'success');
      } else {
        await db.post('veiculos', payload);
        showToast('Veículo cadastrado com sucesso!', 'success');
      }

      setIsModalOpen(false);
      loadVeiculos();
    } catch (err: any) {
      showToast('Erro ao salvar: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Deseja realmente excluir este veículo?')) return;
    
    showLoad('Excluindo...');
    try {
      await db.delete('veiculos', `id=eq.${id}`);
      showToast('Veículo removido!', 'success');
      loadVeiculos();
    } catch (err: any) {
      showToast('Erro ao excluir: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  const openModal = (veiculo?: Veiculo) => {
    if (veiculo) {
      setEditingVeiculo(veiculo);
      setFormData({
        tipo: veiculo.tipo,
        placa: veiculo.placa || '',
        marca: veiculo.marca,
        modelo: veiculo.modelo,
        cor: veiculo.cor,
        ano: veiculo.ano,
      });
    } else {
      setEditingVeiculo(null);
      setFormData({
        tipo: 'carro',
        placa: '',
        marca: '',
        modelo: '',
        cor: '',
        ano: new Date().getFullYear(),
      });
    }
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-mr flex items-center gap-2">
            <Car className="text-az" />
            Meus Veículos
          </h2>
          <p className="text-xs text-gz font-medium">Cadastre e gerencie os veículos da sua unidade</p>
        </div>
        <button onClick={() => openModal()} className="btn btn-primary">
          <Plus size={18} />
          Novo Veículo
        </button>
      </div>

      {loading ? (
        <div className="text-center py-20 text-gz">Carregando veículos...</div>
      ) : veiculos.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {veiculos.map((v) => {
            const TipoIcon = TIPOS_VEICULO.find(t => t.id === v.tipo)?.icon || Car;
            return (
              <div key={v.id} className="card p-5 space-y-4 group">
                <div className="flex items-start justify-between">
                  <div className="w-12 h-12 bg-az3 text-az rounded-2xl flex items-center justify-center">
                    <TipoIcon size={24} />
                  </div>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => openModal(v)}
                      className="p-2 bg-cr text-az rounded-lg hover:bg-az3 transition-colors"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button 
                      onClick={() => handleDelete(v.id)}
                      className="p-2 bg-red-50 text-red-500 rounded-lg hover:bg-red-500 hover:text-white transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 bg-cr2 text-gz text-[10px] font-bold rounded uppercase tracking-wider">
                      {v.tipo}
                    </span>
                    {v.placa && (
                      <span className="px-2 py-0.5 bg-mr text-white text-[10px] font-mono font-bold rounded uppercase tracking-wider">
                        {v.placa}
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-lg font-black text-mr">{v.marca} {v.modelo}</h3>
                  <p className="text-xs text-gz font-medium">{v.cor} • {v.ano}</p>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card p-20 text-center space-y-4">
          <div className="w-16 h-16 bg-az3 text-az rounded-full flex items-center justify-center mx-auto">
            <Car size={32} />
          </div>
          <div className="max-w-xs mx-auto">
            <h3 className="font-bold text-mr">Nenhum veículo cadastrado</h3>
            <p className="text-sm text-gz">Você ainda não cadastrou nenhum veículo para a sua unidade.</p>
          </div>
          <button onClick={() => openModal()} className="btn btn-primary mx-auto">
            <Plus size={18} />
            Cadastrar Primeiro Veículo
          </button>
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingVeiculo ? 'Editar Veículo' : 'Novo Veículo'}
        className="max-w-[600px]"
      >
        <form onSubmit={handleSave} className="space-y-6">
          <div className="space-y-3">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Tipo de Veículo</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {TIPOS_VEICULO.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFormData({ ...formData, tipo: t.id as any })}
                  className={cn(
                    "flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all",
                    formData.tipo === t.id 
                      ? "bg-az3 border-az text-az" 
                      : "bg-white border-black/5 text-gz hover:bg-az4"
                  )}
                >
                  <t.icon size={24} />
                  <span className="text-[10px] font-bold uppercase">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Placa</label>
              <input 
                type="text" 
                className="input font-mono uppercase" 
                placeholder="ABC-1234"
                value={formData.placa}
                onChange={(e) => setFormData({ ...formData, placa: e.target.value.toUpperCase() })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Ano</label>
              <input 
                type="number" 
                className="input" 
                value={formData.ano}
                onChange={(e) => setFormData({ ...formData, ano: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Marca</label>
              <input 
                type="text" 
                className="input" 
                placeholder="Ex: Toyota"
                value={formData.marca}
                onChange={(e) => setFormData({ ...formData, marca: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Modelo</label>
              <input 
                type="text" 
                className="input" 
                placeholder="Ex: Corolla"
                value={formData.modelo}
                onChange={(e) => setFormData({ ...formData, modelo: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Cor</label>
              <input 
                type="text" 
                className="input" 
                placeholder="Ex: Prata"
                value={formData.cor}
                onChange={(e) => setFormData({ ...formData, cor: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-black/5">
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-outline">Cancelar</button>
            <button type="submit" className="btn btn-primary px-8">Salvar Veículo</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
