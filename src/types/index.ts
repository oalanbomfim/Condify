export interface Condominio {
  id: string;
  nome: string;
  email: string;
  cnpj?: string;
  endereco?: string;
  pix_chave?: string;
  pix_tipo?: string;
  pix_valor?: number;
  pix_qrcode?: string;
  label_bloco?: string;
}

export interface Morador {
  id: string;
  condominio_id: string;
  nome: string;
  email: string;
  sexo?: 'masculino' | 'feminino' | 'outro';
  parentesco?: string;
  data_nascimento?: string;
  celular?: string;
  cpf?: string;
  identidade?: string;
  eh_proprietario: boolean;
  inquilino: boolean;
  bloco?: string;
  apartamento: string;
  senha?: string;
  ativo: boolean;
  primeiro_acesso: boolean;
}

export interface Espaco {
  id: string;
  condominio_id: string;
  nome: string;
  capacidade?: string;
  regra?: string;
  termos_uso?: string;
  mensagem_indisponivel?: string;
  ico?: string;
  ativo: boolean;
  fotos?: string[];
  taxa_uso?: number;
  controle_chaves?: boolean;
  permite_agendamento?: boolean;
  antecedencia_maxima?: number;
  antecedencia_minima?: number;
  dias_cancelamento?: number;
  max_agendamentos_ativos?: number;
  funcionamento?: string[];
  pix_chave?: string;
  pix_tipo?: string;
  pix_qrcode?: string;
  permite_inadimplente?: boolean;
  datas_bloqueadas?: string[];
  limite_mensal_morador?: number;
}

export interface Reserva {
  id: string;
  morador_id: string;
  espaco_id: string;
  data: string;
  hora_inicio: string;
  hora_fim: string;
  status: 'pago' | 'confirmada' | 'pendente' | 'aguardando_pagamento' | 'aguardando_confirmacao' | 'aguardando_aprovacao' | 'cancelada';
  data_solicitacao?: string;
  moradores?: { nome: string; apartamento: string; bloco?: string };
  espacos?: { nome: string; pix_chave?: string; pix_tipo?: string; taxa_uso?: number };
}

export interface Aviso {
  id: string;
  condominio_id: string;
  titulo: string;
  conteudo: string;
  categoria: 'geral' | 'manutencao' | 'seguranca' | 'eventos' | 'financeiro';
  urgente: boolean;
  prioridade?: 'baixa' | 'media' | 'alta';
  fotos?: string[];
  created_at: string;
}

export interface ListaEspera {
  id: string;
  morador_id: string;
  espaco_id: string;
  data: string;
  hora_inicio: string;
  hora_fim: string;
  created_at: string;
  moradores?: { nome: string; apartamento: string };
  espacos?: { nome: string };
}

export interface Desistencia {
  id: string;
  reserva_id: string;
  motivo: string;
  status: 'pendente' | 'aprovada' | 'negada';
  valor?: number;
  created_at: string;
  reservas?: Reserva;
}

export interface Enquete {
  id: string;
  condominio_id: string;
  titulo: string;
  descricao: string;
  data_fim: string;
  ativa: boolean;
  created_at: string;
}

export interface OpcaoEnquete {
  id: string;
  enquete_id: string;
  texto: string;
}

export interface VotoEnquete {
  id: string;
  enquete_id: string;
  morador_id: string;
  opcao_id: string;
  created_at: string;
}

export interface Ocorrencia {
  id: string;
  morador_id: string;
  condominio_id: string;
  titulo: string;
  categoria: 'duvida' | 'elogio' | 'limpeza' | 'manutencao' | 'reclamacao' | 'seguranca' | 'solicitacao' | 'sugestao';
  descricao: string;
  anexos?: string[];
  status: 'aberta' | 'em_analise' | 'em_andamento' | 'respondida' | 'resolvida';
  resposta?: string;
  data_resposta?: string;
  mensagens?: {
    id: string;
    texto: string;
    autor_tipo: 'morador' | 'admin';
    autor_nome: string;
    anexos?: string[];
    created_at: string;
  }[];
  created_at: string;
  moradores?: { nome: string; apartamento: string; bloco?: string };
}

export interface Assinatura {
  id: string;
  condominio_id: string;
  plano: 'basico' | 'profissional' | 'empresarial';
  status: 'ativo' | 'cancelado' | 'vencido';
  data_vencimento: string;
  valor?: number;
}

export interface Animal {
  id: string;
  morador_id: string;
  condominio_id: string;
  nome: string;
  especie: string;
  raca?: string;
  cor?: string;
  sexo: 'macho' | 'femea';
  porte: 'pequeno' | 'medio' | 'grande';
  vacinado: boolean;
  silvestre: boolean;
  castrado: boolean;
  foto?: string;
  documentos?: string[];
  created_at: string;
}

export interface Veiculo {
  id: string;
  morador_id: string;
  condominio_id: string;
  tipo: 'carro' | 'moto' | 'bicicleta' | 'carretinha';
  placa?: string;
  marca: string;
  modelo: string;
  cor: string;
  ano: number;
  created_at: string;
}

export interface Colaborador {
  id: string;
  condominio_id: string;
  nome: string;
  cargo: string;
  categoria: 'gestao' | 'outros';
  foto_url?: string;
  telefone?: string;
  email?: string;
  horario?: string;
  created_at: string;
}
