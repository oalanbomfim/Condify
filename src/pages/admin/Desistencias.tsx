import React, { useEffect, useState } from 'react';
import { db } from '@/src/lib/supabase';
import { Condominio, Desistencia } from '@/src/types';
import { useToast } from '@/src/components/Toast';
import { useLoading } from '@/src/components/LoadingOverlay';
import { formatarData } from '@/src/lib/constants';
import { ClipboardList, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { cn } from '@/src/lib/utils';

interface AdminDesistenciasProps {
  condominio: Condominio;
}

export function AdminDesistencias({ condominio }: AdminDesistenciasProps) {
  const [desistencias, setDesistencias] = useState<Desistencia[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const { showLoad, hideLoad } = useLoading();

  const loadData = async () => {
    try {
      const esps = await db.get('espacos', `condominio_id=eq.${condominio.id}&select=id`);
      const espacoIds = esps.map((e: any) => e.id);
      
      if (espacoIds.length > 0) {
        const res = await db.get('reservas', `espaco_id=in.(${espacoIds.join(',')})&select=id`);
        const resIds = res.map((r: any) => r.id);
        
        if (resIds.length > 0) {
          const rows = await db.get('desistencias', `reserva_id=in.(${resIds.join(',')})&select=*,reservas(data,hora_inicio,hora_fim,moradores(nome,apartamento),espacos(nome))&order=created_at.desc`);
          setDesistencias(rows);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [condominio.id]);

  const handleDecision = async (id: string, status: 'aprovada' | 'negada') => {
    showLoad('Processando...');
    try {
      await db.patch('desistencias', { status }, `id=eq.${id}`);
      showToast(status === 'aprovada' ? 'Devolução aprovada! Faça o PIX manualmente.' : 'Devolução negada.', status === 'aprovada' ? 'success' : 'danger');
      loadData();
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  const pendentes = desistencias.filter(d => d.status === 'pendente');
  const historico = desistencias.filter(d => d.status !== 'pendente');

  return (
    <div className="space-y-6">
      {pendentes.length > 0 ? (
        <div className="card">
          <div className="px-6 py-4 border-b border-black/5 flex items-center justify-between">
            <h3 className="font-bold text-sm uppercase tracking-wider text-gz">Aguardando Análise</h3>
            <span className="px-2.5 py-1 bg-red-100 text-red-700 rounded-full text-[10px] font-bold">
              {pendentes.length} pendente(s)
            </span>
          </div>
          <div className="p-6 space-y-4">
            {pendentes.map((d) => {
              const r = d.reservas as any;
              return (
                <div key={d.id} className="bg-orange-50 border-2 border-orange-200 rounded-2xl p-6">
                  <div className="flex flex-wrap justify-between items-start gap-4 mb-4">
                    <div>
                      <div className="font-black text-mr">{r.moradores?.nome} — Apto {r.moradores?.apartamento}</div>
                      <div className="text-xs text-gz font-semibold mt-1">
                        {r.espacos?.nome} | {formatarData(r.data)} | {r.hora_inicio} - {r.hora_fim}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 bg-amber-100 text-amber-700 rounded-full text-[10px] font-bold uppercase tracking-wider">
                      Aguardando
                    </span>
                  </div>

                  <div className="bg-white border-2 border-orange-200 rounded-xl p-4 mb-4">
                    <div className="text-[10px] font-bold text-orange-800 uppercase tracking-widest mb-2">Motivo declarado pelo morador</div>
                    <p className="text-sm text-mr leading-relaxed whitespace-pre-wrap">{d.motivo}</p>
                  </div>

                  <div className="bg-cr rounded-xl p-4 mb-6 text-sm">
                    <strong>Taxa paga:</strong> R$ {d.valor || 0},00 | <strong>Devolução 50%:</strong> R$ {Math.round((d.valor || 0) / 2)},00
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button 
                      onClick={() => handleDecision(d.id, 'aprovada')}
                      className="btn btn-primary flex-1"
                    >
                      <CheckCircle2 size={18} />
                      Aprovar - Devolver 50%
                    </button>
                    <button 
                      onClick={() => handleDecision(d.id, 'negada')}
                      className="btn btn-danger flex-1"
                    >
                      <XCircle size={18} />
                      Negar devolução
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-az4 border-2 border-az3 rounded-2xl p-6 flex items-center gap-4">
          <div className="w-10 h-10 bg-az text-white rounded-full flex items-center justify-center shrink-0">
            <CheckCircle2 size={20} />
          </div>
          <h4 className="font-bold text-az">Nenhuma desistência pendente</h4>
        </div>
      )}

      {historico.length > 0 && (
        <div className="card">
          <div className="px-6 py-4 border-b border-black/5 flex items-center justify-between">
            <h3 className="font-bold text-sm uppercase tracking-wider text-gz">Histórico</h3>
            <span className="px-2.5 py-1 bg-cr2 text-gz rounded-full text-[10px] font-bold">
              {historico.length}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cr border-b border-black/5">
                  <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Morador</th>
                  <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Espaço</th>
                  <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Data</th>
                  <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Motivo</th>
                  <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Decisão</th>
                </tr>
              </thead>
              <tbody>
                {historico.map((d) => {
                  const r = d.reservas as any;
                  return (
                    <tr key={d.id} className="border-b border-black/5 hover:bg-az4 transition-colors">
                      <td className="px-6 py-4 text-sm font-semibold">{r.moradores?.nome}</td>
                      <td className="px-6 py-4 text-sm">{r.espacos?.nome}</td>
                      <td className="px-6 py-4 text-sm">{formatarData(r.data)}</td>
                      <td className="px-6 py-4 text-xs text-gz max-w-[200px] truncate" title={d.motivo}>{d.motivo}</td>
                      <td className="px-6 py-4">
                        {d.status === 'aprovada' ? (
                          <span className="px-2.5 py-1 bg-green-100 text-green-700 rounded-full text-[10px] font-bold uppercase tracking-wider">50% Devolvido</span>
                        ) : (
                          <span className="px-2.5 py-1 bg-red-100 text-red-700 rounded-full text-[10px] font-bold uppercase tracking-wider">Sem devolução</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
