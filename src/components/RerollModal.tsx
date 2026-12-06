import { useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import type { PackId } from '../engine/types';
import { ALL_PACK_IDS, WORD_PACKS } from '../engine/words';

interface RerollModalProps {
  currentPacks: PackId[];
  isSpymaster: boolean;
  onConfirm: (packIds: PackId[]) => Promise<void>;
  onClose: () => void;
}

export function RerollModal({
  currentPacks,
  isSpymaster,
  onConfirm,
  onClose,
}: RerollModalProps) {
  const [selected, setSelected] = useState<PackId[]>(
    currentPacks.length > 0 ? currentPacks : ['classic'],
  );
  const [submitting, setSubmitting] = useState(false);

  const togglePack = (id: PackId) => {
    setSelected((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((p) => p !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await onConfirm(selected);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reroll-modal-title"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="reroll-modal-title" className="modal-title">
            Refresh Word Board
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close refresh dialog"
          >
            <X size={18} />
          </button>
        </div>

        <p className="card-sub">
          {isSpymaster
            ? 'Your approval will be recorded automatically. The board deals 25 brand-new words as soon as the opposing Spymaster also approves.'
            : 'Both Red and Blue Spymasters must approve this request before the current board is replaced with 25 fresh words.'}
        </p>

        <div>
          <span className="section-label">Choose Word Packs for Fresh Deal</span>
          <div className="pack-grid">
            {ALL_PACK_IDS.map((id) => {
              const info = WORD_PACKS[id];
              const isSelected = selected.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  className="pack-chip"
                  data-selected={isSelected}
                  onClick={() => togglePack(id)}
                  aria-pressed={isSelected}
                >
                  <span className="pack-chip-title">
                    <span>{id === 'pop_culture' ? '🍿 ' : ''}{info.name}</span>
                    <span className="pack-chip-count">{info.words.length}</span>
                  </span>
                  <span className="pack-chip-desc">{info.tagline}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void handleSubmit()}
            disabled={submitting}
          >
            <RefreshCw size={15} />
            {submitting ? 'Requesting...' : 'Request Board Refresh'}
          </button>
        </div>
      </div>
    </div>
  );
}
