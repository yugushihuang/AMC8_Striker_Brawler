import { useEffect, useRef, useState } from 'react';
import { Eraser, PenTool, RotateCcw } from 'lucide-react';

interface TacticalScratchpadProps {
  resetKey: string;
}

const PEN_COLORS = [
  { id: 'white', label: 'White chalk', hex: '#FFFFFF' },
  { id: 'gold', label: 'Gold chalk', hex: '#FBBF24' },
  { id: 'sky', label: 'Sky blue chalk', hex: '#38BDF8' },
] as const;

export function TacticalScratchpad({ resetKey }: TacticalScratchpadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [penColor, setPenColor] = useState<string>('#FFFFFF');
  const [isErasing, setIsErasing] = useState(false);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  useEffect(() => {
    clearCanvas();
  }, [resetKey]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    const pt = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    canvas.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.save();
    if (isErasing) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 16;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = penColor;
      ctx.lineWidth = 2.6;
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  return (
    <aside className="rounded-2xl border border-white/10 bg-[#121C25] p-4 lg:sticky lg:top-20">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <PenTool className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          <span>Tactical Scratchpad</span>
        </div>

        <div className="flex items-center gap-1.5">
          {PEN_COLORS.map((c) => {
            const active = !isErasing && penColor === c.hex;
            return (
              <button
                key={c.id}
                type="button"
                aria-label={c.label}
                aria-pressed={active}
                onClick={() => {
                  setPenColor(c.hex);
                  setIsErasing(false);
                }}
                className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                  active ? 'border-emerald-400 bg-white/10' : 'border-white/10 hover:border-white/30'
                }`}
              >
                <span
                  className="h-4 w-4 rounded-full border border-slate-900/50"
                  style={{ backgroundColor: c.hex }}
                />
              </button>
            );
          })}

          <button
            type="button"
            aria-label="Eraser"
            aria-pressed={isErasing}
            onClick={() => setIsErasing((prev) => !prev)}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
              isErasing
                ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                : 'border-white/10 text-slate-300 hover:border-white/30 hover:text-white'
            }`}
          >
            <Eraser className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={clearCanvas}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-[#172430] px-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-white/25 hover:text-white whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        data-testid="scratchpad-canvas"
        width={440}
        height={320}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="block h-[290px] w-full cursor-crosshair touch-none rounded-xl border border-emerald-400/25 bg-[#0A261B] [background-image:linear-gradient(rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:22px_22px]"
      />

      <p className="mt-3 text-xs leading-relaxed text-slate-400">
        No calculators on the official AMC 8. Sketch geometry diagrams, test values, and work out arithmetic right on this pitch board.
      </p>
    </aside>
  );
}
