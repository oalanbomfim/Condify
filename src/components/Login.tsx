import React, { useState } from 'react';
import { Building2, Home, ArrowRight } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { useToast } from './Toast';
import { useLoading } from './LoadingOverlay';
import { db } from '@/src/lib/supabase';
import { Condominio, Morador } from '@/src/types';

interface LoginProps {
  onLogin: (role: 'admin' | 'morador', user: any, condominio: Condominio) => void;
}

export function Login({ onLogin }: LoginProps) {
  const [role, setRole] = useState<'admin' | 'morador'>('admin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('123456');
  const { showToast } = useToast();
  const { showLoad, hideLoad } = useLoading();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      showToast('Preencha e-mail e senha.', 'danger');
      return;
    }

    showLoad('Verificando acesso...');
    try {
      if (role === 'admin') {
        const rows = await db.get('condominios', `email=eq.${encodeURIComponent(email)}&senha=eq.${encodeURIComponent(password)}&select=*`);
        if (!rows || rows.length === 0) {
          showToast('E-mail ou senha incorretos.', 'danger');
          return;
        }
        onLogin('admin', rows[0], rows[0]);
      } else {
        const rows = await db.get('moradores', `email=eq.${encodeURIComponent(email)}&senha=eq.${encodeURIComponent(password)}&ativo=eq.true&select=*`);
        if (!rows || rows.length === 0) {
          showToast('E-mail ou senha incorretos.', 'danger');
          return;
        }
        const morador = rows[0];
        const conds = await db.get('condominios', `id=eq.${morador.condominio_id}&select=*`);
        onLogin('morador', morador, conds[0]);
      }
      showToast('Bem-vindo!', 'success');
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 via-az to-blue-400 relative overflow-hidden p-4">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_50%,rgba(255,255,255,0.06)_0%,transparent_50%),radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.04)_0%,transparent_40%)]" />
      
      <div className="bg-white rounded-3xl p-10 w-full max-w-[420px] relative z-10 shadow-2xl animate-pop">
        <div className="text-center mb-8">
          <h1 className="font-display text-3xl font-black text-az mb-1">
            Condi<span className="text-dou">fy</span>
          </h1>
          <p className="text-gz text-sm">Sistema de Reservas para Condomínios</p>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-8">
          <button
            onClick={() => {
              setRole('admin');
              setEmail('admin@condominioX.com');
            }}
            className={cn(
              "flex flex-col items-center gap-1 p-3 rounded-xl border-2 transition-all font-semibold text-sm",
              role === 'admin' ? "border-az bg-az3 text-az" : "border-cr2 bg-cr text-gz hover:border-az/30"
            )}
          >
            <Building2 size={20} />
            Administrador
          </button>
          <button
            onClick={() => {
              setRole('morador');
              setEmail('joao@morador.com');
            }}
            className={cn(
              "flex flex-col items-center gap-1 p-3 rounded-xl border-2 transition-all font-semibold text-sm",
              role === 'morador' ? "border-az bg-az3 text-az" : "border-cr2 bg-cr text-gz hover:border-az/30"
            )}
          >
            <Home size={20} />
            Morador
          </button>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">E-mail</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
              placeholder="seu@email.com"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Senha</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
              placeholder="••••••"
            />
          </div>

          <button type="submit" className="btn btn-primary w-full py-3.5 text-base mt-2">
            Entrar na plataforma <ArrowRight size={18} className="ml-1" />
          </button>
        </form>
      </div>
    </div>
  );
}
