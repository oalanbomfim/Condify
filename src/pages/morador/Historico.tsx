import React, { useEffect, useState } from 'react';
import { db } from '@/src/lib/supabase';
import { Morador, Reserva, Condominio } from '@/src/types';
import { useToast } from '@/src/components/Toast';
import { useLoading } from '@/src/components/LoadingOverlay';
import { Modal } from '@/src/components/Modal';
import { formatarData } from '@/src/lib/constants';
import { StatusBadge } from '../admin/Dashboard';
import { AlertTriangle, Clock, QrCode, ChevronRight } from 'lucide-react';
import { cn } from '@/src/lib/utils';

interface MoradorHistoricoProps {
  morador: Morador;
  condominio: Condominio;
}

export function MoradorHistorico({ morador, condominio }: MoradorHistoricoProps) {
  const [reservas, setReservas] = useState<Reserva[]>([]);
  const [collapsedGroups, setCollapsedGroups] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDesistModalOpen, setIsDesistModalOpen] = useState(false);
  const [selectedRes, setSelectedRes] = useState<Reserva | null>(null);
  const [motivo, setMotivo] = useState('');
  
  const { showToast } = useToast();
  const { showLoad, hideLoad } = useLoading();

  const toggleGroup = (status: string) => {
    setCollapsedGroups(prev => 
      prev.includes(status) ? prev.filter(s => s !== status) : [...prev, status]
    );
  };

  const groupedReservas = {
    confirmada: reservas.filter(r => r.status === 'confirmada' || r.status === 'pago'),
    pendente: reservas.filter(r => r.status === 'pendente' || r.status === 'aguardando_confirmacao' || r.status === 'aguardando_pagamento'),
    cancelada: reservas.filter(r => r.status === 'cancelada')
  };

  const loadData = async () => {
    try {
      const rows = await db.get('reservas', `morador_id=eq.${morador.id}&select=*,espacos(nome,id,pix_chave,pix_tipo,taxa_uso)&order=data.desc`);
      setReservas(rows);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [morador.id]);

  const getPrazoRestante = (dataSolicitacao?: string) => {
    if (!dataSolicitacao) return null;
    const lim = new Date(dataSolicitacao);
    lim.setHours(lim.getHours() + 24);
    const diff = lim.getTime() - new Date().getTime();
    if (diff <= 0) return 'Prazo vencido';
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    return `${h}h ${m}min restantes`;
  };

  const handleRegPagto = async (id: string) => {
    showLoad('Registrando...');
    try {
      await db.patch('reservas', { status: 'aguardando_confirmacao' }, `id=eq.${id}`);
      showToast('Pagamento registrado! O administrador confirmará em breve.', 'success');
      loadData();
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  const handleDesistencia = async () => {
    if (!selectedRes) return;
    if (motivo.length < 20) {
      showToast('Descreva o motivo com pelo menos 20 caracteres.', 'danger');
      return;
    }

    showLoad('Processando...');
    try {
      const pagou = selectedRes.status === 'pago' || selectedRes.status === 'aguardando_confirmacao';
      if (pagou) {
        await db.post('desistencias', {
          reserva_id: selectedRes.id,
          motivo,
          status: 'pendente',
          valor: condominio.pix_valor || 150
        });
        await db.patch('reservas', { status: 'cancelada' }, `id=eq.${selectedRes.id}`);
        showToast('Desistência registrada. O síndico analisará a devolução.', 'warn');
      } else {
        await db.patch('reservas', { status: 'cancelada' }, `id=eq.${selectedRes.id}`);
        showToast('Reserva cancelada.', 'info');
      }
      setIsDesistModalOpen(false);
      loadData();
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="px-6 py-4 border-b border-black/5 flex items-center justify-between">
          <h3 className="font-bold text-sm uppercase tracking-wider text-gz">Minhas Reservas</h3>
          <span className="px-2.5 py-1 bg-cr2 text-gz rounded-full text-[10px] font-bold">
            {reservas.length}
          </span>
        </div>
        
        {reservas.length > 0 ? (
          <div className="divide-y divide-black/5">
            {Object.entries(groupedReservas).map(([status, group]) => (
              <div key={status}>
                <button
                  onClick={() => toggleGroup(status)}
                  className="w-full flex items-center justify-between p-6 text-sm font-bold uppercase tracking-wider text-gz hover:bg-black/5 transition-colors"
                >
                  {status} ({group.length})
                  <ChevronRight size={16} className={cn("transition-transform", collapsedGroups.includes(status) ? "" : "rotate-90")} />
                </button>
                {!collapsedGroups.includes(status) && (
                  <div className="divide-y divide-black/5">
                    {group.map((r) => {
                      const en = r.espacos?.nome || '?';
                      const isSalao = en.toLowerCase().includes('salão');
                      const pagou = r.status === 'pago' || r.status === 'aguardando_confirmacao';
                      const prazo = r.status === 'aguardando_pagamento' ? getPrazoRestante(r.data_solicitacao) : null;

                      const pixChave = r.espacos?.pix_chave || condominio.pix_chave;
                      const pixTipo = r.espacos?.pix_tipo || condominio.pix_tipo;
                      const valor = r.espacos?.taxa_uso || condominio.pix_valor || 150;

                      return (
                        <div key={r.id} className="p-6 space-y-4">
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                              <h4 className="font-bold text-mr text-lg">{en}</h4>
                              <div className="text-sm text-gz font-semibold">
                                {formatarData(r.data)} | {r.hora_inicio} - {r.hora_fim}
                              </div>
                              {prazo && (
                                <div className="text-[11px] font-bold text-red-600 uppercase tracking-wider mt-1 flex items-center gap-1">
                                  <Clock size={12} />
                                  {prazo}
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-3">
                              <StatusBadge status={r.status} />
                              {r.status !== 'cancelada' && (
                                <button 
                                  onClick={() => {
                                    setSelectedRes(r);
                                    setMotivo('');
                                    setIsDesistModalOpen(true);
                                  }}
                                  className={cn(
                                    "btn btn-sm text-[10px] uppercase tracking-widest px-3 py-1.5",
                                    isSalao && pagou ? "bg-amber-100 text-amber-700 hover:bg-amber-200" : "btn-danger"
                                  )}
                                >
                                  Desistir
                                </button>
                              )}
                            </div>
                          </div>

                          {r.status === 'aguardando_pagamento' && (
                            <div className="bg-gradient-to-br from-blue-900 to-az rounded-2xl p-6 text-white text-center shadow-xl animate-pop">
                              <div className="text-xs font-bold uppercase tracking-widest opacity-80 mb-4">Pagamento Pendente — PIX</div>
                              <div className="bg-white rounded-xl p-3 w-32 h-32 mx-auto mb-4 flex items-center justify-center overflow-hidden">
                                {condominio.pix_qrcode ? (
                                  <img src={condominio.pix_qrcode} className="w-full h-full object-contain" alt="QR Code" />
                                ) : (
                                  <QrCode size={40} className="text-gz2 opacity-20" />
                                )}
                              </div>
                              <div className="font-display text-3xl font-black mb-1">R$ {valor},00</div>
                              <div className="text-[11px] opacity-70 break-all mb-6">{pixTipo}: {pixChave}</div>
                              <button 
                                onClick={() => handleRegPagto(r.id)}
                                className="btn bg-white text-az hover:bg-az3 w-full py-3 font-bold"
                              >
                                Já efetuei o pagamento
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="p-20 text-center text-gz">
            <p className="font-semibold">Você ainda não fez nenhuma reserva.</p>
          </div>
        )}
      </div>

      <Modal
        isOpen={isDesistModalOpen}
        onClose={() => setIsDesistModalOpen(false)}
        title="Solicitar Desistência"
      >
        <div className="space-y-6">
          <div className="bg-cr rounded-xl p-4 text-sm font-semibold text-mr">
            {selectedRes?.espacos?.nome} — {selectedRes && formatarData(selectedRes.data)} | {selectedRes?.hora_inicio} - {selectedRes?.hora_fim}
          </div>

          {selectedRes && (selectedRes.status === 'pago' || selectedRes.status === 'aguardando_confirmacao') && (
            <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-4 flex items-start gap-3">
              <AlertTriangle className="text-red-600 shrink-0" size={20} />
              <div className="text-xs text-red-800 leading-relaxed">
                <strong>Você já realizou o pagamento:</strong> Taxa paga: R$ {selectedRes.espacos?.taxa_uso || condominio.pix_valor || 150},00. Sem justificativa relevante, os 50% poderão NÃO ser devolvidos.
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Motivo da desistência <span className="text-red-600">*</span></label>
            <textarea
              className="input min-h-[120px]"
              placeholder="Descreva detalhadamente o motivo..."
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
            />
            <p className="text-[10px] text-gz font-medium">Mínimo de 20 caracteres.</p>
          </div>

          <div className="flex gap-3">
            <button onClick={() => setIsDesistModalOpen(false)} className="btn btn-outline flex-1">Voltar</button>
            <button onClick={handleDesistencia} className="btn btn-danger flex-1">Confirmar</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
