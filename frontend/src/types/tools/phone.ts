export type PhoneLineType =
  | 'landline'
  | 'mobile'
  | 'landline_or_mobile'
  | 'toll_free'
  | 'premium_rate'
  | 'shared_cost'
  | 'voip'
  | 'personal'
  | 'pager'
  | 'business'
  | 'voicemail'
  | 'unknown';

export interface PhoneNetwork {
  prefix: string;
  rate_center: string | null;
  ocn: string | null;
  lata: string | null;
  switch: string | null;
  switch_name: string | null;
  incumbent_carrier: string | null;
  effective_date: string | null;
  updated_at: string | null;
}

export interface PhoneLookupResponse {
  q: string;
  data: {
    international: string;
    national: string;
    e164: string;
    calling_code: string;
    country: { name: string; code: string } | null;
    line_type: PhoneLineType;
    is_line_type_inferred: boolean;
    carrier: { name: string; legal_name: string | null } | null;
    location: {
      name: string;
      latitude: number | null;
      longitude: number | null;
    } | null;
    time_zones: Array<string>;
    network: PhoneNetwork | null;
    is_partial: boolean;
  };
}
