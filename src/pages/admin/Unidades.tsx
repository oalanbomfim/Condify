import React, { useEffect, useState } from 'react';
import { db } from '@/src/lib/supabase';
import { Condominio, Morador, Veiculo, Animal } from '@/src/types';
import { 
  Building2, 
  Home, 
  Users, 
  Car, 
  PawPrint, 
  ChevronRight, 
  Search,
  ArrowLeft,
  UserCheck,
  ShieldCheck,
  Info,
  Calendar,
  User,
  Fingerprint,
  Phone,
  Mail,
  Lock,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { cn, maskCPF, maskPhone } from '@/src/lib/utils';
import { Modal } from '@/src/components/Modal';

interface AdminUnidadesProps {
  condominio: Condominio;
}

type ViewState = 'blocks' | 'apartments' | 'details';

export function AdminUnidades({ condominio }: AdminUnidadesProps) {
  const [loading, setLoading] = useState(true);
  const [moradores, setMoradores] = useState<Morador[]>([]);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [animais, setAnimais] = useState<Animal[]>([]);
  
  const [view, setView] = useState<ViewState>('blocks');
  const [selectedBlock, setSelectedBlock] = useState<string | null>(null);
  const [selectedApto, setSelectedApto] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [moradorDetalhes, setMoradorDetalhes] = useState<Morador | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [mors, veics, anims] = await Promise.all([
        db.get('moradores', `condominio_id=eq.${condominio.id}&order=nome.asc&select=*`),
        db.get('veiculos', `condominio_id=eq.${condominio.id}&select=*`),
        db.get('animais', `condominio_id=eq.${condominio.id}&select=*`)
      ]);
      setMoradores(mors);
      setVeiculos(veics);
      setAnimais(anims);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [condominio.id]);

  // Grouping logic
  const blocks: string[] = Array.from<string>(new Set(moradores.map(m => (m.bloco || 'Sem Bloco') as string))).sort();
  
  const getApartmentsInBlock = (block: string) => {
    const blockMors = moradores.filter(m => (m.bloco || 'Sem Bloco') === block);
    const aptos: string[] = Array.from<string>(new Set(blockMors.map(m => m.apartamento as string))).sort((a, b) => a.localeCompare(b, undefined, {numeric: true}));
    return aptos;
  };

  const getUnitDetails = (block: string, apto: string) => {
    const unitMors = moradores.filter(m => (m.bloco || 'Sem Bloco') === block && m.apartamento === apto);
    const unitVeics = veiculos.filter(v => unitMors.some(m => m.id === v.morador_id));
    const unitAnims = animais.filter(a => unitMors.some(m => m.id === a.morador_id));
    
    return {
      moradores: unitMors,
      veiculos: unitVeics,
      animais: unitAnims
    };
  };

  const handleBack = () => {
    if (view === 'details') {
      setView('apartments');
      setSelectedApto(null);
    } else if (view === 'apartments') {
      setView('blocks');
      setSelectedBlock(null);
    }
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
      {/* Header with Navigation */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {view !== 'blocks' && (
            <button 
              onClick={handleBack}
              className="p-2 bg-white border border-black/5 rounded-xl hover:bg-cr transition-colors shadow-sm"
            >
              <ArrowLeft size={20} className="text-mr" />
            </button>
          )}
          <div>
            <h2 className="text-xl font-black text-mr flex items-center gap-2">
              <Building2 className="text-az" />
              Explorador de Unidades
            </h2>
            <p className="text-xs text-gz font-medium">
              {view === 'blocks' && 'Selecione um bloco para ver os apartamentos'}
              {view === 'apartments' && `Bloco ${selectedBlock} — Selecione um apartamento`}
              {view === 'details' && `Unidade ${selectedBlock ? `${selectedBlock} - ` : ''}${selectedApto}`}
            </p>
          </div>
        </div>
        
        {view === 'blocks' && (
          <div className="relative max-w-xs w-full hidden sm:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gz" size={16} />
            <input
              type="text"
              placeholder="Buscar unidade..."
              className="input pl-10 h-10 text-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}
      </div>

      {/* View: Blocks */}
      {view === 'blocks' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {blocks.map((block, index) => {
            const aptosCount = getApartmentsInBlock(block).length;
            return (
               <button
                key={`${block}-${index}`}
                onClick={() => {
                  setSelectedBlock(block);
                  setView('apartments');
                }}
                className="card p-4 sm:p-6 flex items-center sm:flex-col sm:justify-center text-left sm:text-center gap-4 hover:shadow-xl hover:shadow-az/10 hover:-translate-y-1 transition-all group"
              >
                <div className="w-12 h-12 sm:w-14 sm:h-14 bg-az3 text-az rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform flex-shrink-0">
                  <Building2 size={24} />
                </div>
                <div>
                  <div className="text-lg font-black text-mr">{block}</div>
                  <div className="text-[10px] font-bold text-gz uppercase tracking-wider">{aptosCount} Unidades</div>
                </div>
                <ChevronRight className="ml-auto sm:hidden text-gz/30" size={18} />
              </button>
            );
          })}
        </div>
      )}

      {/* View: Apartments */}
      {view === 'apartments' && selectedBlock && (
        <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3">
          {getApartmentsInBlock(selectedBlock).map((apto, index) => {
            const details = getUnitDetails(selectedBlock, apto);
            const hasProp = details.moradores.some(m => m.eh_proprietario);
            const hasInq = details.moradores.some(m => m.inquilino);

            return (
              <button
                key={`${apto}-${index}`}
                onClick={() => {
                  setSelectedApto(apto);
                  setView('details');
                }}
                className={cn(
                  "card p-3 flex items-center sm:flex-col sm:justify-center text-left sm:text-center gap-3 hover:border-az transition-all group relative",
                  hasInq ? "bg-az4 border-az/20" : "bg-white"
                )}
              >
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0",
                  hasInq ? "bg-az/10 text-az" : "bg-cr text-gz"
                )}>
                  <Home size={20} />
                </div>
                <div className="flex-1 sm:flex-none">
                  <div className="text-sm font-black text-mr">Apto {apto}</div>
                  <div className="flex gap-1 mt-1 sm:justify-center">
                    <div className={cn("w-2 h-2 rounded-full", details.moradores.length > 0 ? "bg-green-500" : "bg-cr2")} title="Moradores" />
                    <div className={cn("w-2 h-2 rounded-full", details.veiculos.length > 0 ? "bg-orange-500" : "bg-cr2")} title="Veículos" />
                    <div className={cn("w-2 h-2 rounded-full", details.animais.length > 0 ? "bg-purple-500" : "bg-cr2")} title="Animais" />
                  </div>
                </div>
                {hasProp && (
                  <div className="absolute top-2 right-2">
                    <ShieldCheck size={12} className="text-mr" />
                  </div>
                )}
                <ChevronRight className="sm:hidden text-gz/30" size={16} />
              </button>
            );
          })}
        </div>
      )}

      {/* View: Details */}
      {view === 'details' && selectedBlock && selectedApto && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Residents & Owners */}
          <div className="lg:col-span-2 space-y-6">
            <div className="card overflow-hidden">
              <div className="px-6 py-4 bg-cr border-b border-black/5 flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-widest text-mr flex items-center gap-2">
                  <Users size={18} className="text-az" />
                  Moradores e Proprietários
                </h3>
                <span className="px-2 py-0.5 bg-az3 text-az rounded-full text-[10px] font-bold">
                  {getUnitDetails(selectedBlock, selectedApto).moradores.length} Pessoas
                </span>
              </div>
              <div className="divide-y divide-black/5">
                {/* Proprietários */}
                <div className="bg-mr/5 px-6 py-2 text-[10px] font-black uppercase tracking-widest text-mr/40">Proprietários</div>
                {getUnitDetails(selectedBlock, selectedApto).moradores.filter(m => m.eh_proprietario).map((m, index) => (
                  <div key={`${m.id}-${index}`} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-cr/30 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-mr/10 flex items-center justify-center text-mr font-black text-lg uppercase">
                        {m.nome[0]}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-mr">{m.nome}</span>
                          {m.inquilino && (
                            <span className="px-2 py-0.5 bg-az text-white rounded text-[8px] font-bold uppercase flex items-center gap-1">
                              <UserCheck size={8} /> Inquilino
                            </span>
                          )}
                          <span className="px-2 py-0.5 bg-mr text-white rounded text-[8px] font-bold uppercase flex items-center gap-1">
                            <ShieldCheck size={8} /> Proprietário
                          </span>
                        </div>
                        <div className="text-xs text-gz font-medium">{m.email} • {m.parentesco || 'Proprietário'}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="grid grid-cols-2 sm:flex gap-4 sm:gap-8">
                        <div>
                          <div className="text-[9px] font-bold uppercase text-gz mb-0.5 tracking-wider">CPF</div>
                          <div className="text-xs font-bold text-mr">{m.cpf || '-'}</div>
                        </div>
                        <div>
                          <div className="text-[9px] font-bold uppercase text-gz mb-0.5 tracking-wider">Celular</div>
                          <div className="text-xs font-bold text-mr">{m.celular || '-'}</div>
                        </div>
                      </div>
                      <button 
                        onClick={() => setMoradorDetalhes(m)}
                        className="p-2 bg-cr border border-black/5 rounded-lg hover:bg-az3 hover:text-az transition-colors"
                        title="Ver Detalhes Completos"
                      >
                        <Info size={16} />
                      </button>
                    </div>
                  </div>
                ))}
                {getUnitDetails(selectedBlock, selectedApto).moradores.filter(m => m.eh_proprietario).length === 0 && (
                  <div className="p-4 text-center text-gz italic text-[10px]">Nenhum proprietário cadastrado.</div>
                )}

                {/* Moradores */}
                <div className="bg-az/5 px-6 py-2 text-[10px] font-black uppercase tracking-widest text-az/40">Moradores</div>
                {getUnitDetails(selectedBlock, selectedApto).moradores.filter(m => !m.eh_proprietario).map((m, index) => (
                  <div key={`${m.id}-${index}`} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-cr/30 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-az3 flex items-center justify-center text-az font-black text-lg uppercase">
                        {m.nome[0]}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-mr">{m.nome}</span>
                          {m.inquilino && (
                            <span className="px-2 py-0.5 bg-az text-white rounded text-[8px] font-bold uppercase flex items-center gap-1">
                              <UserCheck size={8} /> Inquilino
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-gz font-medium">{m.email} • {m.parentesco || 'Morador'}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="grid grid-cols-2 sm:flex gap-4 sm:gap-8">
                        <div>
                          <div className="text-[9px] font-bold uppercase text-gz mb-0.5 tracking-wider">CPF</div>
                          <div className="text-xs font-bold text-mr">{m.cpf || '-'}</div>
                        </div>
                        <div>
                          <div className="text-[9px] font-bold uppercase text-gz mb-0.5 tracking-wider">Celular</div>
                          <div className="text-xs font-bold text-mr">{m.celular || '-'}</div>
                        </div>
                      </div>
                      <button 
                        onClick={() => setMoradorDetalhes(m)}
                        className="p-2 bg-cr border border-black/5 rounded-lg hover:bg-az3 hover:text-az transition-colors"
                        title="Ver Detalhes Completos"
                      >
                        <Info size={16} />
                      </button>
                    </div>
                  </div>
                ))}
                {getUnitDetails(selectedBlock, selectedApto).moradores.filter(m => !m.eh_proprietario).length === 0 && (
                  <div className="p-4 text-center text-gz italic text-[10px]">Nenhum morador cadastrado.</div>
                )}
              </div>
            </div>

            {/* Vehicles */}
            <div className="card overflow-hidden">
              <div className="px-6 py-4 bg-cr border-b border-black/5 flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-widest text-mr flex items-center gap-2">
                  <Car size={18} className="text-orange-500" />
                  Veículos da Unidade
                </h3>
                <span className="px-2 py-0.5 bg-orange-50 text-orange-600 rounded-full text-[10px] font-bold">
                  {getUnitDetails(selectedBlock, selectedApto).veiculos.length} Veículos
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-6">
                {getUnitDetails(selectedBlock, selectedApto).veiculos.map((v, index) => (
                  <div key={`${v.id}-${index}`} className="p-4 bg-cr rounded-2xl border border-black/5 flex items-center gap-4">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-orange-500 shadow-sm">
                      <Car size={20} />
                    </div>
                    <div>
                      <div className="text-xs font-black text-mr uppercase">{v.marca} {v.modelo}</div>
                      <div className="text-[10px] font-bold text-gz uppercase tracking-wider">
                        Placa: <span className="text-az">{v.placa || 'N/A'}</span> • Cor: {v.cor}
                      </div>
                    </div>
                  </div>
                ))}
                {getUnitDetails(selectedBlock, selectedApto).veiculos.length === 0 && (
                  <div className="col-span-full text-center py-4 text-gz italic text-sm">Nenhum veículo cadastrado.</div>
                )}
              </div>
            </div>
          </div>

          {/* Animals & Unit Summary */}
          <div className="space-y-6">
            <div className="card p-6 bg-az text-white">
              <h4 className="text-[10px] font-bold uppercase tracking-widest opacity-60 mb-4">Resumo da Unidade</h4>
              <div className="space-y-4">
                <div className="flex justify-between items-end">
                  <div>
                    <div className="text-2xl font-black">{selectedApto}</div>
                    <div className="text-[10px] font-bold uppercase opacity-60">Apartamento</div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-black">{selectedBlock}</div>
                    <div className="text-[10px] font-bold uppercase opacity-60">Bloco</div>
                  </div>
                </div>
                <div className="h-px bg-white/10" />
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-lg font-black">{getUnitDetails(selectedBlock, selectedApto).moradores.length}</div>
                    <div className="text-[9px] font-bold uppercase opacity-60">Moradores</div>
                  </div>
                  <div>
                    <div className="text-lg font-black">{getUnitDetails(selectedBlock, selectedApto).veiculos.length}</div>
                    <div className="text-[9px] font-bold uppercase opacity-60">Veículos</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="card overflow-hidden">
              <div className="px-6 py-4 bg-cr border-b border-black/5 flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-widest text-mr flex items-center gap-2">
                  <PawPrint size={18} className="text-green-600" />
                  Animais
                </h3>
              </div>
              <div className="p-6 space-y-3">
                {getUnitDetails(selectedBlock, selectedApto).animais.map((a, index) => (
                  <div key={`${a.id}-${index}`} className="flex items-center gap-3 p-3 bg-cr rounded-xl border border-black/5">
                    <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-green-600 shadow-sm">
                      <PawPrint size={16} />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-mr">{a.nome}</div>
                      <div className="text-[9px] text-gz uppercase font-bold">{a.especie} • {a.raca || 'S/R'}</div>
                    </div>
                  </div>
                ))}
                {getUnitDetails(selectedBlock, selectedApto).animais.length === 0 && (
                  <div className="text-center py-4 text-gz italic text-sm">Nenhum animal cadastrado.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Full Details */}
      <Modal
        isOpen={!!moradorDetalhes}
        onClose={() => setMoradorDetalhes(null)}
        title="Ficha Completa do Morador"
        className="max-w-2xl"
      >
        {moradorDetalhes && (
          <div className="space-y-6">
            <div className="flex items-center gap-4 p-4 bg-cr rounded-2xl border border-black/5">
              <div className={cn(
                "w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black uppercase",
                moradorDetalhes.eh_proprietario ? "bg-mr/10 text-mr" : "bg-az3 text-az"
              )}>
                {moradorDetalhes.nome[0]}
              </div>
              <div>
                <h3 className="text-xl font-black text-mr">{moradorDetalhes.nome}</h3>
                <div className="flex flex-wrap gap-2 mt-1">
                  {moradorDetalhes.eh_proprietario && (
                    <span className="px-2 py-0.5 bg-mr text-white rounded text-[9px] font-bold uppercase flex items-center gap-1">
                      <ShieldCheck size={10} /> Proprietário
                    </span>
                  )}
                  {moradorDetalhes.inquilino && (
                    <span className="px-2 py-0.5 bg-az text-white rounded text-[9px] font-bold uppercase flex items-center gap-1">
                      <UserCheck size={10} /> Inquilino
                    </span>
                  )}
                  <span className="px-2 py-0.5 bg-cr2 text-gz rounded text-[9px] font-bold uppercase">
                    {moradorDetalhes.parentesco || (moradorDetalhes.eh_proprietario ? 'Proprietário' : 'Morador')}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="card p-4 space-y-4">
                <h4 className="text-[10px] font-bold uppercase tracking-widest text-gz border-b border-black/5 pb-2">Dados Pessoais</h4>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-cr rounded-lg flex items-center justify-center text-gz">
                      <User size={16} />
                    </div>
                    <div>
                      <div className="text-[9px] font-bold uppercase text-gz">Sexo</div>
                      <div className="text-sm font-bold text-mr capitalize">{moradorDetalhes.sexo || '-'}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-cr rounded-lg flex items-center justify-center text-gz">
                      <Calendar size={16} />
                    </div>
                    <div>
                      <div className="text-[9px] font-bold uppercase text-gz">Data de Nascimento</div>
                      <div className="text-sm font-bold text-mr">{moradorDetalhes.data_nascimento ? new Date(moradorDetalhes.data_nascimento).toLocaleDateString('pt-BR') : '-'}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-cr rounded-lg flex items-center justify-center text-gz">
                      <Fingerprint size={16} />
                    </div>
                    <div>
                      <div className="text-[9px] font-bold uppercase text-gz">CPF</div>
                      <div className="text-sm font-bold text-mr">{moradorDetalhes.cpf ? maskCPF(moradorDetalhes.cpf) : '-'}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-cr rounded-lg flex items-center justify-center text-gz">
                      <ShieldCheck size={16} />
                    </div>
                    <div>
                      <div className="text-[9px] font-bold uppercase text-gz">Identidade (RG)</div>
                      <div className="text-sm font-bold text-mr">{moradorDetalhes.identidade || '-'}</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="card p-4 space-y-4">
                <h4 className="text-[10px] font-bold uppercase tracking-widest text-gz border-b border-black/5 pb-2">Contato e Acesso</h4>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-cr rounded-lg flex items-center justify-center text-gz">
                      <Mail size={16} />
                    </div>
                    <div>
                      <div className="text-[9px] font-bold uppercase text-gz">E-mail</div>
                      <div className="text-sm font-bold text-mr">{moradorDetalhes.email}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-cr rounded-lg flex items-center justify-center text-gz">
                      <Phone size={16} />
                    </div>
                    <div>
                      <div className="text-[9px] font-bold uppercase text-gz">Celular</div>
                      <div className="text-sm font-bold text-mr">{moradorDetalhes.celular ? maskPhone(moradorDetalhes.celular) : '-'}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-cr rounded-lg flex items-center justify-center text-gz">
                      <Lock size={16} />
                    </div>
                    <div>
                      <div className="text-[9px] font-bold uppercase text-gz">Senha</div>
                      <div className="text-sm font-bold text-mr">{moradorDetalhes.senha || 'Não definida'}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-cr rounded-lg flex items-center justify-center text-gz">
                      {moradorDetalhes.ativo ? <CheckCircle2 size={16} className="text-green-500" /> : <XCircle size={16} className="text-red-500" />}
                    </div>
                    <div>
                      <div className="text-[9px] font-bold uppercase text-gz">Status da Conta</div>
                      <div className={cn(
                        "text-sm font-bold",
                        moradorDetalhes.ativo ? "text-green-600" : "text-red-600"
                      )}>
                        {moradorDetalhes.ativo ? 'Ativa' : 'Inativa'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button 
                onClick={() => setMoradorDetalhes(null)}
                className="btn btn-primary px-8"
              >
                Fechar
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
