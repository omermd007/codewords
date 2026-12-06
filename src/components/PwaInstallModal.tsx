import { Download, Smartphone, X } from 'lucide-react';

interface PwaInstallModalProps {
  canPromptNative: boolean;
  isIos: boolean;
  isInstalled: boolean;
  onTriggerNative: () => Promise<boolean>;
  onClose: () => void;
}

export function PwaInstallModal({
  canPromptNative,
  isIos,
  isInstalled,
  onTriggerNative,
  onClose,
}: PwaInstallModalProps) {
  const handleInstall = async () => {
    const accepted = await onTriggerNative();
    if (accepted) {
      onClose();
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-modal-title"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="pwa-modal-title" className="modal-title">
            Install CODEWORD App
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            aria-label="Close install guide"
          >
            <X size={18} />
          </button>
        </div>

        {isInstalled ? (
          <div className="info-banner">
            <Smartphone size={18} />
            <span>CODEWORD is already installed on this device as a standalone app.</span>
          </div>
        ) : canPromptNative ? (
          <div className="form-stack">
            <p className="card-sub">
              Install CODEWORD on your home screen for full-screen gameplay, instant launch, and
              offline app-shell caching.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void handleInstall()}
            >
              <Download size={16} />
              Install Now
            </button>
          </div>
        ) : isIos ? (
          <div className="form-stack">
            <p className="card-sub">
              On iPhone or iPad Safari, install CODEWORD in two taps:
            </p>
            <div className="seat-box">
              <strong>1. Tap the Share button</strong>
              <span className="card-sub">
                Look for the square icon with an upward arrow at the bottom of Safari.
              </span>
            </div>
            <div className="seat-box">
              <strong>2. Tap &ldquo;Add to Home Screen&rdquo;</strong>
              <span className="card-sub">
                Confirm the name &ldquo;CODEWORD&rdquo; and tap Add. Launch it anytime like a native app.
              </span>
            </div>
          </div>
        ) : (
          <div className="form-stack">
            <p className="card-sub">
              In Chrome, Edge, or Brave, open the browser menu (or the install icon in the address
              bar) and choose <strong>Install CODEWORD</strong> or{' '}
              <strong>Add to Home Screen</strong>.
            </p>
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
