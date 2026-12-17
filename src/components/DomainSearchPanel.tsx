import { useState, type FormEvent } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  ExternalLink,
  HelpCircle,
  Search,
  Server,
  XCircle,
} from 'lucide-react';
import type { AvailabilityStatus, DomainCheckResult, TldMeta } from '../types/domain';
import {
  formatDateShort,
  formatUsd,
  getRegistrarLinks,
  getStatusLabel,
  getVerificationText,
} from '../utils/registrars';

interface DomainSearchPanelProps {
  query: string;
  onQueryChange: (val: string) => void;
  results: DomainCheckResult[];
  tlds: TldMeta[];
  loading: boolean;
  error: string | null;
  recentSearches: string[];
  savedDomains: Set<string>;
  onSearch: (searchTerm: string) => void;
  onToggleSave: (item: DomainCheckResult) => void;
  onInspectDomain: (domain: string) => void;
}

const SAMPLE_QUERIES = ['northstar', 'verve.ai', 'ateliercraft', 'kestrel.dev'];

function StatusIndicator({ status }: { status: AvailabilityStatus }) {
  if (status === 'available') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
        <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
        <span>{getStatusLabel(status)}</span>
      </span>
    );
  }
  if (status === 'likely_available') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap shrink-0">
        <Clock className="h-4 w-4 text-amber-600" aria-hidden="true" />
        <span>{getStatusLabel(status)}</span>
      </span>
    );
  }
  if (status === 'registered') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
        <XCircle className="h-4 w-4 text-slate-400" aria-hidden="true" />
        <span>{getStatusLabel(status)}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
      <HelpCircle className="h-4 w-4 text-slate-400" aria-hidden="true" />
      <span>{getStatusLabel(status)}</span>
    </span>
  );
}

export function DomainSearchPanel({
  query,
  onQueryChange,
  results,
  tlds,
  loading,
  error,
  recentSearches,
  savedDomains,
  onSearch,
  onToggleSave,
  onInspectDomain,
}: DomainSearchPanelProps) {
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'popular' | 'tech' | 'creative'>('all');
  const [expandedRegistrarDomain, setExpandedRegistrarDomain] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearch(query.trim());
    }
  };

  const tldCategoryMap = new Map(tlds.map((t) => [t.tld, t.category]));

  const filteredResults = results.filter((item) => {
    if (
      availabilityFilter === 'available' &&
      item.status !== 'available' &&
      item.status !== 'likely_available'
    ) {
      return false;
    }
    if (categoryFilter !== 'all') {
      const cat = tldCategoryMap.get(item.tld);
      if (cat && cat !== categoryFilter) {
        return false;
      }
    }
    return true;
  });

  const primaryResult = results[0];
  const availableCount = results.filter(
    (r) => r.status === 'available' || r.status === 'likely_available'
  ).length;

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="max-w-3xl">
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
            Find a domain name that is actually ready to register
          </h1>
          <p className="mt-2.5 text-base leading-relaxed text-slate-600">
            Check live availability across major extensions using real-time RDAP registry records and DNS lookups. Save top picks to your shortlist or compare registrars directly.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Enter a name or domain (e.g. luminacraft or verve.ai)"
              aria-label="Search domain name"
              className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-10 pr-4 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>{loading ? 'Checking...' : 'Check Availability'}</span>
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
          <span>Try examples:</span>
          {SAMPLE_QUERIES.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                onQueryChange(sample);
                onSearch(sample);
              }}
              className="font-mono text-slate-700 underline decoration-slate-300 underline-offset-4 hover:text-blue-600 hover:decoration-blue-600"
            >
              {sample}
            </button>
          ))}
          {recentSearches.length > 0 && (
            <>
              <span className="text-slate-300" aria-hidden="true">|</span>
              <span>Recent:</span>
              {recentSearches.slice(0, 4).map((recent) => (
                <button
                  key={recent}
                  type="button"
                  onClick={() => {
                    onQueryChange(recent);
                    onSearch(recent);
                  }}
                  className="font-mono text-slate-600 hover:text-slate-900 underline decoration-slate-200 underline-offset-4"
                >
                  {recent}
                </button>
              ))}
            </>
          )}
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
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden" aria-busy="true">
          <div className="border-b border-slate-200 px-6 py-4">
            <div className="h-5 w-48 animate-pulse rounded bg-slate-100" />
          </div>
          <div className="divide-y divide-slate-100">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="flex items-center justify-between px-6 py-4">
                <div className="h-4 w-44 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
                <div className="h-8 w-28 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        </section>
      )}

      {!loading && results.length > 0 && (
        <>
          {primaryResult && (
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>Primary Match</span>
                    <span aria-hidden="true">·</span>
                    <span>{getVerificationText(primaryResult.verificationSource)}</span>
                    {primaryResult.registrar && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Registrar: {primaryResult.registrar}</span>
                      </>
                    )}
                    {primaryResult.expiresAt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          Expires {formatDateShort(primaryResult.expiresAt)}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-baseline gap-4">
                    <h2 className="font-mono text-2xl font-semibold text-slate-900 sm:text-3xl">
                      {primaryResult.domain}
                    </h2>
                    <StatusIndicator status={primaryResult.status} />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="mr-2 text-left sm:text-right">
                    <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                      {formatUsd(primaryResult.annualPriceUsd)}
                      <span className="text-xs font-normal text-slate-500">/yr</span>
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      Renews at {formatUsd(primaryResult.renewalPriceUsd)}/yr
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleSave(primaryResult)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      savedDomains.has(primaryResult.domain)
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{savedDomains.has(primaryResult.domain) ? 'Saved' : 'Save'}</span>
                  </button>

                  {primaryResult.status === 'registered' ? (
                    <button
                      type="button"
                      onClick={() => onInspectDomain(primaryResult.domain)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      <Server className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Inspect DNS & RDAP</span>
                    </button>
                  ) : (
                    <a
                      href={getRegistrarLinks(primaryResult.domain)[0].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
                    >
                      <span>Register at Porkbun</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </section>
          )}

          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex flex-col gap-4 border-b border-slate-200 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-3 text-sm">
                <h3 className="font-display font-semibold text-slate-900">
                  Extension Availability
                </h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {availableCount} of {results.length} open
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  {(['all', 'available'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setAvailabilityFilter(mode)}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        availabilityFilter === mode
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {mode === 'all' ? 'All Results' : 'Available Only'}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  {(['all', 'popular', 'tech', 'creative'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                        categoryFilter === cat
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredResults.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm text-slate-600">
                  No domains match the current filter combination.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setAvailabilityFilter('all');
                    setCategoryFilter('all');
                  }}
                  className="mt-3 text-xs font-medium text-blue-600 hover:underline"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredResults.map((item) => {
                  const isSaved = savedDomains.has(item.domain);
                  const isExpanded = expandedRegistrarDomain === item.domain;
                  const registrars = getRegistrarLinks(item.domain);

                  return (
                    <div key={item.domain} className="px-6 py-3.5 transition-colors hover:bg-slate-50/70">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-sm font-semibold text-slate-900 truncate">
                              {item.domain}
                            </span>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span>{getVerificationText(item.verificationSource)}</span>
                            {item.registrar && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="truncate max-w-xs">{item.registrar}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                          <StatusIndicator status={item.status} />

                          <div className="w-24 text-left sm:text-right">
                            <div className="font-mono text-sm font-medium text-slate-900 tabular-nums">
                              {formatUsd(item.annualPriceUsd)}
                              <span className="text-xs font-normal text-slate-500">/yr</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onInspectDomain(item.domain)}
                              title="Inspect DNS and RDAP records"
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                            >
                              <Server className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Inspect</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onToggleSave(item)}
                              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                                isSaved
                                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{isSaved ? 'Saved' : 'Save'}</span>
                            </button>

                            {item.status !== 'registered' && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedRegistrarDomain(isExpanded ? null : item.domain)
                                }
                                className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                              >
                                <span>Register</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-xs">
                          <span className="text-slate-500">Continue registration at:</span>
                          {registrars.map((reg) => (
                            <a
                              key={reg.name}
                              href={reg.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-800 hover:border-blue-600 hover:text-blue-600 whitespace-nowrap shrink-0"
                            >
                              <span>{reg.name}</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {!loading && results.length === 0 && !error && (
        <section className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Start with a keyword or exact domain
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
            Type any project name above to verify real-time availability across 12 extensions, or switch to AI Naming to brainstorm fresh domain ideas.
          </p>
        </section>
      )}
    </div>
  );
}
