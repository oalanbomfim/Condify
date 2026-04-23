import React, { useEffect, useState } from 'react';
import { db } from '@/src/lib/supabase';
import { Condominio, Morador, Espaco, Reserva } from '@/src/types';
import { useToast } from '@/src/components/Toast';
import { useLoading } from '@/src/components/LoadingOverlay';
import { Modal } from '@/src/components/Modal';
import { 
  formatarData, 
  HORAS, 
  MESES, 
  getJanela, 
  isDataTradicional, 
  getLabelTradicional,
  EICO 
} from '@/src/lib/constants';
import { cn } from '@/src/lib/utils';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  addMonths, 
  subMonths,
  isBefore,
  isAfter,
  startOfDay
} from 'date-fns';
import { ChevronLeft, ChevronRight, Info, AlertTriangle, Clock, CheckCircle2, ArrowLeft } from 'lucide-react';

interface MoradorReservaProps {
  morador: Morador;
  condominio: Condominio;
}

export function MoradorReserva({ morador, condominio }: MoradorReservaProps) {
  const [espacos, setEspacos] = useState<Espaco[]>([]);
  const [view, setView] = useState<'spaces' | 'calendar'>('spaces');
  const [selectedEspaco, setSelectedEspaco] = useState<Espaco | null>(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [horaInicio, setHoraInicio] = useState<string | null>(null);
  const [horaFim, setHoraFim] = useState<string | null>(null);
  const [ocupados, setOcupados] = useState<Reserva[]>([]);
  const [myResCount, setMyResCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isOccupiedModalOpen, setIsOccupiedModalOpen] = useState(false);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [termosAceitos, setTermosAceitos] = useState(false);
  
  const { showToast } = useToast();
  const { showLoad, hideLoad } = useLoading();

  const openImageModal = (url: string) => {
    setSelectedImage(url);
    setIsImageModalOpen(true);
  };

  const LIMITE = 4;

  const loadData = async () => {
    try {
      const esps = await db.get('espacos', `condominio_id=eq.${condominio.id}&ativo=eq.true&order=nome.asc&select=*`);
      setEspacos(esps);

      const anoAtual = new Date().getFullYear();
      const myRes = await db.get('reservas', `morador_id=eq.${morador.id}&data=gte.${anoAtual}-01-01&status=neq.cancelada&select=id`);
      setMyResCount(myRes.length);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadOcupados = async () => {
    if (!selectedEspaco) return;
    try {
      const resOcup = await db.get('reservas', `espaco_id=eq.${selectedEspaco.id}&status=in.(confirmada,pago,aguardando_pagamento,aguardando_confirmacao,pendente,aguardando_aprovacao)&select=data,status,morador_id`);
      setOcupados(resOcup);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, [condominio.id]);

  useEffect(() => {
    loadOcupados();
  }, [selectedEspaco]);

  const isSalao = selectedEspaco?.nome.toLowerCase().includes('salão');
  const cotaCheia = myResCount >= LIMITE;

  const handleSpaceClick = (espaco: Espaco) => {
    setSelectedEspaco(espaco);
    setView('calendar');
    setCurrentMonth(new Date());
  };

  const handleDateClick = (day: Date) => {
    if (!selectedEspaco) return;
    const ds = format(day, 'yyyy-MM-dd');
    const today = startOfDay(new Date());

    // Rule: permits scheduling
    if (selectedEspaco.permite_agendamento === false) {
      showToast('Este espaço não permite agendamento.', 'danger');
      return;
    }

    // Rule: functioning days
    if (selectedEspaco.funcionamento && selectedEspaco.funcionamento.length > 0) {
      const dayNames = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
      const currentDayName = dayNames[day.getDay()];
      if (!selectedEspaco.funcionamento.includes(currentDayName)) {
        showToast('Espaço não funciona neste dia.', 'danger');
        return;
      }
    }

    // Rule: lead time (min/max)
    const diffDays = Math.ceil((day.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    const minLead = selectedEspaco.antecedencia_minima !== undefined && selectedEspaco.antecedencia_minima !== null 
      ? selectedEspaco.antecedencia_minima 
      : (isSalao ? 5 : 0);
    const maxLead = selectedEspaco.antecedencia_maxima || 60;

    if (diffDays < minLead) {
      showToast(`Antecedência mínima de ${minLead} dias.`, 'danger');
      return;
    }
    if (diffDays > maxLead) {
      showToast(`Antecedência máxima de ${maxLead} dias.`, 'danger');
      return;
    }

    if (isSalao && isDataTradicional(ds)) {
      showToast(`${getLabelTradicional(ds)} — Uso coletivo.`, 'warn');
      return;
    }
    
    const ocup = ocupados.find(o => o.data === ds);
    if (ocup && ocup.morador_id !== morador.id) {
      setSelectedDate(day);
      setIsOccupiedModalOpen(true);
      return;
    }

    setSelectedDate(day);
    setHoraInicio(null);
    setHoraFim(null);
    setTermosAceitos(false);
    setIsConfirmModalOpen(true);
  };

  const handleHoraClick = (h: string) => {
    if (!horaInicio || (horaInicio && horaFim)) {
      setHoraInicio(h);
      setHoraFim(null);
    } else {
      const idxI = HORAS.indexOf(horaInicio);
      const idxF = HORAS.indexOf(h);
      if (idxF <= idxI) {
        setHoraInicio(h);
        setHoraFim(null);
      } else {
        setHoraFim(h);
      }
    }
  };

  const confirmReserva = async () => {
    if (!selectedEspaco || !selectedDate || !horaInicio || !horaFim) return;

    const activeResCount = ocupados.filter(o => o.morador_id === morador.id && o.status !== 'cancelada').length;
    const maxActive = selectedEspaco.max_agendamentos_ativos || 1;
    if (activeResCount >= maxActive) {
      showToast(`Você já atingiu o limite de ${maxActive} agendamento(s) ativo(s) para este espaço.`, 'danger');
      return;
    }

    // Limite mensal por morador
    if (selectedEspaco.limite_mensal_morador && selectedEspaco.limite_mensal_morador > 0) {
      const mesSelecionado = format(selectedDate, 'yyyy-MM');
      const reservasNoMes = ocupados.filter(o => 
        o.morador_id === morador.id && 
        o.data.startsWith(mesSelecionado) &&
        o.status !== 'cancelada'
      ).length;

      if (reservasNoMes >= selectedEspaco.limite_mensal_morador) {
        showToast(`Você atingiu o limite mensal de ${selectedEspaco.limite_mensal_morador} agendamento(s) para este espaço.`, 'danger');
        return;
      }
    }

    const valor = selectedEspaco.taxa_uso || (isSalao ? (condominio.pix_valor || 150) : 0);
    const status = valor > 0 ? 'aguardando_pagamento' : 'aguardando_aprovacao';

    showLoad('Registrando...');
    try {
      await db.post('reservas', {
        morador_id: morador.id,
        espaco_id: selectedEspaco.id,
        data: format(selectedDate, 'yyyy-MM-dd'),
        hora_inicio: horaInicio,
        hora_fim: horaFim,
        status: status
      });
      
      if (status === 'aguardando_pagamento') {
        showToast('Reserva criada! Você tem 24h para pagar.', 'success');
      } else {
        showToast('Reserva solicitada! Aguarde a aprovação.', 'success');
      }
      
      setIsConfirmModalOpen(false);
      loadData();
      setSelectedDate(null);
      setHoraInicio(null);
      setHoraFim(null);
      setView('spaces');
    } catch (err: any) {
      showToast('Erro: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  const renderCalendar = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);
    const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });

    return (
      <div className="cw bg-white rounded-2xl border border-black/5 p-4 sm:p-6 max-w-md mx-auto shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-display text-lg font-black capitalize">{MESES[currentMonth.getMonth()]} {currentMonth.getFullYear()}</h3>
          <div className="flex gap-2">
            <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="p-2 bg-cr border border-cr2 rounded-lg hover:bg-az3 transition-colors">
              <ChevronLeft size={18} />
            </button>
            <button onClick={() => setCurrentMonth(new Date())} className="px-3 py-1 bg-cr border border-cr2 rounded-lg hover:bg-az3 transition-colors text-xs font-bold text-mr">
              Hoje
            </button>
            <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-2 bg-cr border border-cr2 rounded-lg hover:bg-az3 transition-colors">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1">
          {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => (
            <div key={d} className="text-center text-[10px] font-bold text-gz uppercase py-2">{d}</div>
          ))}
          {calendarDays.map((day, i) => {
            const ds = format(day, 'yyyy-MM-dd');
            const isSelected = selectedDate && isSameDay(day, selectedDate);
            const isCurrentMonth = isSameMonth(day, monthStart);
            const isTrad = isSalao && isDataTradicional(ds);
            
            // Rule: lead time
            const today = startOfDay(new Date());
            const diffDays = Math.ceil((day.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
            const minLead = selectedEspaco?.antecedencia_minima || (isSalao ? 5 : 0);
            const maxLead = selectedEspaco?.antecedencia_maxima || 60;
            const isFora = diffDays < minLead || diffDays > maxLead;

            // Rule: functioning
            const dayNames = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
            const currentDayName = dayNames[day.getDay()];
            const isFechado = selectedEspaco?.funcionamento && selectedEspaco.funcionamento.length > 0 && !selectedEspaco.funcionamento.includes(currentDayName);
            
            // Rule: blocked dates
            const isBloqueado = selectedEspaco?.datas_bloqueadas?.includes(ds);

            const isDisabled = isFora || isFechado || isBloqueado || (selectedEspaco?.permite_agendamento === false);

            const ocup = ocupados.find(o => o.data === ds);
            const isOcup = ocup && ocup.morador_id !== morador.id;

            return (
              <div
                key={i}
                onClick={() => isCurrentMonth && !isDisabled && handleDateClick(day)}
                className={cn(
                  "aspect-square rounded-xl flex items-center justify-center text-sm font-medium transition-all cursor-pointer relative",
                  !isCurrentMonth && "opacity-0 pointer-events-none",
                  isSelected && !isOcup && "bg-az text-white font-black shadow-lg shadow-az/30 z-10",
                  !isSelected && isDisabled && "bg-cr2 text-gz2 cursor-not-allowed opacity-50",
                  !isSelected && !isDisabled && isTrad && "bg-amber-100 text-amber-700 cursor-not-allowed",
                  !isSelected && !isDisabled && !isTrad && isOcup && "bg-red-100 text-red-700 cursor-not-allowed",
                  !isSelected && !isDisabled && !isTrad && !isOcup && "bg-az3 text-az hover:bg-blue-200"
                )}
                title={isTrad ? getLabelTradicional(ds) : isOcup ? 'Reservado' : isFechado ? 'Fechado' : isFora ? 'Fora do prazo' : ''}
              >
                {day.getDate()}
              </div>
            );
          })}
        </div>
        
        <div className="flex flex-wrap gap-3 mt-6 justify-center">
          <LegendItem color="bg-az3" label="Disponível" />
          <LegendItem color="bg-red-100" label="Reservado" />
          <LegendItem color="bg-cr2" label="Indisponível" />
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-az"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {cotaCheia && (
        <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-6 flex items-start gap-4">
          <AlertTriangle className="text-red-600 shrink-0" size={24} />
          <div>
            <h4 className="font-bold text-red-600">Cota anual esgotada</h4>
            <p className="text-sm text-red-800/80">Limite de {LIMITE} reservas atingido. Disponível novamente no próximo ano.</p>
          </div>
        </div>
      )}

      {view === 'spaces' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-black text-mr">Espaços Disponíveis</h2>
              <p className="text-xs text-gz font-medium">Selecione um espaço para realizar sua reserva</p>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold text-gz uppercase">Sua Cota</div>
              <div className="text-sm font-black text-mr">{myResCount}/{LIMITE} reservas</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {espacos.map(e => (
              <button
                key={e.id}
                onClick={() => handleSpaceClick(e)}
                className="card group hover:-translate-y-1 transition-all duration-300 text-left overflow-hidden flex flex-col"
              >
                {e.fotos && e.fotos.length > 0 ? (
                  <div className="h-32 w-full relative overflow-hidden">
                    <img src={e.fotos[0]} alt={e.nome} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" referrerPolicy="no-referrer" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <div className="absolute bottom-3 left-3 text-white">
                      <div className="text-lg font-black">{e.nome}</div>
                      <div className="text-xs opacity-90">{e.capacidade || 'Capacidade não informada'}</div>
                    </div>
                  </div>
                ) : (
                  <div className="h-32 bg-az4 flex flex-col items-center justify-center text-az gap-2">
                    <div className="text-4xl">{EICO[e.ico || 'outros'] || '🏠'}</div>
                    <div className="text-lg font-black">{e.nome}</div>
                  </div>
                )}
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <p className="text-xs text-gz line-clamp-2 mb-4">{e.regra || 'Sem regras específicas cadastradas.'}</p>
                  <div className="flex items-center justify-between mt-auto">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-az bg-az3 px-2 py-1 rounded-md">
                      {e.taxa_uso ? `Taxa: R$ ${e.taxa_uso}` : 'Sem taxa'}
                    </span>
                    <span className="text-xs font-bold text-mr flex items-center gap-1 group-hover:text-az transition-colors">
                      Reservar <ChevronRight size={14} />
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {view === 'calendar' && selectedEspaco && (
        <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
          <button 
            onClick={() => setView('spaces')}
            className="flex items-center gap-2 text-sm font-bold text-gz hover:text-az transition-colors"
          >
            <ArrowLeft size={16} /> Voltar para espaços
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Column: Info & Rules */}
            <div className="space-y-6">
              <div className="card overflow-hidden">
                {selectedEspaco.fotos && selectedEspaco.fotos.length > 0 ? (
                  <div className="h-64 w-full relative cursor-pointer group" onClick={() => openImageModal(selectedEspaco.fotos![0])}>
                    <img src={selectedEspaco.fotos[0]} alt={selectedEspaco.nome} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-6">
                      <div className="text-white">
                        <h2 className="text-3xl font-black">{selectedEspaco.nome}</h2>
                        <p className="text-sm opacity-90">{selectedEspaco.capacidade}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="h-32 bg-az4 flex items-center justify-center text-az">
                    <h2 className="text-2xl font-black flex items-center gap-3">
                      <span className="text-4xl">{EICO[selectedEspaco.ico || 'outros'] || '🏠'}</span>
                      {selectedEspaco.nome}
                    </h2>
                  </div>
                )}
                
                <div className="p-6 space-y-4">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-widest text-gz mb-2">Regras Principais</h4>
                    <p className="text-sm text-mr leading-relaxed">{selectedEspaco.regra || 'Nenhuma regra específica cadastrada.'}</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-black/5">
                    <div>
                      <div className="text-[10px] font-bold uppercase text-gz mb-1">Dias de Funcionamento</div>
                      <div className="text-sm font-black text-mr uppercase">{selectedEspaco.funcionamento?.join(', ') || 'Todos'}</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-gz mb-1">Inadimplente pode agendar?</div>
                      <div className="text-sm font-black text-mr">{selectedEspaco.permite_inadimplente ? 'Sim' : 'Não'}</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-gz mb-1">Taxa de uso</div>
                      <div className="text-sm font-black text-mr">{selectedEspaco.taxa_uso ? `R$ ${selectedEspaco.taxa_uso},00` : 'Isento'}</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-gz mb-1">Antecedência Mín.</div>
                      <div className="text-sm font-black text-mr">{selectedEspaco.antecedencia_minima || 3} dias</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-gz mb-1">Cancelamento</div>
                      <div className="text-sm font-black text-mr">Até {selectedEspaco.dias_cancelamento || 7} dias antes</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-gz mb-1">Máx. Ativos</div>
                      <div className="text-sm font-black text-mr">{selectedEspaco.max_agendamentos_ativos || 1} reserva(s)</div>
                    </div>
                    {selectedEspaco.limite_mensal_morador && selectedEspaco.limite_mensal_morador > 0 && (
                      <div>
                        <div className="text-[10px] font-bold uppercase text-gz mb-1">Limite Mensal</div>
                        <div className="text-sm font-black text-mr">{selectedEspaco.limite_mensal_morador} reserva(s)</div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Calendar */}
            <div className="space-y-4">
              <h3 className="text-lg font-black text-mr">Selecione uma Data</h3>
              {renderCalendar()}
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={isImageModalOpen}
        onClose={() => setIsImageModalOpen(false)}
        title="Visualizar Imagem"
        className="max-w-4xl"
      >
        {selectedImage && (
          <img src={selectedImage} alt="Espaço" className="w-full h-auto rounded-2xl" referrerPolicy="no-referrer" />
        )}
      </Modal>
      <Modal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        title="Confirmar Reserva"
        className="max-w-2xl"
      >
        <div className="space-y-6">
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-xl flex items-start gap-3">
            <AlertTriangle className="text-red-600 shrink-0 mt-0.5" size={20} />
            <div className="text-sm text-red-800 leading-relaxed font-medium">
              <strong>Atenção:</strong> Reservar e não utilizar ou cancelar fora do prazo pode gerar punição conforme o regimento interno do condomínio.
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Left: Time Selection & Details */}
            <div className="space-y-6">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-widest text-gz mb-3">Selecione o Horário</h4>
                <div className="grid grid-cols-4 gap-1.5">
                  {HORAS.map((h, i) => {
                    const idxI = horaInicio ? HORAS.indexOf(horaInicio) : -1;
                    const idxF = horaFim ? HORAS.indexOf(horaFim) : -1;
                    const isSelected = h === horaInicio || h === horaFim;
                    const isBetween = idxI !== -1 && idxF !== -1 && i > idxI && i < idxF;
                    const isDisabled = horaInicio && !horaFim && i <= idxI;

                    return (
                      <button
                        key={h}
                        disabled={isDisabled ? true : false}
                        onClick={() => handleHoraClick(h)}
                        className={cn(
                          "py-2 rounded-lg text-xs font-bold transition-all border-2",
                          isSelected && h === horaInicio && "bg-az border-az text-white",
                          isSelected && h === horaFim && "bg-mr border-mr text-white",
                          isBetween && "bg-az3 border-az3 text-az",
                          !isSelected && !isBetween && isDisabled && "bg-cr2 border-cr2 text-gz2 opacity-40 cursor-not-allowed",
                          !isSelected && !isBetween && !isDisabled && "bg-cr border-cr2 text-mr hover:border-az hover:text-az"
                        )}
                      >
                        {h}
                      </button>
                    );
                  })}
                </div>
                {horaInicio && horaFim && (
                  <button onClick={() => { setHoraInicio(null); setHoraFim(null); }} className="mt-2 text-[10px] font-bold text-gz uppercase hover:text-az transition-colors">
                    Limpar seleção de horário
                  </button>
                )}
              </div>

              <div className="bg-cr rounded-xl p-4 space-y-3 border border-black/5">
                <h4 className="text-xs font-bold uppercase tracking-widest text-gz">Resumo da Solicitação</h4>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-mr font-medium">Espaço</span>
                  <span className="text-sm font-black text-mr">{selectedEspaco?.nome}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-mr font-medium">Data</span>
                  <span className="text-sm font-black text-mr">{selectedDate && formatarData(format(selectedDate, 'yyyy-MM-dd'))}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-mr font-medium">Horário</span>
                  <span className="text-sm font-black text-mr">{horaInicio || '--:--'} às {horaFim || '--:--'}</span>
                </div>
                {selectedEspaco && (selectedEspaco.taxa_uso > 0 || isSalao) && (
                  <div className="flex justify-between items-center pt-3 border-t border-black/5">
                    <span className="text-sm text-mr font-bold">Taxa de Uso</span>
                    <span className="text-sm font-black text-az">R$ {selectedEspaco.taxa_uso || condominio.pix_valor || 150},00</span>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Terms of Use */}
            <div className="space-y-4 flex flex-col h-full">
              <h4 className="text-xs font-bold uppercase tracking-widest text-gz">Termos de Uso do Espaço</h4>
              <div className="bg-cr border border-black/5 rounded-xl p-4 flex-1 overflow-y-auto max-h-[250px] text-sm text-mr leading-relaxed whitespace-pre-wrap">
                {selectedEspaco?.termos_uso || 'Nenhum termo de uso específico cadastrado para este espaço. Consulte a administração para mais detalhes.'}
              </div>
              
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                <p className="text-xs text-amber-800 font-medium text-center">
                  Todas as regras devem ser respeitadas. Em caso de dúvida, releia antes de confirmar a reserva.
                </p>
              </div>

              <label className="flex items-start gap-3 cursor-pointer p-3 bg-white border-2 border-cr2 rounded-xl hover:border-az/50 transition-colors">
                <input 
                  type="checkbox" 
                  className="mt-0.5 w-4 h-4 text-az rounded border-cr2 focus:ring-az"
                  checked={termosAceitos}
                  onChange={(e) => setTermosAceitos(e.target.checked)}
                />
                <span className="text-sm font-bold text-mr select-none">
                  Li e aceito os termos e condições de uso do espaço
                </span>
              </label>
            </div>
          </div>

          <div className="flex gap-3 pt-4 border-t border-black/5">
            <button onClick={() => setIsConfirmModalOpen(false)} className="btn btn-outline flex-1">Cancelar</button>
            <button 
              onClick={confirmReserva} 
              disabled={!horaInicio || !horaFim || !termosAceitos}
              className="btn btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Confirmar Reserva
            </button>
          </div>
        </div>
      </Modal>
      <Modal
        isOpen={isOccupiedModalOpen}
        onClose={() => setIsOccupiedModalOpen(false)}
        title="Espaço Indisponível"
      >
        <div className="space-y-6">
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-xl flex items-start gap-3">
            <AlertTriangle className="text-red-600 shrink-0 mt-0.5" size={20} />
            <div className="text-sm text-red-800 leading-relaxed font-medium">
              <strong>Data já reservada:</strong> Este espaço já possui uma reserva confirmada ou pendente para a data selecionada ({selectedDate && formatarData(format(selectedDate, 'yyyy-MM-dd'))}).
            </div>
          </div>

          {selectedEspaco?.mensagem_indisponivel && (
            <div className="bg-cr rounded-xl p-4 border border-black/5">
              <h4 className="text-xs font-bold uppercase tracking-widest text-gz mb-2">Mensagem da Administração</h4>
              <p className="text-sm text-mr leading-relaxed whitespace-pre-wrap">
                {selectedEspaco.mensagem_indisponivel}
              </p>
            </div>
          )}

          <div className="flex justify-end pt-4 border-t border-black/5">
            <button onClick={() => setIsOccupiedModalOpen(false)} className="btn btn-primary">
              Entendi
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2 text-[10px] font-bold text-gz uppercase tracking-wider">
      <div className={cn("w-2.5 h-2.5 rounded-full", color)} />
      {label}
    </div>
  );
}
