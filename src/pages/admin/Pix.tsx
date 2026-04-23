import React, { useState } from 'react';
import { db } from '@/src/lib/supabase';
import { Condominio } from '@/src/types';
import { useToast } from '@/src/components/Toast';
import { useLoading } from '@/src/components/LoadingOverlay';
import { CreditCard, Info, QrCode } from 'lucide-react';

interface AdminPixProps {
  condominio: Condominio;
}

export function AdminPix({ condominio }: AdminPixProps) {
  const [formData, setFormData] = useState({
    pix_chave: condominio.pix_chave || '',
    pix_tipo: condominio.pix_tipo || 'Email',
    pix_qrcode: condominio.pix_qrcode || '',
  });
  const { showToast } = useToast();
  const { showLoad, hideLoad } = useLoading();

  const handleSave = async () => {
    showLoad('Salvando...');
    try {
      await db.patch('condominios', formData, `id=eq.${condominio.id}`);
      showToast('Configurações PIX salvas!', 'success');
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl">
      <div className="card">
        <div className="px-6 py-4 border-b border-black/5">
          <h3 className="font-bold text-sm uppercase tracking-wider text-gz">Configuração do PIX</h3>
        </div>
        <div className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Chave PIX</label>
            <input
              type="text"
              className="input"
              placeholder="CPF, CNPJ, e-mail ou telefone"
              value={formData.pix_chave}
              onChange={(e) => setFormData({ ...formData, pix_chave: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Tipo da Chave</label>
            <select 
              className="input"
              value={formData.pix_tipo}
              onChange={(e) => setFormData({ ...formData, pix_tipo: e.target.value })}
            >
              <option>Email</option>
              <option>CPF</option>
              <option>CNPJ</option>
              <option>Telefone</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">URL do QR Code</label>
            <input
              type="text"
              className="input"
              placeholder="https://..."
              value={formData.pix_qrcode}
              onChange={(e) => setFormData({ ...formData, pix_qrcode: e.target.value })}
            />
          </div>
          <button onClick={handleSave} className="btn btn-primary w-full py-3 mt-4">
            Salvar Configuração
          </button>
        </div>
      </div>

      <div className="space-y-6">
        <div className="bg-gradient-to-br from-blue-900 to-az rounded-2xl p-8 text-white text-center shadow-xl">
          <h3 className="font-display text-xl font-black mb-1">Preview do Morador</h3>
          <div className="bg-white rounded-xl p-4 w-40 h-40 mx-auto my-6 flex items-center justify-center text-gz text-xs overflow-hidden">
            {formData.pix_qrcode ? (
              <img src={formData.pix_qrcode} className="w-full h-full object-contain" alt="QR Code" />
            ) : (
              <QrCode size={48} className="opacity-20" />
            )}
          </div>
          <div className="text-sm opacity-80 break-all">{formData.pix_tipo}: {formData.pix_chave}</div>
        </div>

        <div className="bg-az4 border-2 border-az3 rounded-2xl p-6 flex items-start gap-4">
          <div className="w-10 h-10 bg-az text-white rounded-full flex items-center justify-center shrink-0">
            <Info size={20} />
          </div>
          <div>
            <h4 className="font-bold text-az">Como obter o QR Code</h4>
            <p className="text-sm text-az/80">
              Gere no app do seu banco, salve como imagem, hospede em um serviço de imagens (como Imgur) e cole a URL direta aqui.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
