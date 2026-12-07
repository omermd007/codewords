import { useCallback, useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { Eraser, PencilOff, Redo2, Trash2, Undo2 } from 'lucide-react';

export interface SketchPoint {
  /** Normalized 0..1 relative to the board overlay width */
  x: number;
  /** Normalized 0..1 relative to the board overlay height */
  y: number;
}

export interface SketchStroke {
  color: string;
  eraser: boolean;
  widthRatio: number;
  points: SketchPoint[];
}

export const NOTEPAD_COLORS = [
  { id: 'ink', hex: '#1e293b', label: 'Black marker' },
  { id: 'blue', hex: '#1888f5', label: 'Blue marker' },
  { id: 'purple', hex: '#a855f7', label: 'Purple marker' },
  { id: 'orange', hex: '#f97316', label: 'Orange marker' },
  { id: 'green', hex: '#16a34a', label: 'Green marker' },
] as const;

interface BoardSketchCanvasProps {
  active: boolean;
  strokes: SketchStroke[];
  color: string;
  eraser: boolean;
  onAddStroke: (stroke: SketchStroke) => void;
}

function drawStroke(
  ctx: CanvasRenderingContext2D,
  stroke: SketchStroke,
  w: number,
  h: number,
): void {
  const pts = stroke.points;
  if (pts.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const baseDim = Math.min(w, h);
  ctx.lineWidth = Math.max(stroke.eraser ? 14 : 3.5, baseDim * stroke.widthRatio);

  if (stroke.eraser) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = 'rgba(0,0,0,1)';
    ctx.fillStyle = 'rgba(0,0,0,1)';
  } else {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = stroke.color;
    ctx.fillStyle = stroke.color;
  }

  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0]!.x * w, pts[0]!.y * h, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(pts[0]!.x * w, pts[0]!.y * h);
  for (let i = 1; i < pts.length - 1; i += 1) {
    const midX = ((pts[i]!.x + pts[i + 1]!.x) / 2) * w;
    const midY = ((pts[i]!.y + pts[i + 1]!.y) / 2) * h;
    ctx.quadraticCurveTo(pts[i]!.x * w, pts[i]!.y * h, midX, midY);
  }
  const last = pts[pts.length - 1]!;
  ctx.lineTo(last.x * w, last.y * h);
  ctx.stroke();
  ctx.restore();
}

export function BoardSketchCanvas({
  active,
  strokes,
  color,
  eraser,
  onAddStroke,
}: BoardSketchCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const liveStrokeRef = useRef<SketchStroke | null>(null);
  const activePointerId = useRef<number | null>(null);

  const renderAll = useCallback(
    (extraStroke?: SketchStroke | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);

      for (const stroke of strokes) {
        drawStroke(ctx, stroke, rect.width, rect.height);
      }
      if (extraStroke) {
        drawStroke(ctx, extraStroke, rect.width, rect.height);
      }
    },
    [strokes],
  );

  useEffect(() => {
    renderAll(liveStrokeRef.current);
  }, [renderAll]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => renderAll(liveStrokeRef.current));
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [renderAll]);

  const toNormalized = (event: ReactPointerEvent<HTMLCanvasElement>): SketchPoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!active) return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    event.preventDefault();
    const pt = toNormalized(event);
    if (!pt) return;

    activePointerId.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Ignore capture errors on synthetic events
    }

    const stroke: SketchStroke = {
      color,
      eraser,
      widthRatio: eraser ? 0.052 : 0.013,
      points: [pt],
    };
    liveStrokeRef.current = stroke;
    renderAll(stroke);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!active || activePointerId.current !== event.pointerId || !liveStrokeRef.current) return;
    event.preventDefault();
    const pt = toNormalized(event);
    if (!pt) return;

    const pts = liveStrokeRef.current.points;
    const prev = pts[pts.length - 1];
    if (prev) {
      const dx = pt.x - prev.x;
      const dy = pt.y - prev.y;
      if (dx * dx + dy * dy < 0.000018) return;
    }
    pts.push(pt);
    renderAll(liveStrokeRef.current);
  };

  const finishStroke = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (activePointerId.current !== event.pointerId) return;
    activePointerId.current = null;
    const finished = liveStrokeRef.current;
    liveStrokeRef.current = null;
    if (finished && finished.points.length > 0) {
      onAddStroke(finished);
    } else {
      renderAll(null);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      className="notepad-canvas"
      data-active={active}
      aria-label={active ? 'Operative sketch canvas — draw over cards to mark possibilities' : undefined}
      aria-hidden={!active}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishStroke}
      onPointerCancel={finishStroke}
    />
  );
}

interface NotepadToolbarProps {
  color: string;
  eraser: boolean;
  canUndo: boolean;
  canRedo: boolean;
  hasStrokes: boolean;
  onSelectColor: (hex: string) => void;
  onSelectEraser: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  onClose: () => void;
}

export function NotepadToolbar({
  color,
  eraser,
  canUndo,
  canRedo,
  hasStrokes,
  onSelectColor,
  onSelectEraser,
  onUndo,
  onRedo,
  onClear,
  onClose,
}: NotepadToolbarProps) {
  return (
    <aside className="notepad-dock" aria-label="Operative drawing tools">
      <div className="notepad-swatches">
        {NOTEPAD_COLORS.map((swatch) => {
          const selected = !eraser && color === swatch.hex;
          return (
            <button
              key={swatch.id}
              type="button"
              className="notepad-swatch"
              data-selected={selected}
              style={{ backgroundColor: swatch.hex }}
              aria-label={swatch.label}
              aria-pressed={selected}
              onClick={() => onSelectColor(swatch.hex)}
            />
          );
        })}
        <button
          type="button"
          className="notepad-swatch notepad-eraser"
          data-selected={eraser}
          aria-label="Eraser"
          aria-pressed={eraser}
          title="Eraser"
          onClick={onSelectEraser}
        >
          <Eraser size={15} aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        className="notepad-exit-btn"
        onClick={onClose}
        aria-label="Exit drawing mode"
        title="Done drawing (keep markings visible)"
      >
        <PencilOff size={20} aria-hidden="true" />
      </button>

      <div className="notepad-history">
        <button
          type="button"
          className="notepad-tool-btn"
          disabled={!canUndo}
          onClick={onUndo}
          aria-label="Undo stroke"
          title="Undo"
        >
          <Undo2 size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="notepad-tool-btn"
          disabled={!canRedo}
          onClick={onRedo}
          aria-label="Redo stroke"
          title="Redo"
        >
          <Redo2 size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="notepad-tool-btn"
          data-danger="true"
          disabled={!hasStrokes}
          onClick={onClear}
          aria-label="Clear all drawings"
          title="Clear drawings"
        >
          <Trash2 size={15} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}

interface NotepadNotesPaneProps {
  notes: string;
  onChange: (value: string) => void;
}

export function NotepadNotesPane({ notes, onChange }: NotepadNotesPaneProps) {
  return (
    <aside className="notepad-notes-pane" aria-label="Operative text notes">
      <textarea
        className="notepad-textarea"
        placeholder="Start typing here…"
        value={notes}
        maxLength={600}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Scratchpad notes for possible clues"
      />
    </aside>
  );
}
