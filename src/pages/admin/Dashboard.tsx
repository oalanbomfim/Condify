import React, { useEffect, useState } from 'react';
import { 
  Users, 
  Calendar, 
  Home, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  MessageSquare, 
  BarChart3, 
  PieChart as PieChartIcon,
  Plus,
  ArrowRight,
  Bell
} from 'lucide-react';
import { db } from '@/src/lib/supabase';
import { Condominio, Morador, Espaco, Reserva, Ocorrencia, Enquete, Aviso } from '@/src/types';
import { formatarData } from '@/src/lib/constants';
import { cn } from '@/src/lib/utils';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { format } from 'date-fns';

interface AdminDashboardProps {
  condominio: Condominio;
}

export function AdminDashboard({ condominio }: AdminDashboardProps) {
  const [stats, setStats] = useState({
    moradores: 0,
    moradoresAtivos: 0,
    reservas: 0,
    reservasPendentes: 0,
    espacos: 0,
    confirmadas: 0,
    ocorrenciasAbertas: 0,
    ocorrenciasTotal: 0,
    enquetesAtivas: 0,
  });
  const [recentReservas, setRecentReservas] = useState<Reserva[]>([]);
  const [pendingOcorrencias, setPendingOcorrencias] = useState<Ocorrencia[]>([]);
  const [recentAvisos, setRecentAvisos] = useState<Aviso[]>([]);
  const [chartDataReservas, setChartDataReservas] = useState<any[]>([]);
  const [chartDataOcorrencias, setChartDataOcorrencias] = useState<any[]>([]);
  const [chartDataCategorias, setChartDataCategorias] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [mors, esps, ocs, enqs, avis] = await Promise.all([
          db.get('moradores', `condominio_id=eq.${condominio.id}&select=id,ativo`),
          db.get('espacos', `condominio_id=eq.${condominio.id}&select=id,nome`),
          db.get('ocorrencias', `condominio_id=eq.${condominio.id}&select=id,status,categoria,titulo,created_at,moradores(nome,apartamento)`),
          db.get('enquetes', `condominio_id=eq.${condominio.id}&select=id,ativa`),
          db.get('avisos', `condominio_id=eq.${condominio.id}&select=id,titulo,created_at&order=created_at.desc&limit=5`),
        ]);

        const espacoIds = esps.map((e: any) => e.id);
        let res: Reserva[] = [];
        if (espacoIds.length > 0) {
          res = await db.get('reservas', `espaco_id=in.(${espacoIds.join(',')})&select=*,moradores(nome,apartamento,bloco),espacos(nome)&order=data.desc&limit=20`);
        }

        const confirmadas = res.filter(r => r.status === 'pago' || r.status === 'confirmada').length;
        const pendentes = res.filter(r => r.status === 'aguardando_pagamento' || r.status === 'aguardando_confirmacao' || r.status === 'aguardando_aprovacao').length;

        setStats({
          moradores: mors.length,
          moradoresAtivos: mors.filter((m: any) => m.ativo).length,
          reservas: res.length,
          reservasPendentes: pendentes,
          espacos: esps.length,
          confirmadas,
          ocorrenciasAbertas: ocs.filter((o: any) => o.status === 'aberta' || o.status === 'em_analise').length,
          ocorrenciasTotal: ocs.length,
          enquetesAtivas: enqs.filter((e: any) => e.ativa).length,
        });

        setRecentReservas(res.slice(0, 5));
        setPendingOcorrencias(ocs.filter((o: any) => o.status === 'aberta' || o.status === 'em_analise').slice(0, 5));
        setRecentAvisos(avis);

        // Chart Data: Reservas por Espaço
        const resByEsp = esps.map((e: any) => ({
          name: e.nome,
          total: res.filter(r => r.espaco_id === e.id).length
        })).sort((a: any, b: any) => b.total - a.total).slice(0, 5);
        setChartDataReservas(resByEsp);

        // Chart Data: Ocorrências por Status
        const ocsByStatus = [
          { name: 'Abertas', value: ocs.filter((o: any) => o.status === 'aberta').length, color: '#F97316' },
          { name: 'Em Análise', value: ocs.filter((o: any) => o.status === 'em_analise').length, color: '#3B82F6' },
          { name: 'Respondidas', value: ocs.filter((o: any) => o.status === 'respondida').length, color: '#A855F7' },
          { name: 'Resolvidas', value: ocs.filter((o: any) => o.status === 'resolvida').length, color: '#22C55E' },
        ].filter(item => item.value > 0);
        setChartDataOcorrencias(ocsByStatus);

        // Chart Data: Ocorrências por Categoria
        const categorias: Record<string, number> = {};
        ocs.forEach((o: any) => {
          categorias[o.categoria] = (categorias[o.categoria] || 0) + 1;
        });
        const catData = Object.entries(categorias).map(([name, value]) => ({
          name: name.charAt(0).toUpperCase() + name.slice(1),
          value
        })).sort((a, b) => b.value - a.value);
        setChartDataCategorias(catData);

      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [condominio.id]);

  if (loading) return <div className="text-center py-20 text-gz">Carregando dados...</div>;

  return (
    <div className="space-y-6">
      {/* Top Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          icon={<Users className="text-az" />} 
          label="Moradores" 
          value={stats.moradores} 
          subValue={`${stats.moradoresAtivos} ativos`} 
        />
        <StatCard 
          icon={<Calendar className="text-az" />} 
          label="Reservas" 
          value={stats.reservas} 
          subValue={`${stats.reservasPendentes} pendentes`} 
        />
        <StatCard 
          icon={<MessageSquare className="text-az" />} 
          label="Ocorrências" 
          value={stats.ocorrenciasTotal} 
          subValue={`${stats.ocorrenciasAbertas} abertas`} 
        />
        <StatCard 
          icon={<BarChart3 className="text-az" />} 
          label="Enquetes" 
          value={stats.enquetesAtivas} 
          subValue="ativas no momento" 
        />
      </div>

      {/* Charts & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card p-6">
            <h3 className="text-xs font-bold text-gz uppercase tracking-wider mb-6 flex items-center gap-2">
              <BarChart3 size={14} className="text-az" />
              Reservas por Espaço
            </h3>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartDataReservas}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    cursor={{ fill: '#f8fafc' }}
                  />
                  <Bar dataKey="total" fill="#3B82F6" radius={[4, 4, 0, 0]} barSize={30} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card p-6">
            <h3 className="text-xs font-bold text-gz uppercase tracking-wider mb-6 flex items-center gap-2">
              <PieChartIcon size={14} className="text-az" />
              Status das Ocorrências
            </h3>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartDataOcorrencias}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {chartDataOcorrencias.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card p-6 md:col-span-2">
            <h3 className="text-xs font-bold text-gz uppercase tracking-wider mb-6 flex items-center gap-2">
              <BarChart3 size={14} className="text-az" />
              Ocorrências por Categoria
            </h3>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartDataCategorias} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                  <XAxis type="number" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis dataKey="name" type="category" fontSize={10} tickLine={false} axisLine={false} width={80} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="value" fill="#A855F7" radius={[0, 4, 4, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-6">
            <h3 className="text-xs font-bold text-gz uppercase tracking-wider mb-4">Ações Rápidas</h3>
            <div className="grid grid-cols-1 gap-2">
              <QuickActionBtn icon={<Bell size={14} />} label="Novo Aviso" onClick={() => window.location.hash = '#avisos'} />
              <QuickActionBtn icon={<Users size={14} />} label="Novo Morador" onClick={() => window.location.hash = '#moradores'} />
              <QuickActionBtn icon={<Calendar size={14} />} label="Gerenciar Reservas" onClick={() => window.location.hash = '#reservas'} />
              <QuickActionBtn icon={<MessageSquare size={14} />} label="Ver Ocorrências" onClick={() => window.location.hash = '#ocorrencias'} />
            </div>
          </div>

          <div className="card p-6 bg-az text-white">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold uppercase tracking-wider opacity-80">Últimos Avisos</h3>
              <Bell size={16} className="opacity-50" />
            </div>
            <div className="space-y-3">
              {recentAvisos.length > 0 ? (
                recentAvisos.map(aviso => (
                  <div key={aviso.id} className="border-b border-white/10 pb-2 last:border-0 last:pb-0">
                    <div className="text-xs font-bold truncate">{aviso.titulo}</div>
                    <div className="text-[9px] opacity-60">{format(new Date(aviso.created_at), 'dd/MM/yyyy')}</div>
                  </div>
                ))
              ) : (
                <div className="text-xs opacity-60">Nenhum aviso cadastrado.</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Pending Items & Recent Reservations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-black/5 flex items-center justify-between bg-cr/50">
            <h3 className="font-bold text-xs uppercase tracking-wider text-gz flex items-center gap-2">
              <AlertCircle size={14} className="text-orange-500" />
              Ocorrências Pendentes
            </h3>
            <button onClick={() => window.location.hash = '#ocorrencias'} className="text-[10px] font-bold text-az hover:underline flex items-center gap-1">
              Ver todas <ArrowRight size={10} />
            </button>
          </div>
          <div className="divide-y divide-black/5">
            {pendingOcorrencias.length > 0 ? (
              pendingOcorrencias.map(oc => (
                <div key={oc.id} className="p-4 hover:bg-az4 transition-colors cursor-pointer" onClick={() => window.location.hash = '#ocorrencias'}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-mr truncate max-w-[70%]">{oc.titulo}</span>
                    <span className={cn(
                      "text-[8px] font-bold px-2 py-0.5 rounded-full uppercase",
                      oc.status === 'aberta' ? "bg-orange-100 text-orange-600" : "bg-blue-100 text-blue-600"
                    )}>
                      {oc.status === 'aberta' ? 'Aberta' : 'Em Análise'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-gz font-medium">
                    <span>{oc.moradores?.nome}</span>
                    <span>•</span>
                    <span>Apto {oc.moradores?.apartamento}</span>
                    <span>•</span>
                    <span>{format(new Date(oc.created_at), 'dd/MM HH:mm')}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-10 text-center text-gz text-sm italic">
                Tudo em dia! Nenhuma ocorrência pendente.
              </div>
            )}
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b border-black/5 flex items-center justify-between bg-cr/50">
            <h3 className="font-bold text-xs uppercase tracking-wider text-gz flex items-center gap-2">
              <Calendar size={14} className="text-az" />
              Últimas Reservas
            </h3>
            <button onClick={() => window.location.hash = '#reservas'} className="text-[10px] font-bold text-az hover:underline flex items-center gap-1">
              Ver todas <ArrowRight size={10} />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cr/30 border-b border-black/5">
                  <th className="px-4 py-2 text-[9px] font-bold uppercase text-gz tracking-widest">Morador</th>
                  <th className="px-4 py-2 text-[9px] font-bold uppercase text-gz tracking-widest">Espaço</th>
                  <th className="px-4 py-2 text-[9px] font-bold uppercase text-gz tracking-widest">Data</th>
                  <th className="px-4 py-2 text-[9px] font-bold uppercase text-gz tracking-widest text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentReservas.length > 0 ? (
                  recentReservas.map((r) => (
                    <tr key={r.id} className="border-b border-black/5 hover:bg-az4 transition-colors">
                      <td className="px-4 py-3">
                        <div className="text-xs font-bold text-mr">{r.moradores?.nome}</div>
                        <div className="text-[9px] text-gz">Apto {r.moradores?.apartamento}</div>
                      </td>
                      <td className="px-4 py-3 text-[11px] font-medium text-mr">{r.espacos?.nome}</td>
                      <td className="px-4 py-3 text-[10px] text-gz">{formatarData(r.data)}</td>
                      <td className="px-4 py-3 text-right">
                        <StatusBadge status={r.status} />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-6 py-10 text-center text-gz text-sm italic">
                      Nenhuma reserva encontrada.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, subValue }: { icon: React.ReactNode; label: string; value: number; subValue: string }) {
  return (
    <div className="card p-6 relative group hover:-translate-y-1 transition-all duration-300">
      <div className="absolute top-4 right-4 opacity-20 group-hover:opacity-100 transition-opacity">
        {icon}
      </div>
      <div className="text-[10px] font-bold text-gz uppercase tracking-widest mb-1">{label}</div>
      <div className="font-display text-3xl font-black mb-1">{value}</div>
      <div className="text-[11px] text-gz2">{subValue}</div>
    </div>
  );
}

function QuickActionBtn({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="flex items-center justify-between p-3 rounded-xl border border-black/5 hover:border-az/30 hover:bg-az4 transition-all group"
    >
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-az3 text-az flex items-center justify-center group-hover:bg-az group-hover:text-white transition-colors">
          {icon}
        </div>
        <span className="text-xs font-bold text-mr">{label}</span>
      </div>
      <ChevronRight size={14} className="text-gz2 group-hover:text-az transition-colors" />
    </button>
  );
}

function ChevronRight({ size, className }: { size: number; className?: string }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="m9 18 6-6-6-6"/>
    </svg>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { label: string; className: string }> = {
    pago: { label: 'Pago', className: 'bg-green-100 text-green-700' },
    confirmada: { label: 'Confirmada', className: 'bg-green-100 text-green-700' },
    pendente: { label: 'Aguard. Confirmação', className: 'bg-amber-100 text-amber-700' },
    aguardando_pagamento: { label: 'Aguard. Pagto (24h)', className: 'bg-amber-100 text-amber-700' },
    aguardando_confirmacao: { label: 'Pagto Declarado', className: 'bg-blue-100 text-blue-700' },
    aguardando_aprovacao: { label: 'Aguardando Aprovação', className: 'bg-purple-100 text-purple-700' },
    cancelada: { label: 'Cancelada', className: 'bg-red-100 text-red-700' },
  };

  const item = config[status] || { label: status, className: 'bg-gray-100 text-gray-700' };

  return (
    <span className={cn("px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider", item.className)}>
      {item.label}
    </span>
  );
}
