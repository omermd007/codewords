import { useState } from 'react';
import { Check, Copy, Share2, X } from 'lucide-react';
import { buildRoomInviteUrl } from '../hooks/useHashRoute';
import { QrCodeSvg } from './QrCodeSvg';

interface ShareRoomModalProps {
  code: string;
  onClose: () => void;
}

export function ShareRoomModal({ code, onClose }: ShareRoomModalProps) {
  const [copied, setCopied] = useState<'link' | 'code' | null>(null);
  const inviteUrl = buildRoomInviteUrl(code);
  const canWebShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const copyText = async (text: string, kind: 'link' | 'code') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      // Fallback: ignore if clipboard permission denied
    }
  };

  const handleNativeShare = async () => {
    if (!canWebShare) return;
    try {
      await navigator.share({
        title: `Join CODEWORD Room ${code}`,
        text: `Join my CODEWORD lobby with code ${code}`,
        url: inviteUrl,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="share-modal-title" className="modal-title">
            Invite Friends to Mission
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close invite dialog"
          >
            <X size={18} />
          </button>
        </div>

        <p className="card-sub">
          Friends can scan this QR code or open the invite link—no account needed.
        </p>

        <div className="qr-frame">
          <QrCodeSvg value={inviteUrl} label={`QR code to join room ${code}`} />
        </div>

        <div className="form-stack">
          <span className="section-label">Room Code</span>
          <div className="seat-row">
            <span className="room-code-pill">{code}</span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => void copyText(code, 'code')}
            >
              {copied === 'code' ? <Check size={15} /> : <Copy size={15} />}
              {copied === 'code' ? 'Copied' : 'Copy Code'}
            </button>
          </div>
        </div>

        <div className="modal-actions">
          {canWebShare && (
            <button type="button" className="btn" onClick={() => void handleNativeShare()}>
              <Share2 size={16} />
              Share Sheet
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void copyText(inviteUrl, 'link')}
          >
            {copied === 'link' ? <Check size={16} /> : <Copy size={16} />}
            {copied === 'link' ? 'Invite Link Copied' : 'Copy Invite Link'}
          </button>
        </div>
      </div>
    </div>
  );
}
