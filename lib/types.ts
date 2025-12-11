
export interface Contact {
  phone_e164: string;
  nome: string;
  sobrenome?: string;
  consentimento: boolean;
  segmento?: string;
  caminho_template: string;
  variavel1?: string;
  variavel2?: string;
  link_cta?: string;
  horario_preferido?: string;
  
  // Internal tracking
  status: 'PENDING' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED' | 'OPT_OUT';
  messageId?: string;
  failReason?: string;
  lastUpdated?: number;
}

export interface CampaignStats {
  total: number;
  pending: number;
  sent: number;
  delivered: number;
  read: number;
  failed: number;
  opt_out: number;
}
