import { useEffect, useState } from 'react';
import { BookOpen, ExternalLink, Loader2, Search, X } from 'lucide-react';
import type { PackId } from '../engine/types';

interface CardLookupPopoverProps {
  word: string;
  packIds: PackId[];
  onClose: () => void;
}

interface MeaningResult {
  source: string;
  text: string;
}

function buildGoogleSearchUrl(word: string, packIds: PackId[]): string {
  const isPurePopCulture = packIds.length === 1 && packIds[0] === 'pop_culture';
  const query = isPurePopCulture ? word : `${word} meaning`;
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

async function fetchQuickMeaning(word: string, signal: AbortSignal): Promise<MeaningResult | null> {
  const normalized = word.trim().toLowerCase();
  if (!normalized) return null;

  // 1) Try Free Dictionary API first for single-word / standard English terms
  if (!normalized.includes(' ')) {
    try {
      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(normalized)}`,
        { signal },
      );
      if (res.ok) {
        const data: unknown = await res.json();
        if (Array.isArray(data) && data.length > 0 && typeof data[0] === 'object' && data[0] !== null) {
          const entry = data[0] as {
            meanings?: Array<{ partOfSpeech?: string; definitions?: Array<{ definition?: string }> }>;
          };
          const firstMeaning = entry.meanings?.[0];
          const def = firstMeaning?.definitions?.[0]?.definition;
          if (typeof def === 'string' && def.trim()) {
            const pos = firstMeaning?.partOfSpeech ? `(${firstMeaning.partOfSpeech}) ` : '';
            return { source: 'Dictionary', text: `${pos}${def.trim()}` };
          }
        }
      }
    } catch {
      if (signal.aborted) return null;
    }
  }

  // 2) Fallback to Wikipedia REST summary (great for movies, franchises, places, idioms)
  try {
    const titleCase = normalized
      .split(/\s+/)
      .map((part) => (part.length > 0 ? part[0]!.toUpperCase() + part.slice(1) : part))
      .join('_');
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titleCase)}`,
      { signal },
    );
    if (res.ok) {
      const data: unknown = await res.json();
      if (typeof data === 'object' && data !== null && 'extract' in data) {
        const extract = (data as { extract?: unknown }).extract;
        if (typeof extract === 'string' && extract.trim()) {
          const trimmed = extract.trim();
          const short = trimmed.length > 220 ? `${trimmed.slice(0, 217).trimEnd()}…` : trimmed;
          return { source: 'Summary', text: short };
        }
      }
    }
  } catch {
    if (signal.aborted) return null;
  }

  return null;
}

export function CardLookupPopover({ word, packIds, onClose }: CardLookupPopoverProps) {
  const [meaningOpen, setMeaningOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [meaning, setMeaning] = useState<MeaningResult | null>(null);
  const [notFound, setNotFound] = useState(false);

  const googleUrl = buildGoogleSearchUrl(word, packIds);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!meaningOpen) return undefined;
    const controller = new AbortController();
    setLoading(true);
    setNotFound(false);

    void fetchQuickMeaning(word, controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      setMeaning(result);
      setNotFound(result === null);
      setLoading(false);
    });

    return () => controller.abort();
  }, [meaningOpen, word]);

  return (
    <div
      className="card-lookup-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Card options for ${word}`}
      onClick={onClose}
    >
      <div className="card-lookup-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="card-lookup-head">
          <span className="card-lookup-word">{word}</span>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close card menu"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="card-lookup-actions">
          <a
            href={googleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-blue card-lookup-btn"
            onClick={onClose}
          >
            <Search size={16} aria-hidden="true" />
            <span>Google Search</span>
            <ExternalLink size={14} aria-hidden="true" />
          </a>

          {!meaningOpen && (
            <button
              type="button"
              className="btn card-lookup-btn"
              onClick={() => setMeaningOpen(true)}
            >
              <BookOpen size={16} aria-hidden="true" />
              <span>Quick Meaning</span>
            </button>
          )}
        </div>

        {meaningOpen && (
          <div className="card-lookup-meaning" role="status" aria-live="polite">
            {loading && (
              <span className="card-lookup-loading">
                <Loader2 size={15} className="spin-icon" aria-hidden="true" />
                Looking up &ldquo;{word}&rdquo;…
              </span>
            )}
            {!loading && meaning && (
              <>
                <span className="card-lookup-source">{meaning.source}</span>
                <p className="card-lookup-text">{meaning.text}</p>
              </>
            )}
            {!loading && notFound && (
              <p className="card-lookup-text">
                No quick summary available — tap <strong>Google Search</strong> above to view full results.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
