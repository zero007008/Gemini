import type { AvailabilityStatus, SavedDomainItem } from '../types/domain';

export interface RegistrarLink {
  name: string;
  url: string;
}

export function getRegistrarLinks(domain: string): RegistrarLink[] {
  const encoded = encodeURIComponent(domain);
  return [
    {
      name: 'Porkbun',
      url: `https://porkbun.com/checkout/search?q=${encoded}`,
    },
    {
      name: 'Namecheap',
      url: `https://www.namecheap.com/domains/registration/results/?domain=${encoded}`,
    },
    {
      name: 'Cloudflare',
      url: `https://domains.cloudflare.com/?domain=${encoded}`,
    },
    {
      name: 'Spaceship',
      url: `https://www.spaceship.com/domain-search/?query=${encoded}`,
    },
  ];
}

export function formatUsd(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function formatDateShort(iso?: string): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function getStatusLabel(status: AvailabilityStatus): string {
  switch (status) {
    case 'available':
      return 'Available';
    case 'likely_available':
      return 'Likely Available';
    case 'registered':
      return 'Registered';
    default:
      return 'Check Registrar';
  }
}

export function getVerificationText(source: 'rdap' | 'dns' | 'both' | 'unavailable'): string {
  switch (source) {
    case 'both':
      return 'RDAP + DNS verified';
    case 'rdap':
      return 'RDAP verified';
    case 'dns':
      return 'DNS NXDOMAIN check';
    default:
      return 'Registry timeout';
  }
}

export function exportShortlistCsv(items: SavedDomainItem[]): void {
  const headers = ['Domain', 'Status', 'First Year (USD)', 'Renewal (USD)', 'Saved Date', 'Note'];
  const rows = items.map((item) => [
    item.domain,
    getStatusLabel(item.status),
    item.annualPriceUsd.toFixed(2),
    item.renewalPriceUsd.toFixed(2),
    item.savedAt,
    (item.note || '').replace(/"/g, '""'),
  ]);
  const csv = [
    headers.join(','),
    ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'nameyard-shortlist.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
