import React, { useEffect, useState } from 'react';
import { db, uploadFile } from '@/src/lib/supabase';
import { Morador, Animal } from '@/src/types';
import { useToast } from '@/src/components/Toast';
import { useLoading } from '@/src/components/LoadingOverlay';
import { Modal } from '@/src/components/Modal';
import { 
  Plus, 
  Trash2, 
  Edit2, 
  PawPrint, 
  Camera, 
  FileText, 
  X,
  Check,
  AlertCircle
} from 'lucide-react';
import { cn } from '@/src/lib/utils';

interface MoradorAnimaisProps {
  morador: Morador;
}

const ESPECIES_PADRAO = ['Cachorro', 'Gato', 'Aves', 'Peixe', 'Roedor', 'Réptil'];

export function MoradorAnimais({ morador }: MoradorAnimaisProps) {
  const [animais, setAnimais] = useState<Animal[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAnimal, setEditingAnimal] = useState<Animal | null>(null);
  const { showToast } = useToast();
  const { showLoad, hideLoad } = useLoading();

  const [formData, setFormData] = useState({
    nome: '',
    especie: '',
    especie_outra: '',
    raca: '',
    cor: '',
    sexo: 'macho' as 'macho' | 'femea',
    porte: 'pequeno' as 'pequeno' | 'medio' | 'grande',
    vacinado: false,
    silvestre: false,
    castrado: false,
    foto: '',
    documentos: [] as string[]
  });

  const [tempFiles, setTempFiles] = useState<{
    foto?: File;
    docs: File[];
  }>({ docs: [] });

  const loadAnimais = async () => {
    try {
      const rows = await db.get('animais', `morador_id=eq.${morador.id}&order=created_at.desc`);
      setAnimais(rows);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnimais();
  }, [morador.id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const especieFinal = formData.especie === 'Outro' ? formData.especie_outra : formData.especie;
    
    if (!formData.nome || !especieFinal) {
      showToast('Nome e Espécie são obrigatórios!', 'danger');
      return;
    }

    showLoad(editingAnimal ? 'Atualizando...' : 'Cadastrando...');
    try {
      let fotoUrl = formData.foto;
      if (tempFiles.foto) {
        fotoUrl = await uploadFile(tempFiles.foto, 'animais');
      }

      const docUrls = [...formData.documentos];
      if (tempFiles.docs.length > 0) {
        for (const file of tempFiles.docs) {
          const url = await uploadFile(file, 'animais_docs');
          docUrls.push(url);
        }
      }

      const payload = {
        ...formData,
        especie: especieFinal,
        foto: fotoUrl,
        documentos: docUrls,
        morador_id: morador.id,
        condominio_id: morador.condominio_id
      };

      // Remove especie_outra from payload
      const { especie_outra, ...finalPayload } = payload as any;

      if (editingAnimal) {
        await db.patch('animais', finalPayload, `id=eq.${editingAnimal.id}`);
        showToast('Animal atualizado com sucesso!', 'success');
      } else {
        await db.post('animais', finalPayload);
        showToast('Animal cadastrado com sucesso!', 'success');
      }

      setIsModalOpen(false);
      setTempFiles({ docs: [] });
      loadAnimais();
    } catch (err: any) {
      showToast('Erro ao salvar: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Deseja realmente excluir este animal?')) return;
    
    showLoad('Excluindo...');
    try {
      await db.delete('animais', `id=eq.${id}`);
      showToast('Animal removido!', 'success');
      loadAnimais();
    } catch (err: any) {
      showToast('Erro ao excluir: ' + err.message, 'danger');
    } finally {
      hideLoad();
    }
  };

  const openModal = (animal?: Animal) => {
    if (animal) {
      setEditingAnimal(animal);
      const isOutro = !ESPECIES_PADRAO.includes(animal.especie);
      setFormData({
        nome: animal.nome,
        especie: isOutro ? 'Outro' : animal.especie,
        especie_outra: isOutro ? animal.especie : '',
        raca: animal.raca || '',
        cor: animal.cor || '',
        sexo: animal.sexo,
        porte: animal.porte,
        vacinado: animal.vacinado,
        silvestre: animal.silvestre,
        castrado: animal.castrado,
        foto: animal.foto || '',
        documentos: animal.documentos || []
      });
    } else {
      setEditingAnimal(null);
      setFormData({
        nome: '',
        especie: '',
        especie_outra: '',
        raca: '',
        cor: '',
        sexo: 'macho',
        porte: 'pequeno',
        vacinado: false,
        silvestre: false,
        castrado: false,
        foto: '',
        documentos: []
      });
    }
    setTempFiles({ docs: [] });
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-mr flex items-center gap-2">
            <PawPrint className="text-az" />
            Meus Animais
          </h2>
          <p className="text-xs text-gz font-medium">Cadastre e gerencie os animais do seu apartamento</p>
        </div>
        <button onClick={() => openModal()} className="btn btn-primary">
          <Plus size={18} />
          Novo Animal
        </button>
      </div>

      {loading ? (
        <div className="text-center py-20 text-gz">Carregando animais...</div>
      ) : animais.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {animais.map((animal) => (
            <div key={animal.id} className="card overflow-hidden group">
              <div className="h-40 bg-cr relative overflow-hidden">
                {animal.foto ? (
                  <img 
                    src={animal.foto} 
                    alt={animal.nome} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gz/20">
                    <PawPrint size={64} />
                  </div>
                )}
                <div className="absolute top-3 right-3 flex gap-2">
                  <button 
                    onClick={() => openModal(animal)}
                    className="p-2 bg-white/90 text-az rounded-lg shadow-sm hover:bg-az hover:text-white transition-all"
                  >
                    <Edit2 size={14} />
                  </button>
                  <button 
                    onClick={() => handleDelete(animal.id)}
                    className="p-2 bg-white/90 text-red-500 rounded-lg shadow-sm hover:bg-red-500 hover:text-white transition-all"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="absolute bottom-3 left-3">
                  <span className="px-2 py-1 bg-az text-white text-[10px] font-bold rounded-lg uppercase tracking-wider">
                    {animal.especie}
                  </span>
                </div>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <h3 className="font-display text-lg font-black text-mr">{animal.nome}</h3>
                  <p className="text-xs text-gz font-medium">{animal.raca ? `${animal.raca} • ` : ''}{animal.porte.charAt(0).toUpperCase() + animal.porte.slice(1)}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Badge active={animal.vacinado} label="Vacinado" />
                  <Badge active={animal.castrado} label="Castrado" />
                  {animal.silvestre && <Badge active={true} label="Silvestre" color="orange" />}
                  <Badge active={true} label={animal.sexo === 'macho' ? 'Macho' : 'Fêmea'} color="gray" />
                </div>

                {animal.documentos && animal.documentos.length > 0 && (
                  <div className="pt-2 border-t border-black/5">
                    <div className="text-[10px] font-bold text-gz uppercase tracking-widest mb-2">Documentos</div>
                    <div className="flex flex-wrap gap-2">
                      {animal.documentos.map((doc, idx) => (
                        <a 
                          key={idx} 
                          href={doc} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="p-2 bg-cr rounded-lg text-az hover:bg-az3 transition-colors"
                          title="Ver documento"
                        >
                          <FileText size={14} />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card p-20 text-center space-y-4">
          <div className="w-16 h-16 bg-az3 text-az rounded-full flex items-center justify-center mx-auto">
            <PawPrint size={32} />
          </div>
          <div className="max-w-xs mx-auto">
            <h3 className="font-bold text-mr">Nenhum animal cadastrado</h3>
            <p className="text-sm text-gz">Você ainda não cadastrou nenhum animal de estimação para o seu apartamento.</p>
          </div>
          <button onClick={() => openModal()} className="btn btn-primary mx-auto">
            <Plus size={18} />
            Cadastrar Primeiro Animal
          </button>
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingAnimal ? 'Editar Animal' : 'Novo Animal'}
        className="max-w-[800px]"
      >
        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Foto Upload */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Foto do Animal</label>
              <div className="relative aspect-video bg-cr rounded-2xl border-2 border-dashed border-black/5 flex flex-col items-center justify-center overflow-hidden group">
                {tempFiles.foto ? (
                  <img src={URL.createObjectURL(tempFiles.foto)} className="w-full h-full object-cover" />
                ) : formData.foto ? (
                  <img src={formData.foto} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <div className="text-center p-4">
                    <Camera className="mx-auto text-gz mb-2" size={32} />
                    <p className="text-[10px] text-gz font-bold uppercase">Clique para enviar foto</p>
                  </div>
                )}
                <input 
                  type="file" 
                  accept="image/*"
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setTempFiles({ ...tempFiles, foto: file });
                  }}
                />
              </div>
            </div>

            {/* Basic Info */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gz uppercase tracking-wider">Nome</label>
                <input 
                  type="text" 
                  className="input" 
                  placeholder="Ex: Totó"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gz uppercase tracking-wider">Espécie</label>
                  <select 
                    className="input"
                    value={formData.especie}
                    onChange={(e) => setFormData({ ...formData, especie: e.target.value })}
                    required
                  >
                    <option value="">Selecione...</option>
                    {ESPECIES_PADRAO.map(e => <option key={e} value={e}>{e}</option>)}
                    <option value="Outro">Outro...</option>
                  </select>
                </div>
                {formData.especie === 'Outro' && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gz uppercase tracking-wider">Qual espécie?</label>
                    <input 
                      type="text" 
                      className="input" 
                      placeholder="Ex: Furão"
                      value={formData.especie_outra}
                      onChange={(e) => setFormData({ ...formData, especie_outra: e.target.value })}
                      required
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gz uppercase tracking-wider">Raça</label>
                  <input 
                    type="text" 
                    className="input" 
                    placeholder="Ex: Poodle"
                    value={formData.raca}
                    onChange={(e) => setFormData({ ...formData, raca: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gz uppercase tracking-wider">Cor</label>
                  <input 
                    type="text" 
                    className="input" 
                    placeholder="Ex: Branco"
                    value={formData.cor}
                    onChange={(e) => setFormData({ ...formData, cor: e.target.value })}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gz uppercase tracking-wider">Sexo</label>
                  <div className="flex gap-2">
                    <button 
                      type="button"
                      onClick={() => setFormData({ ...formData, sexo: 'macho' })}
                      className={cn(
                        "flex-1 py-2 rounded-xl text-xs font-bold border transition-all",
                        formData.sexo === 'macho' ? "bg-az text-white border-az" : "bg-white text-gz border-black/5 hover:bg-az4"
                      )}
                    >
                      Macho
                    </button>
                    <button 
                      type="button"
                      onClick={() => setFormData({ ...formData, sexo: 'femea' })}
                      className={cn(
                        "flex-1 py-2 rounded-xl text-xs font-bold border transition-all",
                        formData.sexo === 'femea' ? "bg-pink-500 text-white border-pink-500" : "bg-white text-gz border-black/5 hover:bg-pink-50"
                      )}
                    >
                      Fêmea
                    </button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gz uppercase tracking-wider">Porte</label>
                  <select 
                    className="input"
                    value={formData.porte}
                    onChange={(e) => setFormData({ ...formData, porte: e.target.value as any })}
                  >
                    <option value="pequeno">Pequeno</option>
                    <option value="medio">Médio</option>
                    <option value="grande">Grande</option>
                  </select>
                </div>
              </div>

              <div className="space-y-3">
                <ToggleButton 
                  active={formData.vacinado} 
                  label="Vacinado?" 
                  onClick={() => setFormData({ ...formData, vacinado: !formData.vacinado })} 
                />
                <ToggleButton 
                  active={formData.castrado} 
                  label="Castrado?" 
                  onClick={() => setFormData({ ...formData, castrado: !formData.castrado })} 
                />
                <ToggleButton 
                  active={formData.silvestre} 
                  label="Animal Silvestre?" 
                  onClick={() => setFormData({ ...formData, silvestre: !formData.silvestre })} 
                  warning
                />
              </div>
            </div>

            <div className="space-y-4">
              <label className="text-xs font-bold text-gz uppercase tracking-wider">Documentos (Carteira de vacinação, etc.)</label>
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  {formData.documentos.map((doc, idx) => (
                    <div key={idx} className="flex items-center gap-2 p-2 bg-az3 text-az rounded-lg text-[10px] font-bold">
                      <FileText size={12} />
                      Arquivo {idx + 1}
                      <button 
                        type="button" 
                        onClick={() => setFormData({ ...formData, documentos: formData.documentos.filter((_, i) => i !== idx) })}
                        className="text-red-500 hover:scale-110 transition-transform"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                  {tempFiles.docs.map((file, idx) => (
                    <div key={idx} className="flex items-center gap-2 p-2 bg-green-100 text-green-700 rounded-lg text-[10px] font-bold">
                      <FileText size={12} />
                      {file.name.substring(0, 10)}...
                      <button 
                        type="button" 
                        onClick={() => setTempFiles({ ...tempFiles, docs: tempFiles.docs.filter((_, i) => i !== idx) })}
                        className="text-red-500 hover:scale-110 transition-transform"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="relative h-20 bg-cr rounded-2xl border-2 border-dashed border-black/5 flex flex-col items-center justify-center cursor-pointer hover:bg-az4 transition-colors">
                  <Plus size={20} className="text-gz mb-1" />
                  <span className="text-[10px] text-gz font-bold uppercase">Adicionar Documento</span>
                  <input 
                    type="file" 
                    multiple
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      setTempFiles({ ...tempFiles, docs: [...tempFiles.docs, ...files] });
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-black/5">
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-outline">Cancelar</button>
            <button type="submit" className="btn btn-primary px-8">Salvar Animal</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function Badge({ active, label, color = 'blue' }: { active: boolean; label: string; color?: 'blue' | 'orange' | 'gray' }) {
  if (!active && color !== 'gray') return null;
  
  const colors = {
    blue: active ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-400",
    orange: active ? "bg-orange-100 text-orange-700" : "bg-gray-100 text-gray-400",
    gray: "bg-gray-100 text-gz"
  };

  return (
    <span className={cn("px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider", colors[color])}>
      {label}
    </span>
  );
}

function ToggleButton({ active, label, onClick, warning }: { active: boolean; label: string; onClick: () => void; warning?: boolean }) {
  return (
    <button 
      type="button"
      onClick={onClick}
      className={cn(
        "w-full flex items-center justify-between p-3 rounded-xl border transition-all",
        active 
          ? (warning ? "bg-orange-50 border-orange-200" : "bg-green-50 border-green-200") 
          : "bg-white border-black/5 hover:bg-az4"
      )}
    >
      <div className="flex items-center gap-3">
        <div className={cn(
          "w-5 h-5 rounded-full flex items-center justify-center transition-colors",
          active 
            ? (warning ? "bg-orange-500 text-white" : "bg-green-500 text-white") 
            : "bg-cr text-gz"
        )}>
          {active ? <Check size={12} /> : warning ? <AlertCircle size={12} /> : <Plus size={12} />}
        </div>
        <span className={cn("text-xs font-bold", active ? "text-mr" : "text-gz")}>{label}</span>
      </div>
      <div className={cn(
        "w-8 h-4 rounded-full relative transition-colors",
        active ? (warning ? "bg-orange-500" : "bg-green-500") : "bg-cr"
      )}>
        <div className={cn(
          "absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all shadow-sm",
          active ? "left-4.5" : "left-0.5"
        )} />
      </div>
    </button>
  );
}
