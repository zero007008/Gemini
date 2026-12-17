import { useEffect, useState, type FormEvent } from 'react';
import { ExternalLink, Search, Server } from 'lucide-react';
import type { DomainInspectResult } from '../types/domain';
import { formatDateShort, getStatusLabel } from '../utils/registrars';

interface DnsInspectorPanelProps {
  initialDomain?: string | null;
}

const QUICK_DOMAINS = ['openai.com', 'stripe.com', 'vercel.app', 'cloudflare.com'];

export function DnsInspectorPanel({ initialDomain }: DnsInspectorPanelProps) {
  const [domainInput, setDomainInput] = useState(initialDomain || 'stripe.com');
  const [data, setData] = useState<DomainInspectResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runInspection = async (target: string) => {
    const trimmed = target.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/domain/inspect?domain=${encodeURIComponent(trimmed)}`
      );
      const payload = (await response.json()) as DomainInspectResult & { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || 'Unable to inspect domain.');
      }
      setData(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Inspection request failed.');
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const target = initialDomain || 'stripe.com';
    setDomainInput(target);
    void runInspection(target);
  }, [initialDomain]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runInspection(domainInput);
  };

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="max-w-3xl">
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
            Inspect live RDAP registration & DNS records
          </h1>
          <p className="mt-2.5 text-base leading-relaxed text-slate-600">
            Query registrar ownership metadata, expiration dates, nameservers, and live DNS records (A, AAAA, MX, TXT, NS, CNAME) for any domain.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Server
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder="Enter full domain (e.g. stripe.com)"
              aria-label="Domain to inspect"
              className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-10 pr-4 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !domainInput.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>{loading ? 'Querying...' : 'Inspect Domain'}</span>
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
          <span>Examples:</span>
          {QUICK_DOMAINS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setDomainInput(sample);
                void runInspection(sample);
              }}
              className="font-mono text-slate-700 underline decoration-slate-300 underline-offset-4 hover:text-blue-600"
            >
              {sample}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {loading && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4" aria-busy="true">
          <div className="h-6 w-52 animate-pulse rounded bg-slate-100" />
          <div className="grid gap-4 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded bg-slate-100" />
            ))}
          </div>
        </section>
      )}

      {!loading && data && (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs text-slate-500">
                  RDAP Registry Summary · Status: {getStatusLabel(data.status)}
                </span>
                <h2 className="mt-1 font-mono text-2xl font-semibold text-slate-900">
                  {data.domain}
                </h2>
              </div>

              {data.rdap.rdapUrl && (
                <a
                  href={data.rdap.rdapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <span>Raw RDAP JSON</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>

            <dl className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="text-xs font-medium text-slate-500">Registrar</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {data.rdap.registrar || (data.rdap.supported ? 'Not listed' : 'RDAP unavailable for TLD')}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Registered On</dt>
                <dd className="mt-1 font-mono text-sm text-slate-900 tabular-nums">
                  {formatDateShort(data.rdap.registeredAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Last Updated</dt>
                <dd className="mt-1 font-mono text-sm text-slate-900 tabular-nums">
                  {formatDateShort(data.rdap.updatedAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Expiration Date</dt>
                <dd className="mt-1 font-mono text-sm text-slate-900 tabular-nums">
                  {formatDateShort(data.rdap.expiresAt)}
                </dd>
              </div>
            </dl>

            {(data.rdap.nameservers.length > 0 || data.rdap.statuses.length > 0) && (
              <div className="mt-6 grid gap-6 border-t border-slate-100 pt-5 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-medium text-slate-500">Authoritative Nameservers</h3>
                  {data.rdap.nameservers.length > 0 ? (
                    <ul className="mt-2 space-y-1 font-mono text-xs text-slate-800">
                      {data.rdap.nameservers.map((ns) => (
                        <li key={ns}>{ns}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500">No nameservers reported in RDAP.</p>
                  )}
                </div>
                <div>
                  <h3 className="text-xs font-medium text-slate-500">EPP / Registry Status Codes</h3>
                  {data.rdap.statuses.length > 0 ? (
                    <ul className="mt-2 space-y-1 font-mono text-xs text-slate-700">
                      {data.rdap.statuses.map((st) => (
                        <li key={st}>{st}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500">No EPP status flags returned.</p>
                  )}
                </div>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h3 className="font-display font-semibold text-slate-900">
                Live DNS Resource Records
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                {data.dnsRecords.length} record{data.dnsRecords.length === 1 ? '' : 's'}
              </span>
            </div>

            {data.dnsRecords.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-slate-600">
                No active A, AAAA, NS, MX, TXT, or CNAME records returned for {data.domain}.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                      <th className="px-6 py-3">Type</th>
                      <th className="px-6 py-3">Host</th>
                      <th className="px-6 py-3 text-right">TTL</th>
                      <th className="px-6 py-3">Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-xs">
                    {data.dnsRecords.map((record, idx) => (
                      <tr key={`${record.type}-${idx}`} className="hover:bg-slate-50/70">
                        <td className="px-6 py-3 font-semibold text-slate-900 whitespace-nowrap">
                          {record.type}
                        </td>
                        <td className="px-6 py-3 text-slate-600 whitespace-nowrap">
                          {record.name}
                        </td>
                        <td className="px-6 py-3 text-right text-slate-500 tabular-nums whitespace-nowrap">
                          {record.ttl}s
                        </td>
                        <td className="px-6 py-3 text-slate-800 break-all">
                          {record.data}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
