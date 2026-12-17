import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import type {
  AvailabilityStatus,
  DnsRecordEntry,
  DomainCheckResult,
  DomainInspectResult,
  TldMeta,
} from './src/types/domain.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

const TLD_CATALOG: TldMeta[] = [
  { tld: 'com', category: 'popular', annualPriceUsd: 10.44, renewalPriceUsd: 10.44, description: 'Global commercial standard' },
  { tld: 'ai', category: 'tech', annualPriceUsd: 69.0, renewalPriceUsd: 69.0, description: 'AI & machine learning products' },
  { tld: 'io', category: 'tech', annualPriceUsd: 38.0, renewalPriceUsd: 38.0, description: 'Software tools & startups' },
  { tld: 'dev', category: 'tech', annualPriceUsd: 12.0, renewalPriceUsd: 12.0, description: 'Developer platforms & docs (HTTPS required)' },
  { tld: 'co', category: 'business', annualPriceUsd: 24.0, renewalPriceUsd: 24.0, description: 'Modern company & venture shorthand' },
  { tld: 'app', category: 'tech', annualPriceUsd: 14.0, renewalPriceUsd: 14.0, description: 'Web & mobile applications (HTTPS required)' },
  { tld: 'org', category: 'popular', annualPriceUsd: 10.11, renewalPriceUsd: 10.11, description: 'Communities, OSS & nonprofits' },
  { tld: 'net', category: 'popular', annualPriceUsd: 11.88, renewalPriceUsd: 11.88, description: 'Infrastructure & network services' },
  { tld: 'studio', category: 'creative', annualPriceUsd: 22.0, renewalPriceUsd: 22.0, description: 'Design practices & creative teams' },
  { tld: 'xyz', category: 'creative', annualPriceUsd: 2.4, renewalPriceUsd: 12.5, description: 'Experimental & next-gen projects' },
  { tld: 'sh', category: 'tech', annualPriceUsd: 44.0, renewalPriceUsd: 44.0, description: 'CLI tools & cloud utilities' },
  { tld: 'design', category: 'creative', annualPriceUsd: 34.0, renewalPriceUsd: 34.0, description: 'Portfolios & product studios' },
];

const TLD_MAP = new Map<string, TldMeta>(TLD_CATALOG.map((item) => [item.tld, item]));

function getTldPricing(tld: string): { annualPriceUsd: number; renewalPriceUsd: number } {
  const known = TLD_MAP.get(tld);
  if (known) {
    return { annualPriceUsd: known.annualPriceUsd, renewalPriceUsd: known.renewalPriceUsd };
  }
  return { annualPriceUsd: 15.0, renewalPriceUsd: 15.0 };
}

function parseSearchInput(raw: string): { label: string; explicitTld: string | null } {
  let cleaned = raw.trim().toLowerCase();
  cleaned = cleaned.replace(/^https?:\/\//, '');
  cleaned = cleaned.split('/')[0] ?? '';
  cleaned = cleaned.split('?')[0] ?? '';
  cleaned = cleaned.replace(/^www\./, '');

  const parts = cleaned.split('.').filter(Boolean);
  let labelPart = parts[0] ?? '';
  let explicitTld: string | null = null;

  if (parts.length >= 2) {
    const candidateTld = parts[parts.length - 1].replace(/[^a-z0-9]/g, '');
    if (candidateTld.length >= 2 && candidateTld.length <= 24) {
      explicitTld = candidateTld;
      labelPart = parts.slice(0, -1).join('-');
    }
  }

  const sanitizedLabel = labelPart
    .replace(/[^a-z0-9-]/g, '')
    .replace(/^-+|-+$/g, '')
    .slice(0, 63);

  return { label: sanitizedLabel, explicitTld };
}

function sanitizeFullDomain(raw: string): string | null {
  let cleaned = raw.trim().toLowerCase();
  cleaned = cleaned.replace(/^https?:\/\//, '');
  cleaned = cleaned.split('/')[0] ?? '';
  cleaned = cleaned.split('?')[0] ?? '';
  if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(cleaned)) {
    return null;
  }
  return cleaned;
}

interface RdapResponsePayload {
  ldhName?: string;
  handle?: string;
  status?: string[];
  events?: Array<{ eventAction?: string; eventDate?: string }>;
  nameservers?: Array<{ ldhName?: string }>;
  entities?: Array<{
    roles?: string[];
    vcardArray?: unknown[];
  }>;
}

function extractRegistrarFromRdap(data: RdapResponsePayload): string | undefined {
  if (!Array.isArray(data.entities)) return undefined;
  const registrarEntity = data.entities.find((entity) =>
    Array.isArray(entity.roles) && entity.roles.includes('registrar')
  );
  if (!registrarEntity || !Array.isArray(registrarEntity.vcardArray)) return undefined;
  const vcardProps = registrarEntity.vcardArray[1];
  if (!Array.isArray(vcardProps)) return undefined;
  for (const prop of vcardProps) {
    if (Array.isArray(prop) && prop[0] === 'fn' && typeof prop[3] === 'string') {
      return prop[3];
    }
  }
  return undefined;
}

function extractEventDate(data: RdapResponsePayload, action: string): string | undefined {
  if (!Array.isArray(data.events)) return undefined;
  const found = data.events.find((ev) => ev.eventAction === action);
  return found?.eventDate;
}

async function queryRdap(domain: string): Promise<{
  ok: boolean;
  found: boolean;
  supported: boolean;
  data?: RdapResponsePayload;
  url: string;
}> {
  const url = `https://rdap.org/domain/${encodeURIComponent(domain)}`;
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/rdap+json, application/json' },
      signal: AbortSignal.timeout(4000),
    });
    if (res.status === 200) {
      const data = (await res.json()) as RdapResponsePayload;
      return { ok: true, found: true, supported: true, data, url };
    }
    if (res.status === 404) {
      return { ok: true, found: false, supported: true, url };
    }
    return { ok: false, found: false, supported: false, url };
  } catch {
    return { ok: false, found: false, supported: false, url };
  }
}

interface GoogleDohResponse {
  Status: number;
  Answer?: Array<{ name: string; type: number; TTL: number; data: string }>;
  Authority?: Array<{ name: string; type: number; TTL: number; data: string }>;
}

async function queryDns(domain: string, recordType: string): Promise<GoogleDohResponse | null> {
  try {
    const url = `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=${encodeURIComponent(recordType)}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/dns-json' },
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return null;
    return (await res.json()) as GoogleDohResponse;
  } catch {
    return null;
  }
}

async function checkSingleDomain(domain: string): Promise<DomainCheckResult> {
  const parts = domain.split('.');
  const tld = parts[parts.length - 1] ?? 'com';
  const label = parts.slice(0, -1).join('.');
  const pricing = getTldPricing(tld);

  const [rdapRes, dnsNs] = await Promise.all([
    queryRdap(domain),
    queryDns(domain, 'NS'),
  ]);

  let status: AvailabilityStatus = 'unknown';
  let verificationSource: DomainCheckResult['verificationSource'] = 'unavailable';
  let registrar: string | undefined;
  let expiresAt: string | undefined;

  if (rdapRes.ok && rdapRes.found && rdapRes.data) {
    status = 'registered';
    verificationSource = dnsNs ? 'both' : 'rdap';
    registrar = extractRegistrarFromRdap(rdapRes.data);
    expiresAt = extractEventDate(rdapRes.data, 'expiration');
  } else if (rdapRes.ok && !rdapRes.found) {
    status = 'available';
    verificationSource = dnsNs ? 'both' : 'rdap';
  } else if (dnsNs) {
    verificationSource = 'dns';
    if (dnsNs.Status === 3) {
      status = 'likely_available';
    } else if (dnsNs.Status === 0 && (dnsNs.Answer?.length || 0) > 0) {
      status = 'registered';
    } else if (dnsNs.Status === 0) {
      // NOERROR with empty Answer — check A record to distinguish parked/delegated from NXDOMAIN
      const dnsA = await queryDns(domain, 'A');
      if (dnsA && dnsA.Status === 3) {
        status = 'likely_available';
      } else if (dnsA && (dnsA.Answer?.length || 0) > 0) {
        status = 'registered';
      } else {
        status = 'unknown';
      }
    }
  }

  return {
    domain,
    label,
    tld,
    status,
    verificationSource,
    annualPriceUsd: pricing.annualPriceUsd,
    renewalPriceUsd: pricing.renewalPriceUsd,
    registrar,
    expiresAt,
    checkedAt: new Date().toISOString(),
  };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/tlds', (_req: Request, res: Response) => {
    res.json({ tlds: TLD_CATALOG });
  });

  app.get('/api/domain/check', async (req: Request, res: Response) => {
    try {
      const rawQuery = String(req.query.query || '').trim();
      if (!rawQuery) {
        res.status(400).json({ error: 'Please enter a domain name or keyword to search.' });
        return;
      }

      const { label, explicitTld } = parseSearchInput(rawQuery);
      if (!label) {
        res.status(400).json({ error: 'Enter letters, numbers, or hyphens for your domain label.' });
        return;
      }

      const requestedTldsParam = String(req.query.tlds || '').trim();
      const baseTlds = requestedTldsParam
        ? requestedTldsParam
            .split(',')
            .map((t) => t.trim().toLowerCase().replace(/^\./, ''))
            .filter((t) => /^[a-z0-9]{2,24}$/.test(t))
        : TLD_CATALOG.map((item) => item.tld);

      const orderedTlds: string[] = [];
      if (explicitTld) {
        orderedTlds.push(explicitTld);
      }
      for (const tld of baseTlds) {
        if (!orderedTlds.includes(tld)) {
          orderedTlds.push(tld);
        }
      }

      const targets = orderedTlds.slice(0, 12).map((tld) => `${label}.${tld}`);
      const results = await Promise.all(targets.map((domain) => checkSingleDomain(domain)));

      res.json({
        query: rawQuery,
        label,
        explicitTld,
        results,
      });
    } catch (err) {
      console.error('Domain check error:', err);
      res.status(500).json({ error: 'Unable to complete live domain lookup right now.' });
    }
  });

  app.get('/api/domain/inspect', async (req: Request, res: Response) => {
    try {
      const rawDomain = String(req.query.domain || '');
      const domain = sanitizeFullDomain(rawDomain);
      if (!domain) {
        res.status(400).json({ error: 'Please provide a valid domain name such as example.com.' });
        return;
      }

      const recordTypes = ['A', 'AAAA', 'NS', 'MX', 'TXT', 'CNAME'];
      const [rdapRes, ...dnsResponses] = await Promise.all([
        queryRdap(domain),
        ...recordTypes.map((type) => queryDns(domain, type)),
      ]);

      const dnsRecords: DnsRecordEntry[] = [];
      dnsResponses.forEach((resp, index) => {
        const typeLabel = recordTypes[index];
        if (!resp || !Array.isArray(resp.Answer)) return;
        for (const ans of resp.Answer) {
          dnsRecords.push({
            type: typeLabel,
            name: ans.name,
            ttl: ans.TTL,
            data: ans.data,
          });
        }
      });

      let status: AvailabilityStatus = 'unknown';
      if (rdapRes.ok && rdapRes.found) {
        status = 'registered';
      } else if (rdapRes.ok && !rdapRes.found) {
        status = 'available';
      } else if (dnsRecords.length > 0) {
        status = 'registered';
      } else if (dnsResponses.some((r) => r?.Status === 3)) {
        status = 'likely_available';
      }

      const rdapData = rdapRes.data;
      const result: DomainInspectResult = {
        domain,
        status,
        rdap: {
          supported: rdapRes.supported,
          handle: rdapData?.handle,
          registrar: rdapData ? extractRegistrarFromRdap(rdapData) : undefined,
          statuses: Array.isArray(rdapData?.status) ? rdapData.status : [],
          registeredAt: rdapData ? extractEventDate(rdapData, 'registration') : undefined,
          updatedAt: rdapData ? extractEventDate(rdapData, 'last changed') : undefined,
          expiresAt: rdapData ? extractEventDate(rdapData, 'expiration') : undefined,
          nameservers: Array.isArray(rdapData?.nameservers)
            ? rdapData.nameservers
                .map((ns) => ns.ldhName)
                .filter((name): name is string => Boolean(name))
            : [],
          rdapUrl: rdapRes.url,
        },
        dnsRecords,
        inspectedAt: new Date().toISOString(),
      };

      res.json(result);
    } catch (err) {
      console.error('Domain inspect error:', err);
      res.status(500).json({ error: 'Failed to inspect DNS and RDAP records.' });
    }
  });

  app.post('/api/domain/suggest', async (req: Request, res: Response) => {
    try {
      const description = String(req.body?.description || '').trim();
      const style = String(req.body?.style || 'brandable').trim();
      const preferredTldsRaw = Array.isArray(req.body?.preferredTlds)
        ? (req.body.preferredTlds as unknown[]).map((t) => String(t).toLowerCase().replace(/^\./, ''))
        : ['com', 'ai', 'io', 'dev'];

      const preferredTlds = preferredTldsRaw.filter((t) => /^[a-z0-9]{2,12}$/.test(t)).slice(0, 5);
      if (preferredTlds.length === 0) {
        preferredTlds.push('com', 'ai', 'io', 'dev');
      }

      if (!description || description.length < 3) {
        res.status(400).json({ error: 'Describe your project, company, or product in a few words.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'AI naming suggestions require a configured Gemini API key in Settings > Secrets.',
        });
        return;
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        store: false,
        system_instruction:
          'You are an expert brand strategist and domain naming specialist. Generate memorable, pronounceable, non-generic domain name candidates tailored to the user brief. Avoid hyphens, numbers, and trademarked names. Labels must be lowercase alphanumeric only (3-15 characters). Choose the best TLD from the preferred TLDs provided.',
        input: `Project brief: "${description}"\nNaming style: ${style}\nPreferred TLDs: ${preferredTlds.join(', ')}\n\nGenerate 8 distinct domain name ideas. Mix concise single words, invented brandables, and crisp two-word compounds.`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              suggestions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    label: {
                      type: 'string',
                      description: 'Lowercase alphanumeric domain label without TLD or spaces.',
                    },
                    tld: {
                      type: 'string',
                      description: 'TLD without leading dot, chosen from the preferred TLDs.',
                    },
                    rationale: {
                      type: 'string',
                      description: 'Concise 1-sentence explanation of why the name fits the brief.',
                    },
                    styleTag: {
                      type: 'string',
                      description: 'Short 1-2 word naming style descriptor, e.g. Compound, Invented, Descriptive.',
                    },
                  },
                  required: ['label', 'tld', 'rationale', 'styleTag'],
                },
              },
            },
            required: ['suggestions'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'The naming model returned an empty response. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        suggestions?: Array<{ label: string; tld: string; rationale: string; styleTag: string }>;
      };

      const rawList = Array.isArray(parsed.suggestions) ? parsed.suggestions.slice(0, 8) : [];
      const seenDomains = new Set<string>();
      const cleanedCandidates: Array<{
        domain: string;
        label: string;
        tld: string;
        rationale: string;
        styleTag: string;
      }> = [];

      for (const item of rawList) {
        const cleanLabel = String(item.label || '')
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '')
          .slice(0, 28);
        const cleanTld = String(item.tld || preferredTlds[0])
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '');
        if (!cleanLabel || !cleanTld) continue;
        const domain = `${cleanLabel}.${cleanTld}`;
        if (seenDomains.has(domain)) continue;
        seenDomains.add(domain);
        cleanedCandidates.push({
          domain,
          label: cleanLabel,
          tld: cleanTld,
          rationale: String(item.rationale || '').trim(),
          styleTag: String(item.styleTag || 'Brandable').trim(),
        });
      }

      const availabilityResults = await Promise.all(
        cleanedCandidates.map((cand) => checkSingleDomain(cand.domain))
      );

      const suggestions = cleanedCandidates.map((cand, idx) => ({
        ...cand,
        availability: availabilityResults[idx],
      }));

      res.json({ suggestions });
    } catch (err: unknown) {
      console.error('AI domain suggest error:', err);
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Failed to generate AI domain suggestions.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nameyard server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
