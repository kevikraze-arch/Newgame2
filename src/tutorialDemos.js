// Live Animated Mini-Physics Demos for the Main Menu "How to Play" Tutorial Modal

export const TUTORIAL_SLIDES = [
  {
    id: 'core',
    title: '1. CARVE & SHATTER THE BOSS',
    desc: 'Match 3+ same-color orbs to open a gap in the armor, then shoot straight into the glowing golden Boss Core for huge CRIT damage!'
  },
  {
    id: 'scoop',
    title: '2. SCOOP CATCH & TOP-DROP',
    desc: 'Time your shot into the glowing Catcher Scoop mouth! It catches & carries your orb to 12 o’clock, then drops it onto the top of the round!'
  },
  {
    id: 'bats',
    title: '3. PONG BATS & TARGET SIGHT',
    desc: 'Aim at a moving Pong Bat! Wait until the extended sight locks onto your target (🎯 LOCK!), then fire for 1.75x Bank Damage + Linked Shield Open!'
  },
  {
    id: 'pipes',
    title: '4. PIPES, SPIRALS & LINKS',
    desc: 'Shoot into Warp Pipes (🎺) or Spiral Portals (🌀) to pop out behind guards! Hit Gear Switches & Bats to trigger linked contraptions!'
  },
  {
    id: 'swaps',
    title: '5. SWAPS, CANCEL & HEARTS',
    desc: 'You get 3 Swaps (⇄) per stage! To cancel a pulled shot, slowly slide back up until the power line shrinks & release. Avoid guard bounces below the red line (-1 ❤️).'
  }
];

const DEMO_COLORS = [
  { hi: '#47a3ff', mid: '#0d6efd', stroke: '#021745' },
  { hi: '#5ce346', mid: '#1fa828', stroke: '#042907' },
  { hi: '#ff5e6c', mid: '#dc1c2c', stroke: '#3d0207' },
  { hi: '#ffb038', mid: '#f06d00', stroke: '#4a1900' }
];

function drawMiniOrb(ctx, x, y, r, colIdx) {
  const st = DEMO_COLORS[colIdx % DEMO_COLORS.length];
  ctx.save();
  ctx.translate(x, y);
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
  g.addColorStop(0, st.hi);
  g.addColorStop(0.55, st.mid);
  g.addColorStop(1, st.stroke);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = st.stroke;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, -r * 0.34, r * 0.28, r * 0.15, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMiniCore(ctx, x, y, r, hitFlash = 0) {
  ctx.save();
  ctx.translate(x, y);
  const glow = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.45);
  glow.addColorStop(0, hitFlash > 0 ? '#ffffff' : 'rgba(255, 216, 77, 0.85)');
  glow.addColorStop(1, 'rgba(255, 153, 0, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
  ctx.fill();

  const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
  g.addColorStop(0, hitFlash > 0 ? '#ffffff' : '#fff6b3');
  g.addColorStop(0.55, '#ffb703');
  g.addColorStop(1, '#9a3412');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#fde047';
  ctx.stroke();

  ctx.fillStyle = '#451a03';
  ctx.font = '900 10px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BOSS', 0, 1);
  ctx.restore();
}

function drawMiniSling(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#9c4f1a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.lineTo(0, 3);
  ctx.moveTo(-12, -5);
  ctx.quadraticCurveTo(0, 6, 12, -5);
  ctx.stroke();
  ctx.restore();
}

function drawBadgeText(ctx, x, y, txt, col = '#ffe066') {
  ctx.save();
  ctx.font = '900 11px Fredoka, Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = 'rgba(6, 15, 36, 0.92)';
  ctx.strokeText(txt, x, y);
  ctx.fillStyle = col;
  ctx.fillText(txt, x, y);
  ctx.restore();
}

export class TutorialDemoPlayer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.slideIdx = 0;
    this.active = false;
    this.rafId = 0;
    this.startT = 0;
  }

  setSlide(idx) {
    this.slideIdx = ((idx % TUTORIAL_SLIDES.length) + TUTORIAL_SLIDES.length) % TUTORIAL_SLIDES.length;
    this.startT = performance.now();
  }

  start() {
    if (this.active) return;
    this.active = true;
    this.startT = performance.now();
    const tick = (now) => {
      if (!this.active) return;
      this.render(now);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.active = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }

  render(now) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = 320;
    const H = 200;
    if (this.canvas.width !== W * dpr) {
      this.canvas.width = W * dpr;
      this.canvas.height = H * dpr;
    }
    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // Subtle arena ring backdrop
    const cx = W / 2;
    const cy = 76;
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const t = ((now - this.startT) / 1000) % 4.4;
    const slide = TUTORIAL_SLIDES[this.slideIdx].id;

    if (slide === 'core') this.renderCoreDemo(ctx, W, H, cx, cy, t);
    else if (slide === 'scoop') this.renderScoopDemo(ctx, W, H, cx, cy, t);
    else if (slide === 'bats') this.renderBatsDemo(ctx, W, H, cx, cy, t);
    else if (slide === 'pipes') this.renderPipesDemo(ctx, W, H, cx, cy, t);
    else this.renderSwapsDemo(ctx, W, H, cx, cy, t);
  }

  renderCoreDemo(ctx, W, H, cx, cy, t) {
    const sx = cx;
    const sy = H - 22;
    const hitMatch = t >= 1.35;
    const hitCrit = t >= 3.05;

    drawMiniCore(ctx, cx, cy, 20, hitCrit && t < 3.55 ? 1 : 0);

    // Surrounding armor orbs (bottom two are Blue pair that pops at t=1.35!)
    const ringR = 32;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const isBottomGap = i === 3 || i === 4 || i === 5;
      if (isBottomGap && hitMatch) continue;
      const col = isBottomGap ? 0 : (i % 2) + 1;
      drawMiniOrb(ctx, cx + Math.cos(a) * ringR, cy + Math.sin(a) * ringR, 8.5, col);
    }

    drawMiniSling(ctx, sx, sy);

    if (t < 1.35) {
      // Shot 1: Aim & shoot Blue orb to match 3 and carve gap
      const p = Math.max(0, (t - 0.45) / 0.9);
      if (t < 0.45) {
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(sx, sy - 6);
        ctx.lineTo(cx, cy + ringR + 6);
        ctx.stroke();
        ctx.setLineDash([]);
        drawBadgeText(ctx, cx, sy - 30, 'STEP 1: MATCH 3 ORBS!', '#85f2ff');
      }
      const bx = sx;
      const by = (sy - 6) + (cy + ringR + 8 - (sy - 6)) * p;
      drawMiniOrb(ctx, bx, by, 8.5, 0);
    } else if (t < 2.0) {
      drawBadgeText(ctx, cx, cy + 44, '💥 GAP OPENED!', '#5ce346');
    } else if (t < 3.05) {
      // Shot 2: Shoot straight through gap into golden Boss Core!
      const p = Math.max(0, (t - 2.35) / 0.7);
      ctx.strokeStyle = '#fde047';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(sx, sy - 6);
      ctx.lineTo(cx, cy + 16);
      ctx.stroke();
      ctx.setLineDash([]);
      const by = (sy - 6) + (cy + 14 - (sy - 6)) * p;
      drawMiniOrb(ctx, sx, by, 8.5, 2);
      drawBadgeText(ctx, cx, sy - 30, 'STEP 2: SNIPE GOLDEN CORE!', '#fde047');
    } else {
      drawBadgeText(ctx, cx, cy - 34, '🎯 DIRECT CORE CRIT! -55 HP!', '#ffe066');
    }
  }

  renderScoopDemo(ctx, W, H, cx, cy, t) {
    const sx = cx;
    const sy = H - 22;
    drawMiniCore(ctx, cx, cy, 18, t > 3.35 ? 1 : 0);

    // Top round orbs waiting to be toppled
    const popped = t > 3.35;
    if (!popped) {
      drawMiniOrb(ctx, cx - 10, cy - 27, 8, 1);
      drawMiniOrb(ctx, cx + 10, cy - 27, 8, 1);
    }
    // Bottom iron blocker showing why Scoop bypasses bottom guard!
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, 40, Math.PI * 0.28, Math.PI * 0.72);
    ctx.stroke();

    // Top 12-o'clock Drop Zone indicator
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.7)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(cx, cy - 48, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    drawBadgeText(ctx, cx, cy - 62, '⬇ TOP DROP', '#fde047');

    // Scoop angle progression: starts bottom-right (0.75 rad), catches at t=1.1, rotates to top (-PI/2) at t=2.7, drops!
    let scoopA = 0.85 - Math.min(1, Math.max(0, (t - 1.1) / 1.55)) * (0.85 + Math.PI / 2);
    if (t < 1.1) scoopA = 1.25 - (t / 1.1) * 0.4;
    const scoopR = 48;
    const scX = cx + Math.cos(scoopA) * scoopR;
    const scY = cy + Math.sin(scoopA) * scoopR;

    // Draw U-shaped Catcher Scoop cup
    ctx.save();
    ctx.translate(scX, scY);
    ctx.rotate(scoopA + (t >= 2.65 ? 0.9 : 0));
    ctx.fillStyle = 'rgba(253, 224, 71, 0.28)';
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 12, -Math.PI * 0.35, Math.PI * 0.85);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    drawMiniSling(ctx, sx, sy);

    if (t < 1.1) {
      // Aiming & shooting into open scoop mouth
      const targetX = cx + Math.cos(0.85) * scoopR;
      const targetY = cy + Math.sin(0.85) * scoopR;
      ctx.strokeStyle = '#fde047';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(sx, sy - 6);
      ctx.lineTo(targetX, targetY);
      ctx.stroke();
      ctx.setLineDash([]);

      const p = Math.max(0, (t - 0.35) / 0.75);
      drawMiniOrb(ctx, sx + (targetX - sx) * p, sy - 6 + (targetY - (sy - 6)) * p, 8, 1);
      drawBadgeText(ctx, cx + 68, cy + 52, '🥄 SHOOT IN!', '#fde047');
    } else if (t < 2.65) {
      // Ball caught inside scoop riding to top!
      drawMiniOrb(ctx, scX, scY, 8, 1);
      drawBadgeText(ctx, cx + 64, cy, '🥄 CAUGHT!', '#5ce346');
    } else if (t < 3.35) {
      // Dropping straight onto top of the round!
      const p = (t - 2.65) / 0.7;
      const dropY = cy - 48 + 22 * p;
      drawMiniOrb(ctx, cx, dropY, 8, 1);
      drawBadgeText(ctx, cx + 68, cy - 28, '⬇ DROPPING!', '#fde047');
    } else {
      drawBadgeText(ctx, cx, cy - 30, '💥 TOPPLE DROP MATCH!', '#ffe066');
    }
  }

  renderBatsDemo(ctx, W, H, cx, cy, t) {
    const sx = cx;
    const sy = H - 22;
    drawMiniCore(ctx, cx, cy, 18, t > 3.25 ? 1 : 0);

    // Bottom Iron Shield (opens via Bat Link when bat is hit!)
    const shieldOpen = t > 2.45;
    ctx.strokeStyle = shieldOpen ? 'rgba(148, 163, 184, 0.25)' : '#cbd5e1';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 38, Math.PI * 0.22, Math.PI * 0.78);
    ctx.stroke();

    // Target orbs on upper-left of Boss
    if (t < 3.25) {
      drawMiniOrb(ctx, cx - 24, cy - 14, 8, 3);
      drawMiniOrb(ctx, cx - 14, cy - 25, 8, 3);
    }

    // Moving Left Pong Bat
    const batX = 26;
    const locked = t >= 1.05;
    const batY = locked ? 96 : 52 + (t / 1.05) * 44;

    // Link Cable from Bat to Shield
    ctx.strokeStyle = t > 2.3 ? '#38bdf8' : 'rgba(56, 189, 248, 0.32)';
    ctx.setLineDash([3, 4]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(batX + 6, batY);
    ctx.lineTo(cx - 28, cy + 26);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw Bat
    ctx.fillStyle = locked ? '#38bdf8' : '#ffb703';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = locked ? 2 : 1;
    ctx.beginPath();
    ctx.roundRect(batX - 5, batY - 22, 10, 44, 5);
    ctx.fill();
    ctx.stroke();

    drawMiniSling(ctx, sx, sy);

    if (t < 1.8) {
      // Aiming at Bat rail: shows timing wait -> full target lock bounce line!
      ctx.strokeStyle = locked ? '#5ce346' : 'rgba(255,255,255,0.45)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 6);
      ctx.lineTo(batX + 6, 96);
      if (locked) {
        ctx.lineTo(cx - 22, cy - 16);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      if (locked) {
        ctx.strokeStyle = '#5ce346';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx - 22, cy - 16, 12, 0, Math.PI * 2);
        ctx.stroke();
        drawBadgeText(ctx, cx - 22, cy - 34, '🎯 TARGET LOCK!', '#5ce346');
      } else {
        drawBadgeText(ctx, 74, 96, '⏳ WAIT FOR BAT...', '#bae6fd');
      }
      drawMiniOrb(ctx, sx, sy - 6, 8, 3);
    } else if (t < 2.45) {
      const p = (t - 1.8) / 0.65;
      drawMiniOrb(ctx, sx + (batX + 6 - sx) * p, sy - 6 + (96 - (sy - 6)) * p, 8, 3);
    } else if (t < 3.25) {
      const p = (t - 2.45) / 0.8;
      drawMiniOrb(ctx, batX + 6 + (cx - 22 - (batX + 6)) * p, 96 + (cy - 16 - 96) * p, 8, 3);
      drawBadgeText(ctx, 88, 122, '🔗 SHIELD LINKED!', '#38bdf8');
    } else {
      drawBadgeText(ctx, cx, cy - 34, '🏓 1.75x BANK HIT!', '#ffe066');
    }
  }

  renderPipesDemo(ctx, W, H, cx, cy, t) {
    const sx = cx;
    const sy = H - 22;
    drawMiniCore(ctx, cx, cy, 18, t > 3.1 ? 1 : 0);

    // Outer Guard Arm blocking direct path
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 40, Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();

    // Warp Pipe IN (bottom-left flank) -> OUT (top-left aimed straight at Core!)
    const inX = 52;
    const inY = 128;
    const outX = cx - 44;
    const outY = cy - 28;

    // Conduit tube connecting IN to OUT
    ctx.strokeStyle = t >= 1.5 && t <= 2.3 ? '#fde047' : 'rgba(16, 185, 129, 0.55)';
    ctx.lineWidth = 5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(inX, inY);
    ctx.quadraticCurveTo(34, 52, outX, outY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw IN Pipe & OUT Spout
    [
      { x: inX, y: inY, lbl: 'IN', col: '#10b981' },
      { x: outX, y: outY, lbl: 'OUT', col: '#34d399' }
    ].forEach((p) => {
      ctx.fillStyle = p.col;
      ctx.strokeStyle = '#ecfdf5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#042f2e';
      ctx.font = '900 8px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.lbl, p.x, p.y + 1);
    });

    // Right side Spiral Portal preview icon
    const spX = W - 52;
    const spY = 105;
    ctx.save();
    ctx.translate(spX, spY);
    ctx.rotate(t * 3.2);
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 3.5; a += 0.25) {
      const r = a * 1.4;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
    drawBadgeText(ctx, spX, spY + 24, '🌀 SPIRAL', '#f0abfc');

    drawMiniSling(ctx, sx, sy);

    if (t < 1.5) {
      const p = Math.max(0, (t - 0.5) / 1.0);
      ctx.strokeStyle = '#34d399';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(sx, sy - 6);
      ctx.lineTo(inX, inY);
      ctx.moveTo(outX, outY);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.setLineDash([]);
      drawMiniOrb(ctx, sx + (inX - sx) * p, sy - 6 + (inY - (sy - 6)) * p, 8, 0);
      drawBadgeText(ctx, cx, sy - 30, '🎺 SHOOT INTO PIPE!', '#6ee7b7');
    } else if (t < 2.25) {
      const p = (t - 1.5) / 0.75;
      const wx = (1 - p) * inX + p * outX;
      const wy = (1 - p) * inY + p * outY - Math.sin(p * Math.PI) * 24;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(wx, wy, 6, 0, Math.PI * 2);
      ctx.fill();
      drawBadgeText(ctx, 78, 66, '⚡ WARPING...', '#fde047');
    } else if (t < 3.1) {
      const p = (t - 2.25) / 0.85;
      drawMiniOrb(ctx, outX + (cx - outX) * p, outY + (cy - outY) * p, 8, 0);
      drawBadgeText(ctx, cx, cy - 34, '🎺 POPS OUT BEHIND GUARD!', '#6ee7b7');
    } else {
      drawBadgeText(ctx, cx, cy - 34, '💥 BYPASSED GUARD! CRIT!', '#ffe066');
    }
  }

  renderSwapsDemo(ctx, W, H, cx, cy, t) {
    const sx = cx;
    const sy = H - 28;
    drawMiniCore(ctx, cx, cy - 10, 17, 0);
    drawMiniOrb(ctx, cx - 12, cy + 16, 8.5, 2);
    drawMiniOrb(ctx, cx + 12, cy + 16, 8.5, 2);

    // Red Deflection Danger Line
    ctx.strokeStyle = 'rgba(255, 59, 92, 0.78)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(28, sy - 24);
    ctx.lineTo(W - 28, sy - 24);
    ctx.stroke();
    ctx.setLineDash([]);
    drawBadgeText(ctx, cx, sy - 32, '⚠️ GUARD BOUNCE BELOW LINE = -1 ❤️', '#ff8fa3');

    drawMiniSling(ctx, sx, sy);

    const swapped = t > 1.8;
    const curC = swapped ? 2 : 0;
    const nxtC = swapped ? 0 : 2;
    const swapsRem = swapped ? 2 : 3;

    drawMiniOrb(ctx, sx, sy - 5, 9, curC);

    // Next orb + Swap count pill
    ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
    ctx.strokeStyle = '#6ee7b7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx + 44, sy + 2, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawMiniOrb(ctx, sx + 44, sy + 2, 7.5, nxtC);

    drawBadgeText(ctx, sx + 44, sy + 25, `⇄ ${swapsRem}/3 LEFT`, '#6ee7b7');
    if (swapped && t < 3.1) {
      drawBadgeText(ctx, cx, cy + 44, '⇄ SWAPPED TO CHERRY RED! (2 LEFT)', '#ffe066');
    } else if (t >= 3.1) {
      const p = (t - 3.1) / 1.1;
      drawMiniOrb(ctx, sx, sy - 5 + (cy + 16 - (sy - 5)) * Math.min(1, p), 9, 2);
    }
  }
}
