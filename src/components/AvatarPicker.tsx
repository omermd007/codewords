import { Check, X } from 'lucide-react';
import { AVATAR_CHOICES } from './art';

interface AvatarPickerProps {
  value: string | null;
  onChange: (id: string) => void;
  compact?: boolean;
}

export function AvatarPicker({ value, onChange, compact = false }: AvatarPickerProps) {
  return (
    <div className="avatar-picker" data-compact={compact} role="radiogroup" aria-label="Choose your agent portrait">
      {AVATAR_CHOICES.map((choice, i) => {
        const selected = value === choice.id;
        return (
          <button
            key={choice.id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={`Agent portrait ${i + 1}`}
            className="avatar-choice"
            data-selected={selected}
            data-sfx="select"
            onClick={() => onChange(choice.id)}
          >
            <img src={choice.src} alt="" draggable={false} />
            {selected && (
              <span className="avatar-choice-check" aria-hidden="true">
                <Check size={12} strokeWidth={4} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

interface AvatarPickerModalProps {
  value: string | null;
  onPick: (id: string) => void;
  onClose: () => void;
}

export function AvatarPickerModal({ value, onPick, onClose }: AvatarPickerModalProps) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="avatar-modal-title" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="avatar-modal-title" className="modal-title">
            Pick Your Agent
          </h2>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <AvatarPicker
          value={value}
          onChange={(id) => {
            onPick(id);
            onClose();
          }}
        />
      </div>
    </div>
  );
}
