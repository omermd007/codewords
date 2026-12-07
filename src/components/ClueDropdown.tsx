import { useEffect, useRef } from 'react';
import { ChevronDown, ScrollText, X } from 'lucide-react';
import { formatClueCount, getSortedClues } from '../engine/rules';
import type { ClueEntry } from '../engine/types';

interface ClueDropdownProps {
  clues: Record<string, ClueEntry>;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}

export function ClueDropdown({ clues, open, onToggle, onClose }: ClueDropdownProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const sorted = getSortedClues(clues);
  // Show most recent clue at the top so players immediately see recent turns
  const newestFirst = [...sorted].reverse();

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  return (
    <div className="clue-dd-wrap" ref={wrapRef}>
      <button
        type="button"
        className="clue-dd-trigger"
        data-open={open}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={`Previous clues (${sorted.length})`}
        title="Previous clues & cards selected"
        onClick={onToggle}
      >
        <ScrollText size={14} aria-hidden="true" />
        <span className="clue-dd-label">Clues</span>
        {sorted.length > 0 && <span className="clue-dd-count">{sorted.length}</span>}
        <ChevronDown size={13} className="clue-dd-caret" aria-hidden="true" />
      </button>

      {open && (
        <div className="clue-dd-panel" role="region" aria-label="Previous clues history">
          <div className="clue-dd-head">
            <span className="clue-dd-title">
              <ScrollText size={14} aria-hidden="true" />
              Clue History
            </span>
            <button
              type="button"
              className="clue-dd-close"
              onClick={onClose}
              aria-label="Close clue history"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>

          {newestFirst.length === 0 ? (
            <p className="clue-dd-empty">No clues given yet.</p>
          ) : (
            <div className="clue-dd-list">
              {newestFirst.map((clue) => {
                const guesses = clue.guesses ?? [];
                return (
                  <div key={clue.id} className="clue-dd-item" data-team={clue.team}>
                    <div className="clue-dd-row">
                      <span className="clue-dd-clue">
                        <strong className="clue-dd-word">{clue.word}</strong>
                        <span className="clue-dd-num" data-team={clue.team}>
                          {formatClueCount(clue.count)}
                        </span>
                      </span>
                      <span className="clue-dd-turn">
                        T{clue.turnNumber} · {clue.byName}
                      </span>
                    </div>

                    {guesses.length > 0 ? (
                      <div className="clue-dd-guesses">
                        {guesses.map((g, idx) => (
                          <span
                            key={`${clue.id}_${g.cardIndex}_${idx}`}
                            className="guess-pill"
                            data-color={g.color}
                            title={`Flipped by ${g.byName}`}
                          >
                            {g.word}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="clue-dd-none">No cards flipped yet</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
