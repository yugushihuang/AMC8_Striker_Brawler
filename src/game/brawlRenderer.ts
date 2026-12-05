import { findAutoAimTarget } from './brawlPhysics';
import {
  Actor,
  ArenaObstacle,
  ArenaPickup,
  BLUE_SAFE_X,
  BRAWLERS,
  BrawlWorld,
  HEIST_SAFE_RADIUS,
  InputState,
  RED_SAFE_X,
} from './brawlTypes';

export interface ViewportTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export function computeViewportTransform(
  canvasCssWidth: number,
  canvasCssHeight: number,
  worldWidth: number,
  worldHeight: number
): ViewportTransform {
  const padX = 28;
  const padY = 28;
  const availW = Math.max(100, canvasCssWidth - padX * 2);
  const availH = Math.max(100, canvasCssHeight - padY * 2);
  const scale = Math.min(availW / worldWidth, availH / worldHeight);
  const offsetX = (canvasCssWidth - worldWidth * scale) / 2;
  const offsetY = (canvasCssHeight - worldHeight * scale) / 2;
  return { scale, offsetX, offsetY };
}

export function screenToWorldPoint(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  worldWidth: number,
  worldHeight: number
): { x: number; y: number } {
  const tx = computeViewportTransform(rect.width, rect.height, worldWidth, worldHeight);
  const localX = clientX - rect.left;
  const localY = clientY - rect.top;
  return {
    x: (localX - tx.offsetX) / tx.scale,
    y: (localY - tx.offsetY) / tx.scale,
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

let cachedPitchCanvas: HTMLCanvasElement | null = null;
let cachedPitchKey = '';

function drawPitchUncached(ctx: CanvasRenderingContext2D, world: BrawlWorld): void {
  const { width, height, goalTop, goalBottom, goalDepth, mode } = world;
  const goalH = goalBottom - goalTop;

  // Stadium outer apron
  ctx.fillStyle = '#0D1720';
  drawRoundedRect(ctx, -36, -36, width + 72, height + 72, 28);
  ctx.fill();
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Turf palette adapted per Brawl Stars mode
  const stripeColors: [string, string] =
    mode === 'gem_grab'
      ? ['#1E3A5F', '#193252']
      : mode === 'bounty'
        ? ['#1D2B53', '#162243']
        : mode === 'showdown'
          ? ['#226B4A', '#1B5B3E']
          : mode === 'heist'
            ? ['#3D281E', '#332018']
            : mode === 'boss_fight'
              ? ['#273244', '#202A3A']
              : ['#1B8250', '#167346'];

  ctx.save();
  drawRoundedRect(ctx, 12, 12, width - 24, height - 24, 18);
  ctx.clip();

  const stripeCount = 14;
  const stripeW = width / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? stripeColors[0] : stripeColors[1];
    ctx.fillRect(i * stripeW, 0, stripeW + 1, height);
  }

  // Subtle floodlight radial glow at center pitch
  const glow = ctx.createRadialGradient(
    width / 2,
    height / 2,
    40,
    width / 2,
    height / 2,
    width * 0.55
  );
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0.24)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Chalk pitch lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, width - 40, height - 40);
  ctx.beginPath();
  ctx.moveTo(width / 2, 20);
  ctx.lineTo(width / 2, height - 20);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(width / 2, height / 2, 92, 0, Math.PI * 2);
  ctx.stroke();

  if (mode === 'brawl_ball') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeRect(20, goalTop - 55, 195, goalH + 110);
    ctx.strokeRect(width - 215, goalTop - 55, 195, goalH + 110);

    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.fillRect(20, goalTop, 28, goalH);
    ctx.fillStyle = 'rgba(251, 113, 133, 0.14)';
    ctx.fillRect(width - 48, goalTop, 28, goalH);
  } else if (mode === 'gem_grab') {
    // Center Star Gem Mine platform ring
    ctx.fillStyle = 'rgba(168, 85, 247, 0.2)';
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#2E1065';
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E9D5FF';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else if (mode === 'bounty') {
    // Golden center star arena ring
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  } else if (mode === 'heist') {
    // Vault siege platforms at both goal ends
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.beginPath();
    ctx.arc(BLUE_SAFE_X, height / 2, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = 'rgba(251, 146, 60, 0.16)';
    ctx.beginPath();
    ctx.arc(RED_SAFE_X, height / 2, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.55)';
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (mode === 'boss_fight') {
    // Hazard stripes on Boss Fight arena floor
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.28)';
    ctx.lineWidth = 4;
    ctx.strokeRect(width - 360, height / 2 - 140, 260, 280);
  }
  ctx.restore();

  // Stadium perimeter walls
  ctx.strokeStyle = mode === 'boss_fight' ? '#475569' : '#334155';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mode === 'brawl_ball') {
    ctx.moveTo(16, 16);
    ctx.lineTo(width - 16, 16);
    ctx.moveTo(16, height - 16);
    ctx.lineTo(width - 16, height - 16);
    ctx.moveTo(16, 16);
    ctx.lineTo(16, goalTop);
    ctx.moveTo(16, goalBottom);
    ctx.lineTo(16, height - 16);
    ctx.moveTo(width - 16, 16);
    ctx.lineTo(width - 16, goalTop);
    ctx.moveTo(width - 16, goalBottom);
    ctx.lineTo(width - 16, height - 16);
  } else {
    ctx.rect(16, 16, width - 32, height - 32);
  }
  ctx.stroke();

  if (mode === 'brawl_ball') {
    const drawGoalNet = (x: number, teamColor: string, isLeft: boolean) => {
      ctx.save();
      ctx.fillStyle = isLeft ? 'rgba(14, 165, 233, 0.2)' : 'rgba(244, 63, 94, 0.22)';
      ctx.fillRect(x, goalTop, goalDepth, goalH);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 1.5;
      for (let gx = x + 12; gx < x + goalDepth; gx += 14) {
        ctx.beginPath();
        ctx.moveTo(gx, goalTop);
        ctx.lineTo(gx, goalBottom);
        ctx.stroke();
      }
      for (let gy = goalTop + 16; gy < goalBottom; gy += 18) {
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.lineTo(x + goalDepth, gy);
        ctx.stroke();
      }

      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 6;
      ctx.strokeRect(x, goalTop, goalDepth, goalH);

      const postX = isLeft ? x + goalDepth : x;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 3;
      [goalTop, goalBottom].forEach((py) => {
        ctx.beginPath();
        ctx.arc(postX, py, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
    };

    drawGoalNet(16 - goalDepth, '#38BDF8', true);
    drawGoalNet(width - 16, '#FB7185', false);
  }
}

function drawPitch(ctx: CanvasRenderingContext2D, world: BrawlWorld): void {
  const pad = 76;
  const key = `${world.mode}:${world.width}x${world.height}:${world.goalTop}-${world.goalBottom}`;
  if (typeof document !== 'undefined') {
    if (!cachedPitchCanvas || cachedPitchKey !== key) {
      const off = document.createElement('canvas');
      off.width = world.width + pad * 2;
      off.height = world.height + pad * 2;
      const offCtx = off.getContext('2d');
      if (offCtx) {
        offCtx.translate(pad, pad);
        drawPitchUncached(offCtx, world);
        cachedPitchCanvas = off;
        cachedPitchKey = key;
      }
    }
    if (cachedPitchCanvas) {
      ctx.drawImage(cachedPitchCanvas, -pad, -pad);
      return;
    }
  }
  drawPitchUncached(ctx, world);
}

function drawSolidObstacle(ctx: CanvasRenderingContext2D, obs: ArenaObstacle): void {
  if (obs.destroyed) return;
  const depth = 12;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  drawRoundedRect(ctx, obs.x + 5, obs.y + 8, obs.w, obs.h, 8);
  ctx.fill();

  if (obs.kind === 'crate') {
    ctx.fillStyle = '#92400E';
    drawRoundedRect(ctx, obs.x, obs.y + 4, obs.w, obs.h, 8);
    ctx.fill();

    ctx.fillStyle = obs.maxHp ? '#15803D' : '#D97706';
    drawRoundedRect(ctx, obs.x, obs.y - depth + 8, obs.w, obs.h - 4, 8);
    ctx.fill();
    ctx.strokeStyle = obs.maxHp ? '#052E16' : '#451A03';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.strokeStyle = obs.maxHp ? '#86EFAC' : '#FCD34D';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(obs.x + 8, obs.y - depth + 16);
    ctx.lineTo(obs.x + obs.w - 8, obs.y + obs.h - depth - 4);
    ctx.moveTo(obs.x + obs.w - 8, obs.y - depth + 16);
    ctx.lineTo(obs.x + 8, obs.y + obs.h - depth - 4);
    ctx.stroke();

    // Showdown Power-Cube Crate HP bar
    if (obs.maxHp && obs.hp < obs.maxHp) {
      const frac = clamp(obs.hp / obs.maxHp, 0, 1);
      ctx.fillStyle = '#090D12';
      drawRoundedRect(ctx, obs.x + 4, obs.y - 16, obs.w - 8, 7, 3);
      ctx.fill();
      ctx.fillStyle = '#4ADE80';
      drawRoundedRect(ctx, obs.x + 5, obs.y - 15, (obs.w - 10) * frac, 5, 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#1E293B';
    drawRoundedRect(ctx, obs.x, obs.y + 4, obs.w, obs.h, 10);
    ctx.fill();

    ctx.fillStyle = '#475569';
    drawRoundedRect(ctx, obs.x, obs.y - depth + 8, obs.w, obs.h - 4, 10);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    drawRoundedRect(ctx, obs.x + 5, obs.y - depth + 12, obs.w - 10, 8, 4);
    ctx.fill();
  }
}

function drawBush(ctx: CanvasRenderingContext2D, obs: ArenaObstacle, player: Actor | undefined): void {
  const playerInside =
    player &&
    player.alive &&
    player.x > obs.x - 14 &&
    player.x < obs.x + obs.w + 14 &&
    player.y > obs.y - 14 &&
    player.y < obs.y + obs.h + 14;

  ctx.save();
  ctx.globalAlpha = playerInside ? 0.52 : 0.92;
  ctx.fillStyle = '#065F46';
  drawRoundedRect(ctx, obs.x, obs.y, obs.w, obs.h, 16);
  ctx.fill();
  ctx.strokeStyle = '#022C22';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#10B981';
  const cols = Math.max(2, Math.floor(obs.w / 32));
  const rows = Math.max(2, Math.floor(obs.h / 30));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tx = obs.x + ((c + 0.5) / cols) * obs.w;
      const ty = obs.y + ((r + 0.5) / rows) * obs.h;
      ctx.beginPath();
      ctx.arc(tx, ty, 13, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPickups(ctx: CanvasRenderingContext2D, pickups: ArenaPickup[]): void {
  for (const pk of pickups) {
    if (!pk.active) continue;
    const scale = 1 + Math.sin(pk.pulse) * 0.1;
    ctx.save();
    ctx.translate(pk.x, pk.y);
    ctx.scale(scale, scale);

    if (pk.kind === 'gem') {
      // Faceted purple Brawl Stars Trophy Gem
      ctx.fillStyle = '#A855F7';
      ctx.strokeStyle = '#3B0764';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(13, -4);
      ctx.lineTo(8, 13);
      ctx.lineTo(-8, 13);
      ctx.lineTo(-13, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F3E8FF';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(5, -3);
      ctx.lineTo(0, 4);
      ctx.lineTo(-5, -3);
      ctx.closePath();
      ctx.fill();
    } else if (pk.kind === 'bounty_star') {
      // Midfield Golden Tiebreaker Star (+2★)
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#082F49';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 17 : 8;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Glowing green Showdown Power Cube
      ctx.fillStyle = '#22C55E';
      ctx.strokeStyle = '#052E16';
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, -12, -12, 24, 24, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#DCFCE7';
      ctx.beginPath();
      ctx.moveTo(2, -7);
      ctx.lineTo(-5, 1);
      ctx.lineTo(0, 1);
      ctx.lineTo(-2, 7);
      ctx.lineTo(5, -1);
      ctx.lineTo(0, -1);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawHeistSafes(ctx: CanvasRenderingContext2D, world: BrawlWorld): void {
  if (world.mode !== 'heist') return;
  const cy = world.height / 2;
  const safes: Array<{ x: number; hp: number; team: 'blue' | 'red'; label: string }> = [
    { x: BLUE_SAFE_X, hp: world.blueSafeHp, team: 'blue', label: 'BLUE SAFE' },
    { x: RED_SAFE_X, hp: world.redSafeHp, team: 'red', label: 'RED SAFE' },
  ];

  for (const s of safes) {
    const pct = clamp(s.hp / world.safeMaxHp, 0, 1);
    const pctNum = Math.round(pct * 100);
    const r = HEIST_SAFE_RADIUS;

    ctx.save();
    ctx.translate(s.x, cy);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    drawRoundedRect(ctx, -r + 4, -r + 8, r * 2, r * 2, 14);
    ctx.fill();

    // Armored vault body
    ctx.fillStyle = s.team === 'blue' ? '#0C4A6E' : '#7C2D12';
    ctx.strokeStyle = s.team === 'blue' ? '#38BDF8' : '#FB923C';
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, -r, -r, r * 2, r * 2, 14);
    ctx.fill();
    ctx.stroke();

    // Inner steel vault door
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, -r + 10, -r + 10, (r - 10) * 2, (r - 10) * 2, 9);
    ctx.fill();
    ctx.stroke();

    // Gold vault lock wheel
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.stroke();
    }
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    // Safe HP bar + label above vault
    const barW = 94;
    const barY = -r - 22;
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#090D12';
    ctx.strokeText(`${s.label} ${pctNum}%`, 0, barY - 6);
    ctx.fillStyle = s.team === 'blue' ? '#7DD3FC' : '#FDBA74';
    ctx.fillText(`${s.label} ${pctNum}%`, 0, barY - 6);

    ctx.fillStyle = '#090D12';
    drawRoundedRect(ctx, -barW / 2 - 1, barY - 1, barW + 2, 11, 4);
    ctx.fill();
    ctx.fillStyle = s.team === 'blue' ? '#38BDF8' : '#F97316';
    drawRoundedRect(ctx, -barW / 2, barY, barW * pct, 9, 3);
    ctx.fill();

    ctx.restore();
  }
}

function drawStarDrop(ctx: CanvasRenderingContext2D, world: BrawlWorld): void {
  const sd = world.starDrop;
  if (!sd.active) return;

  const pulseScale = 1 + Math.sin(sd.pulse) * 0.12;

  ctx.save();
  ctx.translate(sd.x, sd.y);

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, sd.radius + 8 + Math.sin(sd.pulse) * 5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.scale(pulseScale, pulseScale);

  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#451A03';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? sd.radius : sd.radius * 0.48;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.scale(1 / pulseScale, 1 / pulseScale);
  ctx.font = '700 12px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#0F172A';
  const label =
    world.mode === 'gem_grab'
      ? 'AMC 8 +3 GEMS'
      : world.mode === 'bounty'
        ? 'AMC 8 +3★'
        : world.mode === 'showdown'
          ? 'AMC 8 +3 CUBES'
          : world.mode === 'heist'
            ? 'AMC 8 BARRAGE'
            : world.mode === 'boss_fight'
              ? 'AMC 8 STRIKE'
              : 'AMC 8 STAR';
  ctx.strokeText(label, 0, sd.radius + 20);
  ctx.fillStyle = '#FEF08A';
  ctx.fillText(label, 0, sd.radius + 20);

  ctx.restore();
}

function drawShowdownStorm(ctx: CanvasRenderingContext2D, world: BrawlWorld): void {
  if (world.mode !== 'showdown' || world.stormInset <= 1) return;
  const insetX = world.stormInset;
  const insetY = world.stormInset * 0.65;
  const { width, height } = world;

  ctx.save();
  ctx.fillStyle = 'rgba(16, 185, 129, 0.34)';
  // Top, bottom, left, right storm bands
  ctx.fillRect(0, 0, width, insetY);
  ctx.fillRect(0, height - insetY, width, insetY);
  ctx.fillRect(0, insetY, insetX, height - insetY * 2);
  ctx.fillRect(width - insetX, insetY, insetX, height - insetY * 2);

  // Glowing hazard safe-zone perimeter
  ctx.strokeStyle = '#4ADE80';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.strokeRect(insetX, insetY, width - insetX * 2, height - insetY * 2);
  ctx.setLineDash([]);
  ctx.restore();
}

function drawPlayerAimReticle(ctx: CanvasRenderingContext2D, world: BrawlWorld, player: Actor, input: InputState): void {
  if (world.phase !== 'playing' || !player.alive) return;
  const hasBall = world.mode === 'brawl_ball' && world.ball.ownerId === player.id;
  const superReady = player.superCharge >= 100;
  const spec = BRAWLERS[player.brawlerId];

  // Auto-aim target lock indicator so iPad/touch players see exactly who Tap-to-Shoot/Kick hits
  const autoTarget = findAutoAimTarget(world, player);
  if (autoTarget && !input.aimStickActive) {
    const pulse = 1 + Math.sin(world.elapsedTime * 7) * 0.1;
    ctx.save();
    ctx.translate(autoTarget.x, autoTarget.y);
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = autoTarget.kind === 'goal' ? 'rgba(250, 204, 21, 0.85)' : 'rgba(251, 113, 133, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, autoTarget.kind === 'goal' ? 30 : 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Only draw full aim cone when using mouse pointer aim OR dragging a touch aim stick
  const showFullLane = input.aimStickActive || input.usePointerAim;
  const angle = input.aimStickActive
    ? input.aimStickAngle
    : input.usePointerAim
      ? Math.atan2(input.mouseWorldY - player.y, input.mouseWorldX - player.x)
      : player.angle;

  const isSuperAim = input.aimStickActive ? input.aimStickIsSuper : hasBall && superReady;
  const canceled = input.aimStickActive && input.aimStickCanceled;
  const guideLen = showFullLane
    ? hasBall
      ? isSuperAim
        ? 360
        : 270
      : Math.min(spec.range, 310)
    : 64;

  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(angle);

  if (showFullLane) {
    ctx.fillStyle = canceled
      ? 'rgba(148, 163, 184, 0.16)'
      : isSuperAim
        ? 'rgba(251, 191, 36, 0.30)'
        : hasBall
          ? 'rgba(248, 250, 252, 0.25)'
          : input.aimStickActive
            ? 'rgba(244, 63, 94, 0.24)'
            : 'rgba(56, 189, 248, 0.18)';
    ctx.strokeStyle = canceled
      ? 'rgba(148, 163, 184, 0.55)'
      : isSuperAim
        ? 'rgba(251, 191, 36, 0.88)'
        : hasBall
          ? 'rgba(248, 250, 252, 0.72)'
          : input.aimStickActive
            ? 'rgba(251, 113, 133, 0.85)'
            : 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 2.5;

    const laneW = hasBall ? 26 : spec.projectileCount > 1 ? 66 : 22;
    ctx.beginPath();
    ctx.moveTo(player.radius + 6, -10);
    ctx.lineTo(guideLen, -laneW / 2);
    ctx.lineTo(guideLen + 14, 0);
    ctx.lineTo(guideLen, laneW / 2);
    ctx.lineTo(player.radius + 6, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Crisp forward facing chevron in touch walk mode
    ctx.fillStyle = hasBall ? '#FACC15' : '#38BDF8';
    ctx.strokeStyle = '#090D12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(player.radius + 22, 0);
    ctx.lineTo(player.radius + 9, -8);
    ctx.lineTo(player.radius + 12, 0);
    ctx.lineTo(player.radius + 9, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  // Helpful subtle objective arrow pointing to soccer ball or active AMC 8 Star Drop
  const objPt =
    world.mode === 'brawl_ball' && world.ball.ownerId !== player.id
      ? { x: world.ball.x, y: world.ball.y, color: '#FFFFFF' }
      : world.starDrop.active
        ? { x: world.starDrop.x, y: world.starDrop.y, color: '#FACC15' }
        : null;
  if (objPt) {
    const dist = Math.hypot(objPt.x - player.x, objPt.y - player.y);
    if (dist > 220) {
      const objAng = Math.atan2(objPt.y - player.y, objPt.x - player.x);
      ctx.save();
      ctx.translate(player.x + Math.cos(objAng) * (player.radius + 26), player.y + Math.sin(objAng) * (player.radius + 26));
      ctx.rotate(objAng);
      ctx.fillStyle = objPt.color;
      ctx.strokeStyle = '#090D12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-4, -5);
      ctx.lineTo(-4, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawActorTelegraph(ctx: CanvasRenderingContext2D, actor: Actor): void {
  if (!actor.alive || actor.telegraphTimer <= 0 || actor.telegraphKind === 'none') return;
  const progress = 1 - actor.telegraphTimer / Math.max(0.01, actor.telegraphDuration);

  ctx.save();
  ctx.translate(actor.x, actor.y);
  ctx.rotate(actor.telegraphAngle);

  if (actor.telegraphKind === 'charge') {
    const len = actor.isBoss ? 320 : 235;
    const halfW = actor.isBoss ? 34 : 18;
    ctx.fillStyle = `rgba(245, 158, 11, ${0.18 + progress * 0.25})`;
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.rect(actor.radius, -halfW, len, halfW * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (actor.telegraphKind === 'boss_fan') {
    ctx.fillStyle = `rgba(244, 63, 94, ${0.14 + progress * 0.24})`;
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 380, -0.52, 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    const len = 320;
    ctx.strokeStyle = `rgba(251, 113, 133, ${0.4 + progress * 0.55})`;
    ctx.lineWidth = 2 + progress * 2;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(actor.radius + 6, 0);
    ctx.lineTo(len, 0);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

function drawActor(ctx: CanvasRenderingContext2D, world: BrawlWorld, actor: Actor): void {
  if (!actor.alive) {
    if (actor.koTimer <= 0) return;
    const alpha = clamp(actor.koTimer / 0.45, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(actor.x, actor.y);
    ctx.rotate((1 - alpha) * 1.4);
    ctx.fillStyle = actor.team === 'blue' ? '#38BDF8' : '#FB7185';
    ctx.beginPath();
    ctx.arc(0, 0, actor.radius * (0.7 + alpha * 0.3), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const player = world.actors.find((a) => a.isPlayer);
  if (actor.team === 'red' && actor.inBush && world.ball.ownerId !== actor.id && player && !actor.isBoss) {
    const d = Math.hypot(player.x - actor.x, player.y - actor.y);
    if (d > 165) return;
  }

  const spec = BRAWLERS[actor.brawlerId];
  const bob = Math.sin(actor.stridePhase) * 2.5;
  const teamRingColor = actor.isBoss
    ? '#F43F5E'
    : actor.isPlayer
      ? '#38BDF8'
      : actor.team === 'blue'
        ? '#38BDF8'
        : '#FB7185';
  const bodyColor = actor.isBoss
    ? world.bossPhase >= 3
      ? '#DC2626'
      : '#BE123C'
    : actor.team === 'blue'
      ? spec.accentColor
      : '#F43F5E';
  const darkTrim = actor.isBoss ? '#4C0519' : actor.team === 'blue' ? spec.secondaryColor : '#9F1239';

  ctx.save();
  ctx.translate(actor.x, actor.y);
  if (actor.inBush) ctx.globalAlpha = 0.65;

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(0, actor.radius * 0.65, actor.radius * 0.95, actor.radius * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();

  // Team ring / Super ring (with pulsing golden Brawl Stars player ring so Jeremy stands out immediately!)
  if (actor.isPlayer) {
    const pulseR = actor.radius + 8 + Math.sin(world.elapsedTime * 6) * 1.8;
    ctx.strokeStyle = actor.superCharge >= 100 ? '#FACC15' : '#38BDF8';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, 2, pulseR, 0, Math.PI * 2);
    ctx.stroke();

    // Soft bright under-glow so player is instantly distinguishable from AI teammates
    ctx.fillStyle = actor.superCharge >= 100 ? 'rgba(250, 204, 21, 0.18)' : 'rgba(56, 189, 248, 0.18)';
    ctx.beginPath();
    ctx.arc(0, 2, pulseR, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = teamRingColor;
    ctx.lineWidth = actor.isBoss ? 4.5 : 3;
    ctx.beginPath();
    ctx.arc(0, 2, actor.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (actor.hyperchargeTimer > 0) {
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 2, actor.radius + 13, world.elapsedTime * 5, world.elapsedTime * 5 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (actor.stunTimer > 0) {
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, actor.radius + 14, -world.elapsedTime * 8, -world.elapsedTime * 8 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (actor.invulnTimer > 0) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, actor.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Body
  ctx.save();
  ctx.translate(0, bob);
  ctx.scale(actor.squashX, actor.squashY);
  ctx.rotate(actor.angle);

  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#090D12';
  ctx.lineWidth = 3;
  if (actor.isBoss) {
    drawRoundedRect(ctx, 18, -24, 34, 16, 5);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 18, 8, 34, 16, 5);
  } else if (actor.brawlerId === 'keeper') {
    drawRoundedRect(ctx, 8, -11, 24, 22, 6);
  } else if (actor.brawlerId === 'blitz') {
    drawRoundedRect(ctx, 10, -14, 18, 8, 3);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 10, 6, 18, 8, 3);
  } else {
    drawRoundedRect(ctx, 10, -7, 22, 14, 5);
  }
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = actor.hitFlash > 0 ? '#FFFFFF' : bodyColor;
  ctx.strokeStyle = actor.isPlayer ? '#FEF08A' : '#090D12';
  ctx.lineWidth = actor.isBoss ? 4.5 : 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, actor.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = actor.hitFlash > 0 ? '#FFFFFF' : darkTrim;
  ctx.beginPath();
  ctx.arc(-3, 0, actor.radius * 0.56, 0, Math.PI * 2);
  ctx.fill();

  // Visor / eyes
  ctx.fillStyle = actor.isBoss ? '#FACC15' : '#F8FAFC';
  if (actor.isBoss) {
    drawRoundedRect(ctx, actor.radius * 0.25, -14, 14, 28, 4);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(actor.radius * 0.42, -5, 3.2, 0, Math.PI * 2);
    ctx.arc(actor.radius * 0.42, 5, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Crisp upright jersey number (#19) on Jeremy's player brawler!
  if (actor.isPlayer) {
    ctx.font = '700 13px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#090D12';
    ctx.strokeText(`${world.playerNum}`, 0, bob + 1);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`${world.playerNum}`, 0, bob + 1);
    ctx.textBaseline = 'alphabetic';
  }

  // Overhead Nameplate + HP Bar + Mode Badges
  const barW = actor.isBoss ? 92 : 54;
  const barY = -actor.radius - 22;

  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#090D12';
  const badgeSuffix =
    actor.gemsHeld > 0
      ? ` ◆${actor.gemsHeld}`
      : actor.powerCubes > 0
        ? ` ⚡${actor.powerCubes}`
        : world.mode === 'bounty'
          ? ` ★${actor.bountyStars}`
          : '';
  const displayName = `${actor.name}${badgeSuffix}`;
  ctx.strokeText(displayName, 0, barY - 6);
  ctx.fillStyle = actor.isPlayer
    ? '#FDE047'
    : actor.isBoss
      ? '#FDA4AF'
      : actor.team === 'blue'
        ? '#BAE6FD'
        : '#FECDD3';
  ctx.fillText(displayName, 0, barY - 6);

  ctx.fillStyle = '#090D12';
  drawRoundedRect(ctx, -barW / 2 - 1, barY - 1, barW + 2, 9, 4);
  ctx.fill();

  const ghostFrac = clamp(actor.ghostHp / actor.maxHp, 0, 1);
  ctx.fillStyle = '#F8FAFC';
  drawRoundedRect(ctx, -barW / 2, barY, barW * ghostFrac, 7, 3);
  ctx.fill();

  const hpFrac = clamp(actor.hp / actor.maxHp, 0, 1);
  ctx.fillStyle = actor.team === 'blue' ? '#10B981' : '#F43F5E';
  drawRoundedRect(ctx, -barW / 2, barY, barW * hpFrac, 7, 3);
  ctx.fill();

  if (actor.isPlayer) {
    const slotW = (barW - 4) / 3;
    const ammoY = barY + 10;
    for (let i = 0; i < 3; i++) {
      const sx = -barW / 2 + i * (slotW + 2);
      const fill = clamp(actor.ammo - i, 0, 1);
      ctx.fillStyle = '#090D12';
      drawRoundedRect(ctx, sx, ammoY, slotW, 5, 2);
      ctx.fill();
      if (fill > 0) {
        ctx.fillStyle = fill >= 1 ? '#F59E0B' : '#94A3B8';
        drawRoundedRect(ctx, sx, ammoY, slotW * fill, 5, 2);
        ctx.fill();
      }
    }
  }

  ctx.restore();
}

function drawBall(ctx: CanvasRenderingContext2D, world: BrawlWorld): void {
  if (world.mode !== 'brawl_ball') return;
  const b = world.ball;
  ctx.save();
  ctx.translate(b.x, b.y);

  if (b.isSuperShot) {
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, b.radius + 16);
    aura.addColorStop(0, 'rgba(253, 224, 71, 0.95)');
    aura.addColorStop(0.6, 'rgba(245, 158, 11, 0.55)');
    aura.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, b.radius + 16, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(2, b.radius * 0.72, b.radius * 0.92, b.radius * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(b.spinAngle);
  ctx.fillStyle = b.isSuperShot ? '#FEF08A' : '#FFFFFF';
  ctx.strokeStyle = '#090D12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * (b.radius - 3), Math.sin(a) * (b.radius - 3), 3.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawProjectiles(ctx: CanvasRenderingContext2D, world: BrawlWorld): void {
  for (const p of world.projectiles) {
    if (!p.active) continue;
    // Glowing comet motion trail
    const trailX = p.x - p.vx * 0.045;
    const trailY = p.y - p.vy * 0.045;
    ctx.save();
    ctx.strokeStyle = p.color;
    ctx.globalAlpha = p.isSuper ? 0.65 : 0.42;
    ctx.lineWidth = p.radius * (p.isSuper ? 1.55 : 1.15);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(trailX, trailY);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.strokeStyle = '#090D12';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-p.radius * 0.25, -p.radius * 0.25, p.radius * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawParticlesAndTexts(ctx: CanvasRenderingContext2D, world: BrawlWorld): void {
  for (const p of world.particles) {
    if (!p.active) continue;
    const alpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'ring') {
      const progress = 1 - alpha;
      const curR = Math.max(8, p.size * (0.28 + progress * 0.72));
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(2, 6 * alpha);
      ctx.beginPath();
      ctx.arc(p.x, p.y, curR, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  for (const ft of world.floatingTexts) {
    if (!ft.active) continue;
    const alpha = clamp(ft.life / ft.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 16px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#090D12';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
}

export function renderBrawlWorld(
  ctx: CanvasRenderingContext2D,
  cssWidth: number,
  cssHeight: number,
  world: BrawlWorld,
  input: InputState
): void {
  ctx.fillStyle = '#081018';
  ctx.fillRect(0, 0, cssWidth, cssHeight);

  const tx = computeViewportTransform(cssWidth, cssHeight, world.width, world.height);
  const shakeMag = world.shakeTrauma * world.shakeTrauma * 14;
  const shakeX = shakeMag > 0.2 ? (Math.random() * 2 - 1) * shakeMag : 0;
  const shakeY = shakeMag > 0.2 ? (Math.random() * 2 - 1) * shakeMag : 0;

  ctx.save();
  ctx.translate(tx.offsetX + shakeX, tx.offsetY + shakeY);
  ctx.scale(tx.scale, tx.scale);

  drawPitch(ctx, world);

  const player = world.actors.find((a) => a.isPlayer);

  if (player) drawPlayerAimReticle(ctx, world, player, input);
  for (const a of world.actors) {
    drawActorTelegraph(ctx, a);
  }

  drawPickups(ctx, world.pickups);
  drawHeistSafes(ctx, world);
  drawStarDrop(ctx, world);

  for (const obs of world.obstacles) {
    if (obs.kind !== 'bush') drawSolidObstacle(ctx, obs);
  }

  const sortedActors = [...world.actors].sort((a, b) => a.y - b.y);
  for (const actor of sortedActors) {
    drawActor(ctx, world, actor);
  }

  drawBall(ctx, world);
  drawProjectiles(ctx, world);

  for (const obs of world.obstacles) {
    if (obs.kind === 'bush') drawBush(ctx, obs, player);
  }

  drawShowdownStorm(ctx, world);
  drawParticlesAndTexts(ctx, world);
  ctx.restore();
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}
