import React, { useState } from 'react';
import { db } from '@/src/lib/supabase';
import { Morador } from '@/src/types';
import { useToast } from '@/src/components/Toast';
import { useLoading } from '@/src/components/LoadingOverlay';
import { User } from 'lucide-react';

interface MoradorPerfilProps {
  morador: Morador;
}

export function MoradorPerfil({ morador }: MoradorPerfilProps) {
  const [formData, setFormData] = useState({
    nome: morador.nome || '',
    email: morador.email || '',
    senha: '',
  });
  const { showToast } = useToast();
  const { showLoad, hideLoad } = useLoading();

  const handleSave = async () => {
    if (!formData.nome || !formData.email) {
      showToast('Preencha nome e e-mail!', 'danger');
      return;
    }

    showLoad('Salvando...');
    try {
      const upd: any = { nome: formData.nome, email: formData.email };
      if (formData.senha) upd.senha = formData.senha;
      
      await db.patch('moradores', upd, `id=eq.${morador.id}`);
      showToast('Perfil atualizado!', 'success');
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
          <h3 className="font-bold text-sm uppercase tracking-wider text-gz">Meu Perfil</h3>
        </div>
        <div className="p-8 space-y-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 rounded-full bg-az3 flex items-center justify-center text-2xl font-black text-az uppercase">
              {morador.nome[0]}
            </div>
            <div>
              <div className="text-lg font-black text-mr">{morador.nome}</div>
              <div className="text-sm text-gz font-semibold">Apto {morador.apartamento}</div>
            </div>
          </div>

          <div className="space-y-4">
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
              <label className="text-xs font-bold text-gz uppercase tracking-wider">E-mail</label>
              <input
                type="email"
                className="input"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <hr className="border-black/5" />
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Nova Senha</label>
              <input
                type="password"
                className="input"
                placeholder="Deixe em branco para manter"
                value={formData.senha}
                onChange={(e) => setFormData({ ...formData, senha: e.target.value })}
              />
            </div>
          </div>

          <button onClick={handleSave} className="btn btn-primary w-full py-3.5 mt-4">
            Salvar Alterações
          </button>
        </div>
      </div>
    </div>
  );
}
