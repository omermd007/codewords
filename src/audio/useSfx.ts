import { useEffect, useState } from 'react';
import { isMuted, play, setMuted, subscribeMuted, unlockAudio, type SfxName } from './sfx';

export function useSfxMuted(): [boolean, () => void] {
  const [muted, setMutedState] = useState<boolean>(isMuted);
  useEffect(() => subscribeMuted(setMutedState), []);
  const toggle = () => {
    unlockAudio();
    setMuted(!isMuted());
    if (isMuted() === false) play('click');
  };
  return [muted, toggle];
}

/**
 * Global UI click sounds: any <button> plays a click (or the sound named in data-sfx).
 * Buttons with data-sfx="none" handle their own sounds. Also unlocks audio on first gesture.
 */
export function useGlobalButtonSounds(): void {
  useEffect(() => {
    const onPointerDown = () => unlockAudio();
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const button = target?.closest?.('button');
      if (!button || (button as HTMLButtonElement).disabled) return;
      const name = (button as HTMLElement).dataset.sfx;
      if (name === 'none') return;
      play((name as SfxName | undefined) ?? 'click');
    };
    window.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
    window.addEventListener('click', onClick, { capture: true });
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, { capture: true });
      window.removeEventListener('click', onClick, { capture: true });
    };
  }, []);
}
