import { useState, type FormEvent } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  ExternalLink,
  Search,
  Server,
  Wand2,
  XCircle,
} from 'lucide-react';
import type { AiDomainSuggestion, DomainCheckResult } from '../types/domain';
import {
  formatUsd,
  getRegistrarLinks,
  getStatusLabel,
  getVerificationText,
} from '../utils/registrars';

interface AiNamerPanelProps {
  savedDomains: Set<string>;
  onToggleSave: (item: DomainCheckResult) => void;
  onInspectDomain: (domain: string) => void;
  onCheckKeyword: (keyword: string) => void;
}

const NAMING_STYLES = [
  { id: 'brandable', label: 'Brandable' },
  { id: 'short', label: 'Short & Punchy' },
  { id: 'compound', label: 'Two-Word Compound' },
  { id: 'descriptive', label: 'Clear & Descriptive' },
  { id: 'abstract', label: 'Invented / Abstract' },
];

const PREFERRED_TLD_OPTIONS = ['com', 'ai', 'io', 'dev', 'co', 'app', 'studio', 'org'];

const EXAMPLE_BRIEFS = [
  'A minimalist coffee roastery and brew subscription in Kyoto',
  'Real-time developer telemetry and error replay platform',
  'Architectural lighting studio crafting brass and alabaster lamps',
];

export function AiNamerPanel({
  savedDomains,
  onToggleSave,
  onInspectDomain,
  onCheckKeyword,
}: AiNamerPanelProps) {
  const [description, setDescription] = useState('');
  const [style, setStyle] = useState('brandable');
  const [selectedTlds, setSelectedTlds] = useState<string[]>(['com', 'ai', 'io', 'dev']);
  const [suggestions, setSuggestions] = useState<AiDomainSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleTld = (tld: string) => {
    setSelectedTlds((prev) => {
      if (prev.includes(tld)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== tld);
      }
      if (prev.length >= 5) return prev;
      return [...prev, tld];
    });
  };

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/domain/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: description.trim(),
          style,
          preferredTlds: selectedTlds,
        }),
      });
      const data = (await response.json()) as {
        suggestions?: AiDomainSuggestion[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error || 'Could not generate domain suggestions.');
      }
      setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate names right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="max-w-3xl">
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
            Brainstorm domain names and verify availability automatically
          </h1>
          <p className="mt-2.5 text-base leading-relaxed text-slate-600">
            Describe what you are building. Each generated candidate is checked immediately against live RDAP and DNS records so you only spend time on names you can actually use.
          </p>
        </div>

        <form onSubmit={handleGenerate} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="project-brief"
              className="block text-xs font-medium text-slate-700"
            >
              Project or business description
            </label>
            <textarea
              id="project-brief"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. An independent neighborhood bookstore and espresso bar focused on design monographs..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
              <span>Sample briefs:</span>
              {EXAMPLE_BRIEFS.map((brief) => (
                <button
                  key={brief}
                  type="button"
                  onClick={() => setDescription(brief)}
                  className="text-left text-slate-600 underline decoration-slate-300 underline-offset-4 hover:text-blue-600"
                >
                  {brief}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <span className="block text-xs font-medium text-slate-700">
                Naming style
              </span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {NAMING_STYLES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStyle(item.id)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      style === item.id
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700">
                Preferred extensions (select 1–5)
              </span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {PREFERRED_TLD_OPTIONS.map((tld) => {
                  const active = selectedTlds.includes(tld);
                  return (
                    <button
                      key={tld}
                      type="button"
                      onClick={() => toggleTld(tld)}
                      className={`rounded-md border px-3 py-1.5 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      .{tld}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-1">
            <button
              type="submit"
              disabled={loading || description.trim().length < 3}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Wand2 className="h-4 w-4" aria-hidden="true" />
              <span>{loading ? 'Generating & Checking...' : 'Generate Domain Ideas'}</span>
            </button>
          </div>
        </form>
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
        <div className="grid gap-4 md:grid-cols-2" aria-busy="true">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="h-5 w-40 animate-pulse rounded bg-slate-100" />
              <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
            </div>
          ))}
        </div>
      )}

      {!loading && suggestions.length > 0 && (
        <section className="grid gap-4 md:grid-cols-2">
          {suggestions.map((item) => {
            const avail = item.availability;
            const isSaved = savedDomains.has(item.domain);
            const isAvailable =
              avail.status === 'available' || avail.status === 'likely_available';

            return (
              <article
                key={item.domain}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">
                      {item.styleTag}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {getVerificationText(avail.verificationSource)}
                    </span>

                    {avail.status === 'available' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        <span>{getStatusLabel(avail.status)}</span>
                      </span>
                    ) : avail.status === 'likely_available' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 whitespace-nowrap shrink-0">
                        <Clock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                        <span>{getStatusLabel(avail.status)}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
                        <XCircle className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        <span>{getStatusLabel(avail.status)}</span>
                      </span>
                    )}
                  </div>

                  <div className="mt-2 flex items-baseline justify-between gap-4">
                    <h2 className="font-mono text-lg font-semibold text-slate-900 truncate">
                      {item.domain}
                    </h2>
                    <span className="font-mono text-sm font-medium text-slate-900 tabular-nums shrink-0">
                      {formatUsd(avail.annualPriceUsd)}/yr
                    </span>
                  </div>

                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.rationale}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onCheckKeyword(item.label)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      <Search className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>All TLDs</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onInspectDomain(item.domain)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      <Server className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Inspect</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleSave(avail)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                        isSaved
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isSaved ? 'Saved' : 'Save'}</span>
                    </button>

                    {isAvailable && (
                      <a
                        href={getRegistrarLinks(item.domain)[0].url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
                      >
                        <span>Register</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
