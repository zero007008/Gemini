import { useEffect, useMemo, useState } from 'react';
import { TopBar, type WorkspaceView } from './components/TopBar';
import { DomainSearchPanel } from './components/DomainSearchPanel';
import { AiNamerPanel } from './components/AiNamerPanel';
import { DnsInspectorPanel } from './components/DnsInspectorPanel';
import { TldGuidePanel } from './components/TldGuidePanel';
import { ShortlistDrawer } from './components/ShortlistDrawer';
import type { DomainCheckResult, SavedDomainItem, TldMeta } from './types/domain';

const SHORTLIST_STORAGE_KEY = 'nameyard_shortlist_v1';
const RECENT_STORAGE_KEY = 'nameyard_recent_searches_v1';

export default function App() {
  const [activeView, setActiveView] = useState<WorkspaceView>('search');
  const [searchQuery, setSearchQuery] = useState('northstar');
  const [searchResults, setSearchResults] = useState<DomainCheckResult[]>([]);
  const [tlds, setTlds] = useState<TldMeta[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [inspectTarget, setInspectTarget] = useState<string | null>(null);
  const [shortlistOpen, setShortlistOpen] = useState(false);

  const [shortlist, setShortlist] = useState<SavedDomainItem[]>(() => {
    try {
      const raw = localStorage.getItem(SHORTLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedDomainItem[]) : [];
    } catch {
      return [];
    }
  });

  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(shortlist));
    } catch {
      // Ignore storage quota errors
    }
  }, [shortlist]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(recentSearches));
    } catch {
      // Ignore storage quota errors
    }
  }, [recentSearches]);

  const runDomainSearch = async (term: string, recordRecent = true) => {
    const trimmed = term.trim();
    if (!trimmed) return;

    setSearchLoading(true);
    setSearchError(null);
    try {
      const response = await fetch(
        `/api/domain/check?query=${encodeURIComponent(trimmed)}`
      );
      const payload = (await response.json()) as {
        results?: DomainCheckResult[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error || 'Could not check domain availability.');
      }
      setSearchResults(Array.isArray(payload.results) ? payload.results : []);
      if (recordRecent) {
        setRecentSearches((prev) => {
          const next = [trimmed, ...prev.filter((item) => item.toLowerCase() !== trimmed.toLowerCase())];
          return next.slice(0, 6);
        });
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Domain search failed.');
    } finally {
      setSearchLoading(false);
    }
  };

  useEffect(() => {
    fetch('/api/tlds')
      .then((res) => res.json())
      .then((data: { tlds?: TldMeta[] }) => {
        if (Array.isArray(data.tlds)) setTlds(data.tlds);
      })
      .catch(() => {
        // Non-fatal; fallback handled gracefully
      });

    void runDomainSearch('northstar', false);
  }, []);

  const savedDomainSet = useMemo(
    () => new Set(shortlist.map((item) => item.domain)),
    [shortlist]
  );

  const handleToggleSave = (item: DomainCheckResult) => {
    setShortlist((prev) => {
      if (prev.some((s) => s.domain === item.domain)) {
        return prev.filter((s) => s.domain !== item.domain);
      }
      const entry: SavedDomainItem = {
        domain: item.domain,
        label: item.label,
        tld: item.tld,
        annualPriceUsd: item.annualPriceUsd,
        renewalPriceUsd: item.renewalPriceUsd,
        status: item.status,
        savedAt: new Date().toISOString(),
      };
      return [entry, ...prev];
    });
  };

  const handleInspectDomain = (domain: string) => {
    setInspectTarget(domain);
    setActiveView('inspector');
  };

  const handleCheckKeyword = (keyword: string) => {
    setSearchQuery(keyword);
    setActiveView('search');
    void runDomainSearch(keyword);
  };

  const handleTestTld = (tld: string) => {
    const base = searchQuery.split('.')[0]?.replace(/[^a-z0-9-]/gi, '') || 'northstar';
    const nextQuery = `${base}.${tld}`;
    setSearchQuery(nextQuery);
    setActiveView('search');
    void runDomainSearch(nextQuery);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-slate-900">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        shortlistCount={shortlist.length}
        onOpenShortlist={() => setShortlistOpen(true)}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {activeView === 'search' && (
          <DomainSearchPanel
            query={searchQuery}
            onQueryChange={setSearchQuery}
            results={searchResults}
            tlds={tlds}
            loading={searchLoading}
            error={searchError}
            recentSearches={recentSearches}
            savedDomains={savedDomainSet}
            onSearch={(term) => void runDomainSearch(term)}
            onToggleSave={handleToggleSave}
            onInspectDomain={handleInspectDomain}
          />
        )}

        {activeView === 'ai-naming' && (
          <AiNamerPanel
            savedDomains={savedDomainSet}
            onToggleSave={handleToggleSave}
            onInspectDomain={handleInspectDomain}
            onCheckKeyword={handleCheckKeyword}
          />
        )}

        {activeView === 'inspector' && (
          <DnsInspectorPanel initialDomain={inspectTarget} />
        )}

        {activeView === 'tlds' && (
          <TldGuidePanel tlds={tlds} onTestTld={handleTestTld} />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>Nameyard · Live RDAP & DNS domain availability explorer</span>
          <span>Reference pricing reflects typical annual registrar rates; verify exact checkout price at registrar.</span>
        </div>
      </footer>

      <ShortlistDrawer
        isOpen={shortlistOpen}
        items={shortlist}
        onClose={() => setShortlistOpen(false)}
        onRemove={(domain) =>
          setShortlist((prev) => prev.filter((item) => item.domain !== domain))
        }
        onClearAll={() => setShortlist([])}
        onInspectDomain={handleInspectDomain}
      />
    </div>
  );
}
