export type AvailabilityStatus =
  | 'available'
  | 'likely_available'
  | 'registered'
  | 'unknown';

export interface TldMeta {
  tld: string;
  category: 'popular' | 'tech' | 'creative' | 'business';
  annualPriceUsd: number;
  renewalPriceUsd: number;
  description: string;
}

export interface DomainCheckResult {
  domain: string;
  label: string;
  tld: string;
  status: AvailabilityStatus;
  verificationSource: 'rdap' | 'dns' | 'both' | 'unavailable';
  annualPriceUsd: number;
  renewalPriceUsd: number;
  registrar?: string;
  expiresAt?: string;
  checkedAt: string;
}

export interface DnsRecordEntry {
  type: string;
  name: string;
  ttl: number;
  data: string;
}

export interface DomainInspectResult {
  domain: string;
  status: AvailabilityStatus;
  rdap: {
    supported: boolean;
    handle?: string;
    registrar?: string;
    statuses: string[];
    registeredAt?: string;
    updatedAt?: string;
    expiresAt?: string;
    nameservers: string[];
    rdapUrl?: string;
  };
  dnsRecords: DnsRecordEntry[];
  inspectedAt: string;
}

export interface AiDomainSuggestion {
  domain: string;
  label: string;
  tld: string;
  rationale: string;
  styleTag: string;
  availability: DomainCheckResult;
}

export interface SavedDomainItem {
  domain: string;
  label: string;
  tld: string;
  annualPriceUsd: number;
  renewalPriceUsd: number;
  status: AvailabilityStatus;
  savedAt: string;
  note?: string;
}
