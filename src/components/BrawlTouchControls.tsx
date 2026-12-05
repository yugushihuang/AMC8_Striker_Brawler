import React, { useEffect, useRef } from 'react';
import { Crosshair, Sparkles, Zap } from 'lucide-react';
import { InputState, PASSIVE_SUPER_CAP } from '../game/brawlTypes';

interface BrawlTouchControlsProps {
  inputRef: React.MutableRefObject<InputState>;
  hasBall: boolean;
  superCharge: number;
  ammo: number;
  onTriggerMath: () => void;
}

const MOVE_MAX_RADIUS = 44;
const AIM_MAX_RADIUS = 42;
const AIM_DRAG_THRESHOLD = 14;
const AIM_CANCEL_RADIUS = 12;

export function BrawlTouchControls({
  inputRef,
  hasBall,
  superCharge,
  ammo,
  onTriggerMath,
}: BrawlTouchControlsProps) {
  const moveZoneRef = useRef<HTMLDivElement | null>(null);
  const moveBaseRef = useRef<HTMLDivElement | null>(null);
  const moveKnobRef = useRef<HTMLDivElement | null>(null);
  const attackKnobRef = useRef<HTMLDivElement | null>(null);
  const superKnobRef = useRef<HTMLDivElement | null>(null);

  const movePtrRef = useRef<{ id: number | null; originX: number; originY: number }>({
    id: null,
    originX: 0,
    originY: 0,
  });

  const attackPtrRef = useRef<{
    id: number | null;
    originX: number;
    originY: number;
    dragged: boolean;
  }>({ id: null, originX: 0, originY: 0, dragged: false });

  const superPtrRef = useRef<{
    id: number | null;
    originX: number;
    originY: number;
    dragged: boolean;
  }>({ id: null, originX: 0, originY: 0, dragged: false });

  const superReady = superCharge >= 100;
  const superCircumference = 2 * Math.PI * 34;
  const superDashOffset = superCircumference * (1 - Math.min(100, superCharge) / 100);

  // Sync visual move knob with keyboard WASD/Arrow keys when touch stick isn't held
  useEffect(() => {
    let raf = 0;
    const syncKnob = () => {
      if (movePtrRef.current.id === null && moveKnobRef.current) {
        const inp = inputRef.current;
        const kx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
        const ky = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
        if (kx !== 0 || ky !== 0) {
          const len = Math.hypot(kx, ky) || 1;
          moveKnobRef.current.style.transform = `translate3d(${(kx / len) * 28}px, ${(ky / len) * 28}px, 0)`;
        } else {
          moveKnobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
        }
      }
      raf = window.requestAnimationFrame(syncKnob);
    };
    raf = window.requestAnimationFrame(syncKnob);
    return () => window.cancelAnimationFrame(raf);
  }, [inputRef]);

  // Reset stick visual transforms on unmount
  useEffect(() => {
    return () => {
      const inp = inputRef.current;
      inp.moveAxisX = 0;
      inp.moveAxisY = 0;
      inp.aimStickActive = false;
      inp.aimStickCanceled = false;
    };
  }, [inputRef]);

  const resetMoveStick = () => {
    movePtrRef.current.id = null;
    inputRef.current.moveAxisX = 0;
    inputRef.current.moveAxisY = 0;
    if (moveKnobRef.current) {
      moveKnobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
    if (moveBaseRef.current) {
      moveBaseRef.current.style.transform = 'translate3d(0px, 0px, 0)';
      moveBaseRef.current.style.opacity = '0.82';
    }
  };

  const handleMoveDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (movePtrRef.current.id !== null) return;
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    const baseEl = moveBaseRef.current;
    if (baseEl) {
      const rect = baseEl.getBoundingClientRect();
      const restCenterX = rect.left + rect.width / 2;
      const restCenterY = rect.top + rect.height / 2;

      // Floating Brawl Stars joystick: snap base toward touch point within comfortable range
      const shiftX = Math.max(-36, Math.min(110, e.clientX - restCenterX));
      const shiftY = Math.max(-110, Math.min(36, e.clientY - restCenterY));
      baseEl.style.transform = `translate3d(${shiftX}px, ${shiftY}px, 0)`;
      baseEl.style.opacity = '1';

      movePtrRef.current = {
        id: e.pointerId,
        originX: restCenterX + shiftX,
        originY: restCenterY + shiftY,
      };
    } else {
      movePtrRef.current = {
        id: e.pointerId,
        originX: e.clientX,
        originY: e.clientY,
      };
    }

    if (e.pointerType === 'touch') {
      inputRef.current.usePointerAim = false;
    }
    // Immediate tiny deflection if finger landed outside clamped base center
    const dx = e.clientX - movePtrRef.current.originX;
    const dy = e.clientY - movePtrRef.current.originY;
    const d = Math.hypot(dx, dy);
    if (d > 4) {
      const clamped = Math.min(MOVE_MAX_RADIUS, d);
      const nx = (dx / d) * (clamped / MOVE_MAX_RADIUS);
      const ny = (dy / d) * (clamped / MOVE_MAX_RADIUS);
      inputRef.current.moveAxisX = nx;
      inputRef.current.moveAxisY = ny;
      if (moveKnobRef.current) {
        moveKnobRef.current.style.transform = `translate3d(${nx * MOVE_MAX_RADIUS}px, ${ny * MOVE_MAX_RADIUS}px, 0)`;
      }
    }
  };

  const handleMoveMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (movePtrRef.current.id !== e.pointerId) return;
    e.stopPropagation();
    const dx = e.clientX - movePtrRef.current.originX;
    const dy = e.clientY - movePtrRef.current.originY;
    const d = Math.hypot(dx, dy);
    const clamped = Math.min(MOVE_MAX_RADIUS, d);
    const nx = d > 1 ? (dx / d) * (clamped / MOVE_MAX_RADIUS) : 0;
    const ny = d > 1 ? (dy / d) * (clamped / MOVE_MAX_RADIUS) : 0;

    inputRef.current.moveAxisX = nx;
    inputRef.current.moveAxisY = ny;
    if (moveKnobRef.current) {
      moveKnobRef.current.style.transform = `translate3d(${nx * MOVE_MAX_RADIUS}px, ${ny * MOVE_MAX_RADIUS}px, 0)`;
    }
  };

  const handleMoveUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (movePtrRef.current.id !== e.pointerId) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    resetMoveStick();
  };

  // ==================== RIGHT ATTACK / KICK STICK ====================
  const handleAttackDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (attackPtrRef.current.id !== null) return;
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    attackPtrRef.current = {
      id: e.pointerId,
      originX: rect.left + rect.width / 2,
      originY: rect.top + rect.height / 2,
      dragged: false,
    };
    if (e.pointerType === 'touch') {
      inputRef.current.usePointerAim = false;
    }
  };

  const handleAttackMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (attackPtrRef.current.id !== e.pointerId) return;
    e.stopPropagation();
    const dx = e.clientX - attackPtrRef.current.originX;
    const dy = e.clientY - attackPtrRef.current.originY;
    const d = Math.hypot(dx, dy);
    const clamped = Math.min(AIM_MAX_RADIUS, d);
    const kx = d > 1 ? (dx / d) * clamped : 0;
    const ky = d > 1 ? (dy / d) * clamped : 0;
    if (attackKnobRef.current) {
      attackKnobRef.current.style.transform = `translate3d(${kx}px, ${ky}px, 0)`;
    }

    if (d >= AIM_DRAG_THRESHOLD) {
      attackPtrRef.current.dragged = true;
      inputRef.current.aimStickActive = true;
      inputRef.current.aimStickIsSuper = false;
      inputRef.current.aimStickCanceled = false;
      inputRef.current.aimStickAngle = Math.atan2(dy, dx);
    } else if (attackPtrRef.current.dragged && d <= AIM_CANCEL_RADIUS) {
      inputRef.current.aimStickActive = true;
      inputRef.current.aimStickCanceled = true;
    }
  };

  const handleAttackUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (attackPtrRef.current.id !== e.pointerId) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const wasDragged = attackPtrRef.current.dragged;
    const wasCanceled = inputRef.current.aimStickCanceled;

    attackPtrRef.current.id = null;
    attackPtrRef.current.dragged = false;
    if (attackKnobRef.current) {
      attackKnobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }

    if (wasDragged) {
      if (!wasCanceled) {
        inputRef.current.fireJustPressed = true;
      }
      inputRef.current.aimStickActive = false;
      inputRef.current.aimStickCanceled = false;
    } else {
      // Quick Tap = Iconic Brawl Stars Auto-Aim Shoot / Goal Kick!
      inputRef.current.autoFireJustPressed = true;
    }
  };

  // ==================== RIGHT SUPER / AMC 8 STICK ====================
  const handleSuperDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (superPtrRef.current.id !== null) return;
    e.stopPropagation();
    e.preventDefault();
    if (!superReady) {
      onTriggerMath();
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    superPtrRef.current = {
      id: e.pointerId,
      originX: rect.left + rect.width / 2,
      originY: rect.top + rect.height / 2,
      dragged: false,
    };
    if (e.pointerType === 'touch') {
      inputRef.current.usePointerAim = false;
    }
  };

  const handleSuperMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (superPtrRef.current.id !== e.pointerId) return;
    e.stopPropagation();
    const dx = e.clientX - superPtrRef.current.originX;
    const dy = e.clientY - superPtrRef.current.originY;
    const d = Math.hypot(dx, dy);
    const clamped = Math.min(AIM_MAX_RADIUS, d);
    const kx = d > 1 ? (dx / d) * clamped : 0;
    const ky = d > 1 ? (dy / d) * clamped : 0;
    if (superKnobRef.current) {
      superKnobRef.current.style.transform = `translate3d(${kx}px, ${ky}px, 0)`;
    }

    if (d >= AIM_DRAG_THRESHOLD) {
      superPtrRef.current.dragged = true;
      inputRef.current.aimStickActive = true;
      inputRef.current.aimStickIsSuper = true;
      inputRef.current.aimStickCanceled = false;
      inputRef.current.aimStickAngle = Math.atan2(dy, dx);
    } else if (superPtrRef.current.dragged && d <= AIM_CANCEL_RADIUS) {
      inputRef.current.aimStickActive = true;
      inputRef.current.aimStickCanceled = true;
    }
  };

  const handleSuperUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (superPtrRef.current.id !== e.pointerId) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const wasDragged = superPtrRef.current.dragged;
    const wasCanceled = inputRef.current.aimStickCanceled;

    superPtrRef.current.id = null;
    superPtrRef.current.dragged = false;
    if (superKnobRef.current) {
      superKnobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }

    if (wasDragged) {
      if (!wasCanceled) {
        inputRef.current.superJustPressed = true;
      }
      inputRef.current.aimStickActive = false;
      inputRef.current.aimStickCanceled = false;
    } else {
      inputRef.current.autoSuperJustPressed = true;
    }
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-20 select-none">
      {/* LEFT HALF TOUCH MOVEMENT ZONE (Floating Brawl Stars Move Joystick) */}
      <div
        ref={moveZoneRef}
        data-testid="touch-move-zone"
        role="application"
        aria-label="Movement joystick — drag to move"
        onPointerDown={handleMoveDown}
        onPointerMove={handleMoveMove}
        onPointerUp={handleMoveUp}
        onPointerCancel={handleMoveUp}
        className="pointer-events-auto absolute bottom-0 left-0 h-[52%] w-[40%] touch-none"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div
          ref={moveBaseRef}
          data-testid="touch-move-stick"
          className="absolute bottom-6 left-6 flex h-[124px] w-[124px] items-center justify-center rounded-full border-4 border-sky-400/60 bg-[#0A1826]/65 shadow-[0_6px_24px_rgba(0,0,0,0.55)] transition-opacity sm:bottom-8 sm:left-8"
          style={{ opacity: 0.82 }}
        >
          {/* Subtle 4-way directional ticks */}
          <span className="pointer-events-none absolute top-2.5 h-1.5 w-1.5 rounded-full bg-sky-300/70" />
          <span className="pointer-events-none absolute bottom-2.5 h-1.5 w-1.5 rounded-full bg-sky-300/70" />
          <span className="pointer-events-none absolute left-2.5 h-1.5 w-1.5 rounded-full bg-sky-300/70" />
          <span className="pointer-events-none absolute right-2.5 h-1.5 w-1.5 rounded-full bg-sky-300/70" />

          {/* Draggable Blue Thumb Knob */}
          <div
            ref={moveKnobRef}
            className="pointer-events-none flex h-[56px] w-[56px] items-center justify-center rounded-full border-[3px] border-[#090D12] bg-sky-400 shadow-[0_4px_0_#0369A1]"
          >
            <span className="font-display text-xs font-bold tracking-wider text-slate-950">
              MOVE
            </span>
          </div>
        </div>
      </div>

      {/* BOTTOM-RIGHT BRAWL STARS ACTION STICKS (Super + Attack/Kick) */}
      <div
        className="pointer-events-none absolute right-5 bottom-5 flex items-end gap-4 sm:right-8 sm:bottom-7"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {/* Golden Super / AMC 8 Stick */}
        <div
          data-testid="touch-super-stick"
          role="button"
          tabIndex={-1}
          aria-label={
            superReady
              ? 'Super ready — tap for auto-aim Super or drag to aim'
              : `Super ${superCharge}% — tap to solve AMC 8 and unlock 100% Super`
          }
          onPointerDown={handleSuperDown}
          onPointerMove={handleSuperMove}
          onPointerUp={handleSuperUp}
          onPointerCancel={handleSuperUp}
          className={`pointer-events-auto relative mb-8 flex h-[84px] w-[84px] cursor-pointer items-center justify-center rounded-full border-4 touch-none shadow-[0_6px_20px_rgba(0,0,0,0.55)] ${
            superReady
              ? 'border-amber-300 bg-[#2E1E05]/85'
              : superCharge >= PASSIVE_SUPER_CAP
                ? 'border-sky-400/80 bg-[#0B1E30]/85'
                : 'border-slate-600/80 bg-[#0E1822]/85'
          }`}
        >
          <svg className="pointer-events-none absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 80 80">
            <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(15,23,42,0.75)" strokeWidth="6" />
            <circle
              cx="40"
              cy="40"
              r="34"
              fill="none"
              stroke={superReady ? '#FACC15' : '#38BDF8'}
              strokeWidth="6"
              strokeDasharray={superCircumference}
              strokeDashoffset={superDashOffset}
              strokeLinecap="round"
            />
          </svg>
          <div
            ref={superKnobRef}
            className={`pointer-events-none flex h-[56px] w-[56px] flex-col items-center justify-center rounded-full border-[3px] border-[#090D12] ${
              superReady
                ? 'bg-amber-400 text-slate-950 shadow-[0_3px_0_#92400E]'
                : 'bg-[#132333] text-slate-100'
            }`}
          >
            {superReady ? (
              <>
                <Zap className="h-5 w-5 fill-current" aria-hidden="true" />
                <span className="font-display text-[11px] font-bold leading-none">SUPER</span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span className="font-mono text-xs font-bold leading-none text-white tabular-nums">
                  {superCharge}%
                </span>
                <span className="font-display text-[9px] font-bold leading-none text-amber-300">
                  AMC 8
                </span>
              </>
            )}
          </div>
        </div>

        {/* Red Primary Attack / Soccer Kick Stick */}
        <div
          data-testid="touch-attack-stick"
          role="button"
          tabIndex={-1}
          aria-label={
            hasBall
              ? 'Kick soccer ball — tap for auto-aim goal kick or drag to aim'
              : 'Shoot — tap for auto-aim or drag to aim'
          }
          onPointerDown={handleAttackDown}
          onPointerMove={handleAttackMove}
          onPointerUp={handleAttackUp}
          onPointerCancel={handleAttackUp}
          className={`pointer-events-auto relative flex h-[108px] w-[108px] cursor-pointer items-center justify-center rounded-full border-4 touch-none shadow-[0_6px_24px_rgba(0,0,0,0.58)] ${
            hasBall
              ? 'border-amber-300 bg-[#2C1E05]/80'
              : ammo >= 1
                ? 'border-rose-400/85 bg-[#2B0C14]/80'
                : 'border-slate-600/75 bg-[#0E1822]/75'
          }`}
        >
          <div
            ref={attackKnobRef}
            className={`pointer-events-none flex h-[66px] w-[66px] flex-col items-center justify-center rounded-full border-[3px] border-[#090D12] ${
              hasBall
                ? 'bg-amber-400 text-slate-950 shadow-[0_4px_0_#92400E]'
                : ammo >= 1
                  ? 'bg-rose-500 text-white shadow-[0_4px_0_#9F1239]'
                  : 'bg-slate-600 text-slate-200'
            }`}
          >
            <Crosshair className="h-5 w-5" aria-hidden="true" />
            <span className="mt-0.5 font-display text-sm font-bold leading-none tracking-wide">
              {hasBall ? 'KICK' : 'SHOOT'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
