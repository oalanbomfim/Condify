import React, { useEffect, useState } from 'react';
import { db } from '@/src/lib/supabase';
import { Condominio, Reserva, Morador, Espaco } from '@/src/types';
import { useToast } from '@/src/components/Toast';
import { useLoading } from '@/src/components/LoadingOverlay';
import { Modal } from '@/src/components/Modal';
import { formatarData, HORAS } from '@/src/lib/constants';
import { StatusBadge } from './Dashboard';
import { Plus, Trash2, CheckCircle2, XCircle, Filter, Calendar as CalendarIcon } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { 
  startOfDay, 
  endOfDay, 
  startOfWeek, 
  endOfWeek, 
  startOfMonth, 
  endOfMonth, 
  format 
} from 'date-fns';

interface AdminReservasProps {
  condominio: Condominio;
}

export function AdminReservas({ condominio }: AdminReservasProps) {
  const [reservas, setReservas] = useState<Reserva[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [moradores, setMoradores] = useState<Morador[]>([]);
  const [espacos, setEspacos] = useState<Espaco[]>([]);
  const { showToast } = useToast();
  const { showLoad, hideLoad } = useLoading();

  const [filterDate, setFilterDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [filterType, setFilterType] = useState<'day' | 'week' | 'month' | 'all'>('all');

  const [formData, setFormData] = useState({
    morador_id: '',
    espaco_id: '',
    data: '',
    hora_inicio: '08:00',
    hora_fim: '22:00',
  });

  const loadData = async () => {
    try {
      const esps = await db.get('espacos', `condominio_id=eq.${condominio.id}&select=id,nome`);
      setEspacos(esps);
      
      const espacoIds = esps.map((e: any) => e.id);
      if (espacoIds.length > 0) {
        let params = `espaco_id=in.(${espacoIds.join(',')})&select=*,moradores(nome,apartamento,bloco),espacos(nome)&order=data.desc`;
        
        if (filterType !== 'all') {
          const date = new Date(filterDate + 'T12:00:00');
          let start, end;
          if (filterType === 'day') {
            start = startOfDay(date);
            end = endOfDay(date);
          } else if (filterType === 'week') {
            start = startOfWeek(date, { weekStartsOn: 0 });
            end = endOfWeek(date, { weekStartsOn: 0 });
          } else {
            start = startOfMonth(date);
            end = endOfMonth(date);
          }
          params += `&data=gte.${format(start, 'yyyy-MM-dd')}&data=lte.${format(end, 'yyyy-MM-dd')}`;
        }
        
        const res = await db.get('reservas', params);
        setReservas(res);
      }

      const mors = await db.get('moradores', `condominio_id=eq.${condominio.id}&ativo=eq.true&select=id,nome,apartamento,bloco`);
      setMoradores(mors);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [condominio.id, filterDate, filterType]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.data || !formData.morador_id || !formData.espaco_id) {
      showToast('Preencha todos os campos!', 'danger');
      return;
    }

    showLoad('Criando reserva...');
    try {
      await db.post('reservas', {
        ...formData,
        status: 'confirmada'
      });
      showToast('Reserva criada!', 'success');
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  const updateStatus = async (id: string, status: Reserva['status']) => {
    try {
      await db.patch('reservas', { status }, `id=eq.${id}`);
      showToast('Status atualizado!', 'success');
      loadData();
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex bg-cr2 p-1 rounded-xl">
            {(['all', 'day', 'week', 'month'] as const).map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={cn(
                  "px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all",
                  filterType === type 
                    ? "bg-az text-white shadow-sm" 
                    : "text-gz hover:bg-black/5"
                )}
              >
                {type === 'all' ? 'Tudo' : type === 'day' ? 'Dia' : type === 'week' ? 'Semana' : 'Mês'}
              </button>
            ))}
          </div>
          
          {filterType !== 'all' && (
            <div className="relative">
              <CalendarIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gz2" />
              <input 
                type="date"
                className="input py-1.5 pl-9 text-xs w-40"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
              />
            </div>
          )}
        </div>

        <button 
          onClick={() => {
            setFormData({ morador_id: '', espaco_id: '', data: '', hora_inicio: '08:00', hora_fim: '22:00' });
            setIsModalOpen(true);
          }}
          className="btn btn-primary"
        >
          <Plus size={18} />
          Nova Reserva
        </button>
      </div>

      <div className="card">
        <div className="px-6 py-4 border-b border-black/5 flex items-center justify-between">
          <h3 className="font-bold text-sm uppercase tracking-wider text-gz">Todas as Reservas</h3>
          <span className="px-2.5 py-1 bg-cr2 text-gz rounded-full text-[10px] font-bold">
            {reservas.length} registros
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cr border-b border-black/5">
                <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Morador</th>
                <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Apto</th>
                <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Espaço</th>
                <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Data</th>
                <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Horário</th>
                <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Status</th>
                <th className="px-6 py-3 text-[10px] font-bold uppercase text-gz tracking-widest">Ações</th>
              </tr>
            </thead>
            <tbody>
              {reservas.length > 0 ? (
                reservas.map((r) => (
                  <tr key={r.id} className="border-b border-black/5 hover:bg-az4 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-az3 flex items-center justify-center text-az font-bold text-xs uppercase">
                          {r.moradores?.nome[0]}
                        </div>
                        <span className="font-semibold text-sm">{r.moradores?.nome}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 bg-az3 text-az rounded-lg text-[10px] font-bold">
                        {r.moradores?.bloco ? `${r.moradores.bloco} - ` : ''}{r.moradores?.apartamento}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">{r.espacos?.nome}</td>
                    <td className="px-6 py-4 text-sm">{formatarData(r.data)}</td>
                    <td className="px-6 py-4 text-xs font-bold">{r.hora_inicio} - {r.hora_fim}</td>
                    <td className="px-6 py-4">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        {(r.status === 'aguardando_confirmacao' || r.status === 'aguardando_pagamento' || r.status === 'aguardando_aprovacao') && (
                          <button 
                            onClick={() => updateStatus(r.id, 'confirmada')}
                            className="p-2 bg-green-50 border border-green-200 text-green-600 rounded-lg hover:bg-green-100 transition-colors"
                            title={r.status === 'aguardando_aprovacao' ? "Aprovar Reserva" : "Validar Pagamento"}
                          >
                            <CheckCircle2 size={14} />
                          </button>
                        )}
                        {r.status !== 'cancelada' && (
                          <button 
                            onClick={() => updateStatus(r.id, 'cancelada')}
                            className="p-2 bg-red-50 border border-red-200 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                            title="Cancelar"
                          >
                            <XCircle size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-gz text-sm">
                    Nenhuma reserva encontrada.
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
        title="Nova Reserva"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Morador</label>
              <select 
                className="input"
                value={formData.morador_id}
                onChange={(e) => setFormData({ ...formData, morador_id: e.target.value })}
              >
                <option value="">Selecione...</option>
                {moradores.map(m => (
                  <option key={m.id} value={m.id}>{m.nome} ({m.bloco ? `${m.bloco} - ` : ''}{m.apartamento})</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Espaço</label>
              <select 
                className="input"
                value={formData.espaco_id}
                onChange={(e) => setFormData({ ...formData, espaco_id: e.target.value })}
              >
                <option value="">Selecione...</option>
                {espacos.map(e => (
                  <option key={e.id} value={e.id}>{e.nome}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Data</label>
              <input
                type="date"
                className="input"
                value={formData.data}
                onChange={(e) => setFormData({ ...formData, data: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Início</label>
              <select 
                className="input"
                value={formData.hora_inicio}
                onChange={(e) => setFormData({ ...formData, hora_inicio: e.target.value })}
              >
                {HORAS.map(h => <option key={h}>{h}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gz uppercase tracking-wider">Fim</label>
            <select 
              className="input"
              value={formData.hora_fim}
              onChange={(e) => setFormData({ ...formData, hora_fim: e.target.value })}
            >
              {HORAS.map(h => <option key={h}>{h}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-outline">Cancelar</button>
            <button type="submit" className="btn btn-primary">Criar Reserva</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
