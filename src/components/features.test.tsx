import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ClueEntry } from '../engine/types';
import { CardLookupPopover } from './CardLookupPopover';
import { ClueDropdown } from './ClueDropdown';
import { NOTEPAD_COLORS, NotepadToolbar } from './OperativeNotepad';
import { WordCard } from './WordCard';

afterEach(() => {
  vi.useRealTimers();
});

describe('WordCard tap-and-hold lookup', () => {
  it('triggers onLongPress after holding and suppresses accidental card select', () => {
    vi.useFakeTimers();
    const onSelect = vi.fn();
    const onLongPress = vi.fn();

    render(
      <WordCard
        index={0}
        word="TURRET"
        revealedColor={null}
        keycardColor={null}
        showKeycard={false}
        voters={[]}
        isSelected={false}
        isPending={false}
        canInteract={true}
        onSelect={onSelect}
        onLongPress={onLongPress}
      />,
    );

    const card = screen.getByRole('button', { name: 'TURRET' });
    fireEvent.pointerDown(card, { clientX: 50, clientY: 50, button: 0, pointerType: 'touch' });

    act(() => {
      vi.advanceTimersByTime(450);
    });

    expect(onLongPress).toHaveBeenCalledWith('TURRET');
    fireEvent.pointerUp(card);
    fireEvent.click(card);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('still allows long-press lookup when it is not your turn to guess', () => {
    vi.useFakeTimers();
    const onSelect = vi.fn();
    const onLongPress = vi.fn();

    render(
      <WordCard
        index={1}
        word="MOSAIC"
        revealedColor={null}
        keycardColor={null}
        showKeycard={false}
        voters={[]}
        isSelected={false}
        isPending={false}
        canInteract={false}
        onSelect={onSelect}
        onLongPress={onLongPress}
      />,
    );

    const card = screen.getByRole('button', { name: 'MOSAIC' });
    fireEvent.pointerDown(card, { clientX: 20, clientY: 20, button: 0, pointerType: 'touch' });
    act(() => {
      vi.advanceTimersByTime(450);
    });
    expect(onLongPress).toHaveBeenCalledWith('MOSAIC');
    expect(onSelect).not.toHaveBeenCalled();
  });
});

describe('CardLookupPopover', () => {
  it('links safely to Google Search with encoded query and noopener noreferrer', () => {
    render(<CardLookupPopover word="FAST & FURIOUS" packIds={['pop_culture']} onClose={vi.fn()} />);
    const link = screen.getByRole('link', { name: /google search/i });
    expect(link).toHaveAttribute(
      'href',
      'https://www.google.com/search?q=FAST%20%26%20FURIOUS',
    );
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('appends meaning for classic word packs', () => {
    render(<CardLookupPopover word="TURRET" packIds={['classic']} onClose={vi.fn()} />);
    const link = screen.getByRole('link', { name: /google search/i });
    expect(link).toHaveAttribute('href', 'https://www.google.com/search?q=TURRET%20meaning');
  });
});

describe('ClueDropdown', () => {
  const sampleClues: Record<string, ClueEntry> = {
    c1: {
      id: 'c1',
      turnNumber: 1,
      team: 'blue',
      word: 'UNDERWATER',
      count: 2,
      byUid: 'u1',
      byName: 'Hello',
      timestamp: 1000,
      guesses: [
        { cardIndex: 2, word: 'CORAL', color: 'blue', byName: 'Omer', timestamp: 1100 },
        { cardIndex: 7, word: 'REEF', color: 'blue', byName: 'Omer', timestamp: 1200 },
      ],
    },
    c2: {
      id: 'c2',
      turnNumber: 2,
      team: 'red',
      word: 'ROYAL',
      count: 3,
      byUid: 'u3',
      byName: 'Insha',
      timestamp: 2000,
      guesses: [
        { cardIndex: 1, word: 'CROWN', color: 'red', byName: 'Juveria', timestamp: 2100 },
      ],
    },
  };

  it('displays previous clues and the cards selected on each turn', () => {
    render(<ClueDropdown clues={sampleClues} open={true} onToggle={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText('UNDERWATER')).toBeInTheDocument();
    expect(screen.getByText('CORAL')).toBeInTheDocument();
    expect(screen.getByText('REEF')).toBeInTheDocument();
    expect(screen.getByText('ROYAL')).toBeInTheDocument();
    expect(screen.getByText('CROWN')).toBeInTheDocument();
  });
});

describe('Operative NotepadToolbar', () => {
  it('wires color selection, eraser, undo, redo, clear, and exit', () => {
    const onSelectColor = vi.fn();
    const onSelectEraser = vi.fn();
    const onUndo = vi.fn();
    const onRedo = vi.fn();
    const onClear = vi.fn();
    const onClose = vi.fn();

    render(
      <NotepadToolbar
        color={NOTEPAD_COLORS[1].hex}
        eraser={false}
        canUndo={true}
        canRedo={true}
        hasStrokes={true}
        onSelectColor={onSelectColor}
        onSelectEraser={onSelectEraser}
        onUndo={onUndo}
        onRedo={onRedo}
        onClear={onClear}
        onClose={onClose}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Purple marker' }));
    expect(onSelectColor).toHaveBeenCalledWith(NOTEPAD_COLORS[2].hex);

    fireEvent.click(screen.getByRole('button', { name: 'Eraser' }));
    expect(onSelectEraser).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Undo stroke' }));
    expect(onUndo).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Redo stroke' }));
    expect(onRedo).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Clear all drawings' }));
    expect(onClear).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Exit drawing mode' }));
    expect(onClose).toHaveBeenCalled();
  });
});
