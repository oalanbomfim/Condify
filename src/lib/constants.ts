import { format, addDays, isWithinInterval, startOfDay } from 'date-fns';

export const HORAS = [
  '06:00', '07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00',
  '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00',
  '22:00', '23:00', '00:00'
];

export const EICO: Record<string, string> = {
  festas: '🎉',
  churrasco: '🔥',
  piscina: '🏊',
  quadra: '🏆',
  outros: '🏠'
};

export const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

export function formatarData(data: string) {
  if (!data) return '';
  const datePart = data.includes('T') ? data.split('T')[0] : data;
  const [ano, mes, dia] = datePart.split('-');
  return `${dia}/${mes}/${ano}`;
}

export function getJanela(isSalao: boolean) {
  const hj = startOfDay(new Date());
  const mn = isSalao ? addDays(hj, 5) : hj;
  const mx = addDays(hj, 30);
  return { hj, mn, mx };
}

export function isDataTradicional(dataStr: string) {
  // Simplificado para o exemplo, mas segue a lógica do usuário
  const fixas = ['01-01', '12-31', '12-25', '12-24', '06-23', '06-24'];
  return fixas.some(f => dataStr.endsWith(f));
}

export function getLabelTradicional(dataStr: string) {
  const labels: Record<string, string> = {
    '01-01': 'Ano Novo',
    '12-31': 'Véspera de Ano Novo',
    '12-25': 'Natal',
    '12-24': 'Véspera de Natal',
    '06-23': 'Véspera de São João',
    '06-24': 'Dia de São João'
  };
  const key = dataStr.slice(5);
  return labels[key] || 'Data Tradicional';
}
