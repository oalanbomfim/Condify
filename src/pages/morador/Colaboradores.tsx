import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Search, 
  Briefcase,
  Phone,
  Mail,
  Clock
} from 'lucide-react';
import { db } from '../../lib/supabase';
import { Condominio, Colaborador } from '../../types';
import { useToast } from '../../components/Toast';
import { cn } from '../../lib/utils';

interface MoradorColaboradoresProps {
  condominio: Condominio;
}

export function MoradorColaboradores({ condominio }: MoradorColaboradoresProps) {
  const [colaboradores, setColaboradores] = useState<Colaborador[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const { showToast } = useToast();

  useEffect(() => {
    fetchColaboradores();
  }, [condominio.id]);

  const fetchColaboradores = async () => {
    try {
      setLoading(true);
      const data = await db.get('colaboradores', `condominio_id=eq.${condominio.id}`);
      setColaboradores(data || []);
    } catch (err) {
      console.error('Error fetching colaboradores:', err);
      showToast('Erro ao carregar colaboradores', 'danger');
    } finally {
      setLoading(false);
    }
  };

  const filteredColaboradores = colaboradores.filter(c => 
    c.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.cargo.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const gestao = filteredColaboradores.filter(c => c.categoria === 'gestao');
  const outros = filteredColaboradores.filter(c => c.categoria === 'outros');

  return (
    <div className="space-y-8">
      <div className="relative max-w-md mx-auto">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gz" size={18} />
        <input
          type="text"
          placeholder="Buscar por nome ou cargo..."
          className="input pl-10 w-full"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="text-center py-20">
          <div className="animate-spin w-8 h-8 border-4 border-az border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-gz">Carregando colaboradores...</p>
        </div>
      ) : (
        <div className="space-y-16">
          {/* Gestão Section */}
          <section className="space-y-8">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-az/10 text-az rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Briefcase size={24} />
              </div>
              <h2 className="text-2xl font-black text-mr">Administração / Gestão</h2>
              <p className="text-sm text-gz font-medium">Equipe responsável pela gestão e administração do condomínio</p>
            </div>

            {gestao.length === 0 ? (
              <div className="card p-12 text-center text-gz bg-white/50 border-dashed">
                Nenhum colaborador cadastrado nesta categoria.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                {gestao.map((c, index) => (
                  <ColaboradorCard key={`${c.id}-${index}`} colaborador={c} />
                ))}
              </div>
            )}
          </section>

          {/* Outros Section */}
          <section className="space-y-8">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-dou/10 text-dou rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Users size={24} />
              </div>
              <h2 className="text-2xl font-black text-mr">Demais Colaboradores</h2>
              <p className="text-sm text-gz font-medium">Funcionários e prestadores de serviço que atuam no condomínio</p>
            </div>

            {outros.length === 0 ? (
              <div className="card p-12 text-center text-gz bg-white/50 border-dashed">
                Nenhum colaborador cadastrado nesta categoria.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                {outros.map((c, index) => (
                  <ColaboradorCard key={`${c.id}-${index}`} colaborador={c} />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function ColaboradorCard({ colaborador }: { colaborador: Colaborador }) {
  return (
    <div className="card p-4 flex items-center gap-4 hover:border-az transition-all group bg-white relative">
      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-cr overflow-hidden flex-shrink-0 border border-black/5">
        {colaborador.foto_url ? (
          <img src={colaborador.foto_url} alt={colaborador.nome} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          <Users className="text-gz/30" size={32} />
        )}
      </div>
      
      <div className="flex-1 min-w-0">
        <h3 className="text-base sm:text-lg font-black text-mr leading-tight truncate">{colaborador.nome}</h3>
        <p className="text-xs sm:text-sm font-bold text-az uppercase tracking-widest mt-0.5 truncate">{colaborador.cargo}</p>

        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 pt-2 border-t border-black/5">
          {colaborador.horario && (
            <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-gz">
              <Clock size={12} className="text-az" />
              <span className="font-medium truncate max-w-[150px]">{colaborador.horario}</span>
            </div>
          )}
          {colaborador.telefone && (
            <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-gz">
              <Phone size={12} className="text-az" />
              <span className="font-medium">{colaborador.telefone}</span>
            </div>
          )}
          {colaborador.email && (
            <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-gz">
              <Mail size={12} className="text-az" />
              <span className="font-medium truncate max-w-[120px] sm:max-w-none">{colaborador.email}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
