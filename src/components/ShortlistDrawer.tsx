import { Download, ExternalLink, Server, Trash2, X } from 'lucide-react';
import type { SavedDomainItem } from '../types/domain';
import {
  exportShortlistCsv,
  formatUsd,
  getRegistrarLinks,
  getStatusLabel,
} from '../utils/registrars';

interface ShortlistDrawerProps {
  isOpen: boolean;
  items: SavedDomainItem[];
  onClose: () => void;
  onRemove: (domain: string) => void;
  onClearAll: () => void;
  onInspectDomain: (domain: string) => void;
}

export function ShortlistDrawer({
  isOpen,
  items,
  onClose,
  onRemove,
  onClearAll,
  onInspectDomain,
}: ShortlistDrawerProps) {
  if (!isOpen) return null;

  const totalAnnual = items.reduce((sum, item) => sum + item.annualPriceUsd, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Saved domain shortlist"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-xl border-l border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Domain Shortlist
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {items.length} saved · Est. {formatUsd(totalAnnual)}/yr total
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortlist"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {items.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-sm font-medium text-slate-900">
                Your shortlist is empty
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Save promising domains from Domain Search or AI Naming to compare prices and register later.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const porkbunUrl = getRegistrarLinks(item.domain)[0].url;
              return (
                <div key={item.domain} className="px-6 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-mono text-sm font-semibold text-slate-900 truncate">
                        {item.domain}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                        {getStatusLabel(item.status)} · {formatUsd(item.annualPriceUsd)}/yr
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemove(item.domain)}
                      aria-label={`Remove ${item.domain}`}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onInspectDomain(item.domain);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Server className="h-3 w-3" aria-hidden="true" />
                      <span>Inspect</span>
                    </button>

                    <a
                      href={porkbunUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700"
                    >
                      <span>Register</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {items.length > 0 && (
          <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs font-medium text-slate-600 hover:text-red-600"
            >
              Clear All
            </button>
            <button
              type="button"
              onClick={() => exportShortlistCsv(items)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download CSV</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
