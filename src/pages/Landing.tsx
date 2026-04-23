import React, { useState } from 'react';
import { 
  Building2, 
  Home, 
  Calendar, 
  Users, 
  ShieldCheck, 
  BarChart3, 
  CheckCircle2, 
  ArrowRight, 
  Car, 
  PawPrint, 
  MessageSquare, 
  Vote,
  Menu,
  X
} from 'lucide-react';
import { cn } from '@/src/lib/utils';

interface LandingProps {
  onGoToLogin: () => void;
}

export function Landing({ onGoToLogin }: LandingProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  const stats = [
    { num: '+1.200', label: 'Condomínios ativos' },
    { num: '98%', label: 'Satisfação dos gestores' },
    { num: '+80k', label: 'Reservas realizadas' },
    { num: '0 conf.', label: 'Conflitos de agenda' }
  ];

  const features = [
    {
      icon: <Calendar className="text-az" />,
      title: 'Reservas Inteligentes',
      desc: 'Calendário em tempo real para salão de festas, piscina, churrasqueira e mais. Sem conflitos.'
    },
    {
      icon: <Building2 className="text-az" />,
      title: 'Explorador de Unidades',
      desc: 'Visão visual completa de blocos e apartamentos para uma gestão administrativa ágil.'
    },
    {
      icon: <Users className="text-az" />,
      title: 'Gestão de Moradores',
      desc: 'Controle de quem mora ou é proprietário, com fichas completas e seguras.'
    },
    {
      icon: <Car className="text-az" />,
      title: 'Veículos e Pets',
      desc: 'Cadastro completo da frota e animais do condomínio para maior segurança e controle.'
    },
    {
      icon: <MessageSquare className="text-az" />,
      title: 'Mural e Ocorrências',
      desc: 'Comunicação direta via avisos e sistema de chamados com acompanhamento em tempo real.'
    },
    {
      icon: <Vote className="text-az" />,
      title: 'Enquetes Interativas',
      desc: 'Decisões democráticas com votações rápidas e seguras entre os moradores.'
    }
  ];

  const plans = [
    {
      name: 'Básico',
      price: billingCycle === 'monthly' ? '99' : '79',
      features: [
        'Até 50 unidades',
        '3 espaços de reserva',
        'Calendário mensal',
        'Gestão de moradores',
        'Suporte via e-mail'
      ],
      featured: false
    },
    {
      name: 'Profissional',
      price: billingCycle === 'monthly' ? '199' : '159',
      features: [
        'Até 200 unidades',
        'Espaços ilimitados',
        'Calendário + horários',
        'Relatórios completos',
        'Suporte via chat'
      ],
      featured: true
    },
    {
      name: 'Empresarial',
      price: billingCycle === 'monthly' ? '349' : '279',
      features: [
        'Até 500 unidades',
        'Espaços ilimitados',
        'Filtros por bloco/torre',
        'Relatórios avançados',
        'Suporte prioritário'
      ],
      featured: false
    }
  ];

  return (
    <div className="min-h-screen bg-cr selection:bg-az/10">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-b border-black/5 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="font-display text-2xl font-black text-az">
            Condi<span className="text-dou">fy</span>
          </div>

          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm font-semibold text-gz hover:text-az transition-colors">Funcionalidades</a>
            <a href="#como-funciona" className="text-sm font-semibold text-gz hover:text-az transition-colors">Como Funciona</a>
            <a href="#planos" className="text-sm font-semibold text-gz hover:text-az transition-colors">Planos</a>
            <button 
              onClick={onGoToLogin}
              className="btn btn-primary px-6"
            >
              Entrar no Sistema
            </button>
          </div>

          <button 
            className="md:hidden p-2 text-mr"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X /> : <Menu />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden absolute top-full left-0 right-0 bg-white border-b border-black/5 p-6 space-y-4 animate-in slide-in-from-top duration-300">
            <a href="#features" onClick={() => setIsMenuOpen(false)} className="block text-lg font-bold text-mr">Funcionalidades</a>
            <a href="#como-funciona" onClick={() => setIsMenuOpen(false)} className="block text-lg font-bold text-mr">Como Funciona</a>
            <a href="#planos" onClick={() => setIsMenuOpen(false)} className="block text-lg font-bold text-mr">Planos</a>
            <button 
              onClick={() => {
                setIsMenuOpen(false);
                onGoToLogin();
              }}
              className="btn btn-primary w-full py-4 text-base"
            >
              Entrar no Sistema
            </button>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-6 overflow-hidden">
        <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 w-[600px] h-[600px] bg-az/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/4 w-[600px] h-[600px] bg-dou/5 rounded-full blur-3xl" />

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-8 relative z-10">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-az4 text-az rounded-full text-xs font-bold uppercase tracking-widest">
              <span className="w-2 h-2 bg-az rounded-full animate-pulse" />
              Novo — Versão 2.0 disponível
            </div>
            <h1 className="font-display text-5xl md:text-7xl font-black text-mr leading-[1.1]">
              Gerencie seu <span className="text-az">condomínio</span> com elegância
            </h1>
            <p className="text-lg md:text-xl text-gz leading-relaxed max-w-xl">
              Uma plataforma completa para administradores e moradores. Reservas, avisos, enquetes e gestão de unidades em um só lugar.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <a href="#planos" className="btn btn-primary px-10 py-4 text-base">
                Começar agora <ArrowRight size={20} />
              </a>
              <a href="#como-funciona" className="btn btn-outline px-10 py-4 text-base">
                Ver como funciona
              </a>
            </div>
          </div>

          <div className="relative hidden lg:block">
            <div className="card p-8 bg-white/40 backdrop-blur-md border-white/20 shadow-2xl relative z-10">
              <div className="flex items-center justify-between mb-8">
                <h3 className="font-display text-xl font-black text-mr">Salão de Festas</h3>
                <div className="flex gap-2">
                  <div className="w-8 h-8 bg-cr rounded-lg flex items-center justify-center text-gz">‹</div>
                  <div className="w-8 h-8 bg-cr rounded-lg flex items-center justify-center text-gz">›</div>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-2 text-center mb-4">
                {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
                  <div key={`${d}-${i}`} className="text-[10px] font-bold text-gz uppercase">{d}</div>
                ))}
                {Array.from({ length: 31 }).map((_, i) => {
                  const day = i + 1;
                  const isOccupied = [8, 13, 21].includes(day);
                  const isAvailable = [5, 12, 18, 24, 30].includes(day);
                  const isSelected = day === 20;

                  return (
                    <div 
                      key={i} 
                      className={cn(
                        "aspect-square flex items-center justify-center rounded-lg text-sm font-bold transition-all",
                        isSelected ? "bg-az text-white shadow-lg shadow-az/30" :
                        isOccupied ? "bg-red-50 text-red-400" :
                        isAvailable ? "bg-az4 text-az" : "text-mr/40"
                      )}
                    >
                      {day}
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-4 pt-4 border-t border-black/5">
                <div className="flex items-center gap-2 text-[10px] font-bold text-gz uppercase">
                  <div className="w-2 h-2 bg-az rounded-full" /> Selecionado
                </div>
                <div className="flex items-center gap-2 text-[10px] font-bold text-gz uppercase">
                  <div className="w-2 h-2 bg-az4 rounded-full" /> Disponível
                </div>
                <div className="flex items-center gap-2 text-[10px] font-bold text-gz uppercase">
                  <div className="w-2 h-2 bg-red-50 rounded-full" /> Ocupado
                </div>
              </div>
            </div>

            {/* Floating Elements */}
            <div className="absolute -top-6 -right-6 card p-4 flex items-center gap-3 animate-bounce duration-[3000ms] z-20">
              <div className="w-10 h-10 bg-green-100 text-green-600 rounded-xl flex items-center justify-center">🏊</div>
              <div>
                <div className="text-[10px] font-bold text-gz uppercase">Piscina</div>
                <div className="text-xs font-black text-mr">Reservado!</div>
              </div>
            </div>
            <div className="absolute -bottom-6 -left-6 card p-4 flex items-center gap-3 animate-bounce duration-[4000ms] z-20">
              <div className="w-10 h-10 bg-dou/10 text-dou rounded-xl flex items-center justify-center">🏆</div>
              <div>
                <div className="text-[10px] font-bold text-gz uppercase">Quadra</div>
                <div className="text-xs font-black text-mr">3 vagas livres</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="bg-az py-12 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((s, i) => (
            <div key={`stat-${i}`} className="text-center space-y-1">
              <div className="font-display text-4xl font-black text-white">{s.num}</div>
              <div className="text-xs font-bold text-white/60 uppercase tracking-widest">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="text-center space-y-4">
            <div className="text-az font-bold uppercase tracking-widest text-sm">Funcionalidades</div>
            <h2 className="font-display text-4xl md:text-5xl font-black text-mr">Tudo que seu condomínio precisa</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((f, i) => (
              <div key={`feature-${i}`} className="card p-8 group hover:border-az transition-all hover:-translate-y-1">
                <div className="w-14 h-14 bg-az4 rounded-2xl flex items-center justify-center text-2xl mb-6 group-hover:scale-110 transition-transform">
                  {f.icon}
                </div>
                <h3 className="text-xl font-black text-mr mb-3">{f.title}</h3>
                <p className="text-gz leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section id="como-funciona" className="py-24 px-6 bg-mr text-white relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
          <div className="absolute top-0 left-0 w-64 h-64 bg-az rounded-full blur-[120px]" />
          <div className="absolute bottom-0 right-0 w-64 h-64 bg-az rounded-full blur-[120px]" />
        </div>

        <div className="max-w-7xl mx-auto space-y-20 relative z-10">
          <div className="text-center space-y-4 max-w-2xl mx-auto">
            <div className="text-az font-bold uppercase tracking-widest text-sm">Passo a Passo</div>
            <h2 className="font-display text-4xl md:text-5xl font-black">Sua gestão digital em minutos</h2>
            <p className="text-white/60">Implementação rápida e suporte humanizado para garantir que seu condomínio aproveite 100% da plataforma.</p>
          </div>

          <div className="relative">
            {/* Connecting Line (Desktop) */}
            <div className="hidden md:block absolute top-12 left-0 right-0 h-0.5 bg-white/10" />
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
              {[
                { 
                  num: '01', 
                  title: 'Escolha seu Plano', 
                  desc: 'Selecione a opção que melhor atende o número de unidades do seu condomínio.',
                  icon: <ShieldCheck className="text-az" size={24} />
                },
                { 
                  num: '02', 
                  title: 'Configuração Guiada', 
                  desc: 'Nossa equipe auxilia no cadastro de áreas comuns, regras e horários.',
                  icon: <Building2 className="text-az" size={24} />
                },
                { 
                  num: '03', 
                  title: 'Ativação de Moradores', 
                  desc: 'Importe os dados e envie os convites de acesso via e-mail ou WhatsApp.',
                  icon: <Users className="text-az" size={24} />
                },
                { 
                  num: '04', 
                  title: 'Gestão Inteligente', 
                  desc: 'Pronto! Agora você tem controle total sobre reservas, avisos e ocorrências.',
                  icon: <BarChart3 className="text-az" size={24} />
                }
              ].map((s, i) => (
                <div key={`step-${i}`} className="relative space-y-6 group">
                  <div className="w-24 h-24 bg-white/5 border border-white/10 rounded-3xl flex items-center justify-center relative z-10 group-hover:bg-az/20 group-hover:border-az/50 transition-all duration-500">
                    <div className="absolute -top-3 -right-3 w-8 h-8 bg-az text-white rounded-full flex items-center justify-center font-display text-sm font-black border-4 border-mr">
                      {s.num}
                    </div>
                    {s.icon}
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xl font-bold">{s.title}</h4>
                    </div>
                    <p className="text-sm text-white/50 leading-relaxed">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Plans */}
      <section id="planos" className="py-24 px-6 bg-cr/50">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="text-center space-y-6 max-w-2xl mx-auto">
            <div className="text-az font-bold uppercase tracking-widest text-sm">Preços Transparentes</div>
            <h2 className="font-display text-4xl md:text-5xl font-black text-mr">O investimento que se paga com organização</h2>
            
            {/* Pricing Toggle (Functional) */}
            <div className="flex items-center justify-center gap-4 pt-4">
              <span className={cn("text-sm font-bold transition-colors", billingCycle === 'monthly' ? "text-mr" : "text-gz")}>Mensal</span>
              <button 
                onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'yearly' : 'monthly')}
                className="w-14 h-7 bg-az/10 rounded-full p-1 relative transition-colors hover:bg-az/20"
              >
                <div className={cn(
                  "w-5 h-5 bg-az rounded-full shadow-md transition-all duration-300",
                  billingCycle === 'yearly' ? "translate-x-7" : "translate-x-0"
                )} />
              </button>
              <span className={cn("text-sm font-bold transition-colors flex items-center gap-2", billingCycle === 'yearly' ? "text-mr" : "text-gz")}>
                Anual 
                <span className="px-2 py-0.5 bg-green-100 text-green-600 text-[10px] font-black rounded-full uppercase">Economize 20%</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
            {plans.map((p, i) => (
              <div 
                key={`plan-${i}`} 
                className={cn(
                  "card p-10 flex flex-col space-y-8 relative transition-all duration-500 hover:-translate-y-2 group",
                  p.featured ? "border-az border-2 shadow-2xl shadow-az/20 scale-105 z-10 bg-white" : "bg-white/50 border-black/5 hover:bg-white hover:shadow-xl"
                )}
              >
                {p.featured && (
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-az text-white px-6 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-lg shadow-az/30">
                    Recomendado para você
                  </div>
                )}
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-black text-az uppercase tracking-widest">{p.name}</div>
                    {p.featured && <div className="w-2 h-2 bg-az rounded-full animate-ping" />}
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-bold text-mr">R$</span>
                    <span className="font-display text-6xl font-black text-mr tracking-tight">{p.price}</span>
                    <span className="text-gz font-bold">/mês</span>
                  </div>
                  <p className="text-sm text-gz font-medium">
                    {i === 0 ? 'Ideal para condomínios pequenos e vilas.' : 
                     i === 1 ? 'A solução completa para prédios de médio porte.' : 
                     'Escalabilidade total para grandes complexos.'}
                  </p>
                </div>

                <div className="h-px bg-black/5" />

                <ul className="space-y-4 flex-1">
                  {p.features.map((f, j) => (
                    <li key={`plan-feat-${i}-${j}`} className="flex items-start gap-3 text-sm text-mr font-medium">
                      <div className="mt-1 w-5 h-5 bg-az/10 rounded-full flex items-center justify-center flex-shrink-0">
                        <CheckCircle2 size={12} className="text-az" />
                      </div>
                      {f}
                    </li>
                  ))}
                </ul>

                <button 
                  onClick={onGoToLogin}
                  className={cn(
                    "btn w-full py-5 text-base font-black uppercase tracking-widest transition-all",
                    p.featured ? "btn-primary" : "btn-outline border-cr2 text-mr hover:border-az hover:text-az"
                  )}
                >
                  Começar agora
                </button>
                
                <div className="text-center">
                  <span className="text-[10px] font-bold text-gz uppercase tracking-widest">Suporte especializado incluso</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-24 px-6 bg-white">
        <div className="max-w-4xl mx-auto space-y-16">
          <div className="text-center space-y-4">
            <div className="text-az font-bold uppercase tracking-widest text-sm">FAQ</div>
            <h2 className="font-display text-4xl font-black text-mr">Dúvidas Frequentes</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[
              { q: 'Como posso conhecer o sistema?', a: 'Você pode agendar uma demonstração gratuita com um de nossos consultores para ver todas as funcionalidades em detalhes.' },
              { q: 'Posso mudar de plano depois?', a: 'Sim! Você pode fazer o upgrade ou downgrade do seu plano a qualquer momento diretamente pelo painel administrativo.' },
              { q: 'O suporte está incluso?', a: 'Com certeza. Todos os planos contam com suporte técnico, variando apenas o canal (e-mail, chat ou prioritário).' },
              { q: 'Meus dados estão seguros?', a: 'Utilizamos criptografia de ponta a ponta e servidores seguros (Supabase/Google Cloud) para garantir a total privacidade do condomínio.' }
            ].map((item, i) => (
              <div key={`faq-${i}`} className="space-y-3 p-6 rounded-2xl bg-cr border border-black/5">
                <h4 className="font-black text-mr flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-az rounded-full" />
                  {item.q}
                </h4>
                <p className="text-sm text-gz leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="py-24 px-6 bg-az text-white text-center">
        <div className="max-w-3xl mx-auto space-y-8">
          <h2 className="font-display text-4xl md:text-5xl font-black">Pronto para modernizar seu condomínio?</h2>
          <p className="text-lg opacity-80">Entre em contato para ver como o sistema funciona por dentro e agendar uma demonstração personalizada.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a 
              href="mailto:contato@condify.com.br"
              className="btn bg-white text-az hover:bg-cr px-12 py-5 text-lg shadow-2xl"
            >
              Falar com um Consultor
            </a>
            <button 
              onClick={onGoToLogin}
              className="btn bg-transparent border-white/20 text-white hover:bg-white/10 px-12 py-5 text-lg"
            >
              Ver Demonstração
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-mr text-white py-20 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="space-y-6">
            <div className="font-display text-3xl font-black text-white">
              Condi<span className="text-dou">fy</span>
            </div>
            <p className="text-sm text-white/60 leading-relaxed">
              A plataforma definitiva para gestão de reservas e comunicação em condomínios modernos.
            </p>
          </div>

          <div className="space-y-6">
            <h4 className="text-xs font-bold uppercase tracking-widest text-white/40">Produto</h4>
            <ul className="space-y-3 text-sm font-medium">
              <li><a href="#features" className="hover:text-az transition-colors">Funcionalidades</a></li>
              <li><a href="#planos" className="hover:text-az transition-colors">Planos</a></li>
              <li><a href="#" className="hover:text-az transition-colors">Novidades</a></li>
            </ul>
          </div>

          <div className="space-y-6">
            <h4 className="text-xs font-bold uppercase tracking-widest text-white/40">Empresa</h4>
            <ul className="space-y-3 text-sm font-medium">
              <li><a href="#" className="hover:text-az transition-colors">Sobre nós</a></li>
              <li><a href="#" className="hover:text-az transition-colors">Contato</a></li>
              <li><a href="#" className="hover:text-az transition-colors">Blog</a></li>
            </ul>
          </div>

          <div className="space-y-6">
            <h4 className="text-xs font-bold uppercase tracking-widest text-white/40">Legal</h4>
            <ul className="space-y-3 text-sm font-medium">
              <li><a href="#" className="hover:text-az transition-colors">Termos de Uso</a></li>
              <li><a href="#" className="hover:text-az transition-colors">Privacidade</a></li>
              <li><a href="#" className="hover:text-az transition-colors">LGPD</a></li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto mt-20 pt-8 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-white/40 font-bold uppercase tracking-widest">
          <div>© 2026 Condify. Todos os direitos reservados.</div>
          <div>Feito com ❤️ no Brasil</div>
        </div>
      </footer>
    </div>
  );
}
