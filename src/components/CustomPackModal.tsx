import { useMemo, useState } from 'react';
import { BookmarkPlus, Trash2, Upload, X } from 'lucide-react';
import { CUSTOM_WORD_LIMIT, sanitizeCustomWords } from '../engine/words';

interface SavedPack {
  name: string;
  words: string[];
}

const LIBRARY_KEY = 'codeword_custom_packs';
const MAX_SAVED = 12;

function readLibrary(): SavedPack[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(LIBRARY_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((p): p is SavedPack => Boolean(p) && typeof p.name === 'string' && Array.isArray(p.words))
      .map((p) => ({ name: p.name.slice(0, 30), words: sanitizeCustomWords(p.words) }))
      .slice(0, MAX_SAVED);
  } catch {
    return [];
  }
}

function writeLibrary(packs: SavedPack[]): void {
  try {
    window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(packs.slice(0, MAX_SAVED)));
  } catch {
    // ignore storage restrictions
  }
}

interface CustomPackModalProps {
  initialWords: string[];
  onApply: (words: string[]) => Promise<void>;
  onClose: () => void;
}

export function CustomPackModal({ initialWords, onApply, onClose }: CustomPackModalProps) {
  const [text, setText] = useState(initialWords.join('\n'));
  const [packName, setPackName] = useState('');
  const [library, setLibrary] = useState<SavedPack[]>(readLibrary);
  const [saving, setSaving] = useState(false);

  const words = useMemo(() => sanitizeCustomWords(text), [text]);

  const saveToLibrary = () => {
    const name = packName.trim().slice(0, 30) || `My Pack ${library.length + 1}`;
    const next = [{ name, words }, ...library.filter((p) => p.name !== name)];
    setLibrary(next);
    writeLibrary(next);
    setPackName('');
  };

  const removeFromLibrary = (name: string) => {
    const next = library.filter((p) => p.name !== name);
    setLibrary(next);
    writeLibrary(next);
  };

  const apply = async () => {
    setSaving(true);
    try {
      await onApply(words);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="custom-pack-title" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="custom-pack-title" className="modal-title">
            Custom Word Pack
          </h2>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <p className="card-sub">
          Paste your group&apos;s words — inside jokes, favorite shows, cricket, Bollywood, anything. One per line or
          comma-separated (max 18 characters each, up to {CUSTOM_WORD_LIMIT}). Mixed with any other packs you
          select.
        </p>

        <label htmlFor="custom-words" className="sr-only">
          Custom words
        </label>
        <textarea
          id="custom-words"
          className="input textarea"
          rows={7}
          placeholder={'SHAH RUKH\nBIRYANI\nGOA TRIP\nCHAI'}
          value={text}
          onChange={(e) => setText(e.target.value)}
          spellCheck={false}
        />
        <div className="seat-row">
          <span className="role-pill" data-ok={words.length >= 25}>
            {words.length} words {words.length < 25 ? '· classic words fill the rest' : 'ready'}
          </span>
        </div>

        {library.length > 0 && (
          <div className="form-stack">
            <span className="section-label">Saved on this device</span>
            <div className="saved-packs">
              {library.map((p) => (
                <span key={p.name} className="saved-pack">
                  <button type="button" className="btn btn-sm" onClick={() => setText(p.words.join('\n'))}>
                    <Upload size={13} aria-hidden="true" />
                    {p.name} ({p.words.length})
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    onClick={() => removeFromLibrary(p.name)}
                    aria-label={`Delete ${p.name}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="seat-row">
          <input
            type="text"
            className="input"
            placeholder="Save as… (e.g. Friday Squad)"
            value={packName}
            maxLength={30}
            onChange={(e) => setPackName(e.target.value)}
          />
          <button type="button" className="btn" onClick={saveToLibrary} disabled={words.length === 0}>
            <BookmarkPlus size={16} aria-hidden="true" />
            Save
          </button>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" disabled={saving || words.length === 0} onClick={() => void apply()}>
            {saving ? 'Applying…' : 'Use These Words'}
          </button>
        </div>
      </div>
    </div>
  );
}
