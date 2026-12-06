import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Compass, Flame, Minus, Skull } from 'lucide-react';
import type { CardColor, Player } from '../engine/types';
import { getCardArt, getInitials } from './art';

interface WordCardProps {
  index: number;
  word: string;
  revealedColor: CardColor | null;
  keycardColor: CardColor | null;
  showKeycard: boolean;
  voters: Player[];
  isSelected: boolean;
  showTapAgain?: boolean;
  isPending: boolean;
  canInteract: boolean;
  onSelect: (index: number) => void;
}

const FLIP_MS = 1900;

function splitBalanced(word: string): string[] {
  const tokens = word.split(' ');
  if (tokens.length < 2) return [word];
  let best: string[] = [word];
  let bestScore = Infinity;
  for (let i = 1; i < tokens.length; i += 1) {
    const a = tokens.slice(0, i).join(' ');
    const b = tokens.slice(i).join(' ');
    const score = Math.max(a.length, b.length);
    if (score < bestScore) {
      bestScore = score;
      best = [a, b];
    }
  }
  return best;
}

const SPARK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

function getSuitLabel(color: CardColor): string {
  switch (color) {
    case 'red':
      return 'Red agent';
    case 'blue':
      return 'Blue agent';
    case 'neutral':
      return 'Bystander';
    case 'assassin':
      return 'Assassin';
  }
}

function SuitIcon({ color }: { color: CardColor }) {
  switch (color) {
    case 'red':
      return <Flame aria-hidden="true" />;
    case 'blue':
      return <Compass aria-hidden="true" />;
    case 'neutral':
      return <Minus aria-hidden="true" />;
    case 'assassin':
      return <Skull aria-hidden="true" />;
  }
}

export function WordCard({
  index,
  word,
  revealedColor,
  keycardColor,
  showKeycard,
  voters,
  isSelected,
  showTapAgain = false,
  isPending,
  canInteract,
  onSelect,
}: WordCardProps) {
  const isRevealed = revealedColor !== null;
  const prevRevealed = useRef<CardColor | null>(revealedColor);
  const [flipping, setFlipping] = useState(false);

  // Only animate cards that flip while the player is watching (not on initial load).
  useEffect(() => {
    const wasHidden = prevRevealed.current === null;
    prevRevealed.current = revealedColor;
    if (wasHidden && revealedColor !== null) {
      setFlipping(true);
      const timer = window.setTimeout(() => setFlipping(false), FLIP_MS + 50);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [revealedColor]);

  const visibleKey = !isRevealed && showKeycard ? keycardColor : null;
  const backColor: CardColor = revealedColor ?? keycardColor ?? 'neutral';

  const ariaLabel = isRevealed
    ? `${word}, revealed as ${getSuitLabel(revealedColor)}`
    : visibleKey
      ? `${word}, keycard ${getSuitLabel(visibleKey)}`
      : word;

  const isMulti = word.includes(' ');
  // Split multi-word cards into two balanced lines (e.g. "FAST & / FURIOUS").
  const lines = isMulti ? splitBalanced(word) : [word];
  const longestLine = lines.reduce((max, l) => Math.max(max, l.length), 0);
  const lenStyle = { '--len': longestLine, '--full': word.length } as CSSProperties;

  return (
    <button
      type="button"
      className="word-card"
      style={lenStyle}
      data-revealed={isRevealed}
      data-flipping={flipping}
      data-color={revealedColor ?? undefined}
      data-selected={isSelected}
      data-pending={isPending}
      data-key={visibleKey ?? undefined}
      data-multi={isMulti}
      data-sfx="none"
      disabled={!canInteract || isRevealed}
      onClick={() => onSelect(index)}
      aria-label={ariaLabel}
      aria-pressed={isSelected}
    >
      <span className="wc-burst" aria-hidden="true" />

      <span className="wc-inner">
        <span className="wc-face wc-front">
          <span className="wc-word">
            {lines.map((line, i) => (
              <span key={i} className="wc-line">
                {line}
              </span>
            ))}
          </span>
          {visibleKey && (
            <span className="wc-key-icon" title={getSuitLabel(visibleKey)}>
              <SuitIcon color={visibleKey} />
            </span>
          )}
        </span>

        <span className="wc-face wc-back" data-color={backColor}>
          {isRevealed && <img src={getCardArt(backColor, index)} alt="" draggable={false} />}
          <span className="wc-tint" />
          <span className="wc-shine" />
          <span className="wc-back-icon">
            <SuitIcon color={backColor} />
          </span>
          <span className="wc-back-word">{word}</span>
        </span>
      </span>

      {voters.length > 0 && !isRevealed && (
        <span className="wc-votes">
          {voters.slice(0, 3).map((voter) => (
            <span key={voter.uid} className="wc-vote" data-team={voter.team} title={`${voter.name} picked ${word}`}>
              {getInitials(voter.name)}
            </span>
          ))}
          {voters.length > 3 && <span className="wc-vote">+{voters.length - 3}</span>}
        </span>
      )}

      {showTapAgain && (
        <span className="wc-tap-again" aria-hidden="true">
          TAP AGAIN TO FLIP
        </span>
      )}

      {flipping && (
        <span className="wc-sparks" aria-hidden="true">
          {SPARK_ANGLES.map((angle, i) => (
            <span
              key={angle}
              className="wc-spark"
              style={{ '--a': `${angle}deg`, '--d': `${70 + (i % 3) * 18}cqw` } as CSSProperties}
            />
          ))}
        </span>
      )}
    </button>
  );
}
