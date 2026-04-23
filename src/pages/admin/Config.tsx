import React, { useState } from 'react';
import { db } from '@/src/lib/supabase';
import { Condominio } from '@/src/types';
import { useToast } from '@/src/components/Toast';
import { useLoading } from '@/src/components/LoadingOverlay';
import { Settings } from 'lucide-react';

interface AdminConfigProps {
  condominio: Condominio;
}

export function AdminConfig({ condominio }: AdminConfigProps) {
  const [formData, setFormData] = useState({
    nome: condominio.nome || '',
    cnpj: condominio.cnpj || '',
    endereco: condominio.endereco || '',
    label_bloco: condominio.label_bloco || 'Bloco',
  });
  const { showToast } = useToast();
  const { showLoad, hideLoad } = useLoading();

  const handleSave = async () => {
    showLoad('Salvando...');
    try {
      await db.patch('condominios', formData, `id=eq.${condominio.id}`);
      showToast('Configurações salvas!', 'success');
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  return (
    <div className="max-w-xl">
      <div className="card">
        <div className="px-6 py-4 border-b border-black/5">
          <h3 className="font-bold text-sm uppercase tracking-wider text-gz">Dados do Condomínio</h3>
        </div>
        <div className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Nome</label>
            <input
              type="text"
              className="input"
              value={formData.nome}
              onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">CNPJ</label>
            <input
              type="text"
              className="input"
              value={formData.cnpj}
              onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Endereço</label>
            <input
              type="text"
              className="input"
              value={formData.endereco}
              onChange={(e) => setFormData({ ...formData, endereco: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Nome da Divisão (Ex: Bloco, Torre, Setor)</label>
            <input
              type="text"
              className="input"
              placeholder="Ex: Bloco"
              value={formData.label_bloco}
              onChange={(e) => setFormData({ ...formData, label_bloco: e.target.value })}
            />
          </div>
          <button onClick={handleSave} className="btn btn-primary w-full py-3.5 mt-4">
            Salvar Alterações
          </button>
        </div>
      </div>
    </div>
  );
}
