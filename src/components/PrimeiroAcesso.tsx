import React, { useState } from 'react';
import { db } from '@/src/lib/supabase';
import { Morador } from '@/src/types';
import { useToast } from '@/src/components/Toast';
import { useLoading } from '@/src/components/LoadingOverlay';
import { Lock, ArrowRight } from 'lucide-react';

interface PrimeiroAcessoProps {
  morador: Morador;
  onComplete: (newMorador: Morador) => void;
}

export function PrimeiroAcesso({ morador, onComplete }: PrimeiroAcessoProps) {
  const [senha1, setSenha1] = useState('');
  const [senha2, setSenha2] = useState('');
  const [error, setError] = useState('');
  const { showToast } = useToast();
  const { showLoad, hideLoad } = useLoading();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (senha1.length < 6) {
      setError('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    if (senha1 !== senha2) {
      setError('As senhas não conferem.');
      return;
    }

    showLoad('Salvando nova senha...');
    setError('');
    try {
      await db.patch('moradores', { senha: senha1, primeiro_acesso: false }, `id=eq.${morador.id}`);
      showToast('Senha criada com sucesso! Bem-vindo ao Condify!', 'success');
      onComplete({ ...morador, primeiro_acesso: false, senha: senha1 });
    } catch (err: any) {
      setError('Erro ao salvar: ' + err.message);
    } finally {
      hideLoad();
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-gradient-to-br from-blue-900 via-az to-blue-400 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-10 w-full max-w-[460px] text-center shadow-2xl animate-pop">
        <div className="font-display text-3xl font-black text-az mb-1">
          Condi<span className="text-dou">fy</span>
        </div>
        <div className="text-sm text-gz mb-8">Sistema de Reservas</div>

        <div className="w-16 h-16 bg-az3 text-az rounded-full flex items-center justify-center text-3xl mx-auto mb-6">
          <Lock size={32} />
        </div>

        <h2 className="font-display text-xl font-black text-mr mb-2">Primeiro acesso</h2>
        <p className="text-sm text-gz leading-relaxed mb-8">
          Bem-vindo ao Condify! Por segurança, crie uma senha pessoal para substituir a senha provisória que o administrador definiu para você.
        </p>

        <form onSubmit={handleSave} className="space-y-4 text-left">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Nova Senha</label>
            <input
              type="password"
              className="input"
              placeholder="Mínimo 6 caracteres"
              value={senha1}
              onChange={(e) => { setSenha1(e.target.value); setError(''); }}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Confirmar Senha</label>
            <input
              type="password"
              className="input"
              placeholder="Digite a senha novamente"
              value={senha2}
              onChange={(e) => { setSenha2(e.target.value); setError(''); }}
            />
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-xl text-xs font-bold border border-red-100">
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-primary w-full py-4 text-base mt-2 shadow-xl shadow-az/30">
            Salvar e entrar no sistema <ArrowRight size={18} className="ml-1" />
          </button>
        </form>

        <div className="mt-6 text-xs text-gz2 font-medium">
          Você poderá alterar sua senha depois em Meu Perfil
        </div>
      </div>
    </div>
  );
}
