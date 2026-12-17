import { Search } from 'lucide-react';
import type { TldMeta } from '../types/domain';
import { formatUsd } from '../utils/registrars';

interface TldGuidePanelProps {
  tlds: TldMeta[];
  onTestTld: (tld: string) => void;
}

const REGISTRAR_COMPARISON = [
  {
    name: 'Cloudflare Registrar',
    model: 'At-cost wholesale pricing (no markup)',
    privacy: 'Free WHOIS redaction',
    bestFor: 'Developers who already use Cloudflare DNS',
  },
  {
    name: 'Porkbun',
    model: 'Low flat margin, transparent renewals',
    privacy: 'Free WHOIS privacy & SSL',
    bestFor: 'Startups & wide TLD variety (.ai, .dev, .studio)',
  },
  {
    name: 'Spaceship',
    model: 'Competitive multi-year discounts',
    privacy: 'Free WHOIS privacy',
    bestFor: 'Modern portfolio management & clean DNS',
  },
  {
    name: 'Namecheap',
    model: 'First-year promo rates (check renewal)',
    privacy: 'Free WhoisGuard privacy',
    bestFor: 'Bundles with email & simple DNS setup',
  },
];

export function TldGuidePanel({ tlds, onTestTld }: TldGuidePanelProps) {
  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="max-w-3xl">
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
            Extension pricing & registrar reference
          </h1>
          <p className="mt-2.5 text-base leading-relaxed text-slate-600">
            Compare typical annual registration and renewal rates across popular top-level domains before committing to a brand name. Always watch renewal prices, not just first-year promos.
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="font-display font-semibold text-slate-900">
            Supported Extensions ({tlds.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="px-6 py-3">Extension</th>
                <th className="px-6 py-3">Category</th>
                <th className="px-6 py-3">Best Use Case</th>
                <th className="px-6 py-3 text-right">Est. 1st Year</th>
                <th className="px-6 py-3 text-right">Est. Renewal</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {tlds.map((item) => (
                <tr key={item.tld} className="hover:bg-slate-50/70">
                  <td className="px-6 py-3.5 font-mono font-semibold text-slate-900">
                    .{item.tld}
                  </td>
                  <td className="px-6 py-3.5 capitalize text-slate-600">
                    {item.category}
                  </td>
                  <td className="px-6 py-3.5 text-slate-600">
                    {item.description}
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono text-slate-900 tabular-nums">
                    {formatUsd(item.annualPriceUsd)}
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono text-slate-600 tabular-nums">
                    {formatUsd(item.renewalPriceUsd)}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onTestTld(item.tld)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      <Search className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Search .{item.tld}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="font-display font-semibold text-slate-900">
            Where to Register Safely
          </h2>
        </div>

        <div className="grid divide-y divide-slate-100 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          {REGISTRAR_COMPARISON.map((reg) => (
            <div key={reg.name} className="p-6 border-b border-slate-100 last:border-b-0">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {reg.name}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {reg.model} · {reg.privacy}
              </p>
              <p className="mt-2.5 text-sm text-slate-700">
                {reg.bestFor}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
