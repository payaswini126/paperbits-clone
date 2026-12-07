import { useEffect, useRef } from 'react';
import { prefersReduced } from '../lib/motion';

type Glyph = 'nav' | 'heading' | 'text' | 'button' | 'image' | 'card' | 'input' | 'submit';
interface PB {
  g: Glyph; color: string; fx: number; fy: number; fw: number; fh: number; // slot inside the page frame (fractions)
  x: number; y: number; vx: number; vy: number; rot: number; vr: number;
  sx: number; sy: number; srot: number; phase: number; w: number; h: number;
}

// The "page" the blocks assemble into: nav, hero, picture, three feature cards, a mini form.
const LAYOUT: [Glyph, string, number, number, number, number][] = [
  ['nav', '#16130F', 0.04, 0.04, 0.92, 0.08],
  ['heading', '#FFD84D', 0.04, 0.16, 0.54, 0.13],
  ['text', '#FFFFFF', 0.04, 0.31, 0.5, 0.1],
  ['button', '#2E5BFF', 0.04, 0.44, 0.26, 0.08],
  ['image', '#B9A7FF', 0.62, 0.16, 0.34, 0.36],
  ['card', '#9FE6C3', 0.04, 0.57, 0.29, 0.18],
  ['card', '#FF9AC8', 0.355, 0.57, 0.29, 0.18],
  ['card', '#D7FF3A', 0.67, 0.57, 0.29, 0.18],
  ['input', '#FFFFFF', 0.04, 0.8, 0.36, 0.08],
  ['input', '#FFFFFF', 0.42, 0.8, 0.3, 0.08],
  ['submit', '#FF5A36', 0.74, 0.8, 0.22, 0.08],
];
const EXTRA: [Glyph, string][] = [['text', '#FFFFFF'], ['button', '#FF5A36'], ['card', '#8FB4FF'], ['heading', '#B9A7FF'], ['image', '#FFD84D'], ['input', '#FFFFFF']];

export function HeroCanvas({ onStats }: { onStats?: (s: { x: number; y: number; pct: number; dragging: boolean }) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const assembleRef = useRef(0);

  useEffect(() => {
    const canvas = ref.current!; const ctx = canvas.getContext('2d')!;
    const reduced = prefersReduced();
    let W = 0, H = 0, dpr = 1, frame = { x: 0, y: 0, w: 0, h: 0 };
    let raf = 0; let t = 0; let toggled = false;
    const mouse = { x: -9999, y: -9999, px: 0, py: 0, down: false };
    let drag: PB | null = null; let dragOff = { x: 0, y: 0 };
    let rand = 7; const rnd = () => ((rand = (rand * 16807) % 2147483647) / 2147483647);

    const blocks: PB[] = [
      ...LAYOUT.map(([g, color, fx, fy, fw, fh]) => ({ g, color, fx, fy, fw, fh })),
      ...EXTRA.map(([g, color]) => ({ g, color, fx: -1, fy: -1, fw: 0.2, fh: 0.09 })),
    ].map((b) => ({ ...b, x: 0, y: 0, vx: 0, vy: 0, rot: 0, vr: 0, sx: 0, sy: 0, srot: (rnd() - 0.5) * 0.7, phase: rnd() * Math.PI * 2, w: 0, h: 0 }));

    function layout() {
      const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const mobile = W < 760;
      if (mobile) {
        const copy = canvas.parentElement?.querySelector('.hero__copy') as HTMLElement | null;
        const top = (copy ? copy.offsetTop + copy.offsetHeight : H * 0.55) + 70;
        frame = { x: W * 0.07, y: top, w: W * 0.86, h: Math.max(220, Math.min(340, H - top - 120)) };
      } else frame = { x: W * 0.53, y: Math.max(150, H * 0.21), w: W * 0.41, h: H * 0.56 };
      blocks.forEach((b, i) => {
        const fw = b.fx >= 0 ? b.fw : 0.24; const fh = b.fx >= 0 ? b.fh : 0.1;
        b.w = Math.max(34, fw * frame.w); b.h = Math.max(18, fh * frame.h);
        // scattered "home": around the page frame, so the headline stays readable
        const col = i % 4, row = Math.floor(i / 4);
        const sw = Math.min(b.w, frame.w * 0.42);
        b.sx = frame.x - (mobile ? 0 : frame.w * 0.06) + col * (frame.w * (mobile ? 0.25 : 0.29)) + rnd() * 20 - (col === 3 ? sw * 0.4 : 0);
        b.sy = frame.y - (mobile ? 30 : 10) + row * (frame.h * 0.24) + rnd() * 30;
        if (!b.x) { b.x = b.sx; b.y = b.sy; b.rot = b.srot; }
      });
    }
    const target = (b: PB, a: number) => {
      if (b.fx < 0) { // spare blocks slide into a "tray" under the page as it assembles
        const k = EXTRA.length; const j = blocks.filter((x) => x.fx < 0).indexOf(b);
        const tx = frame.x + (j / k) * frame.w, ty = frame.y + frame.h + 18;
        return { x: b.sx + (tx - b.sx) * a, y: b.sy + (ty - b.sy) * a, r: b.srot * (1 - a * 0.7) };
      }
      const ax = frame.x + b.fx * frame.w, ay = frame.y + b.fy * frame.h;
      return { x: b.sx + (ax - b.sx) * a, y: b.sy + (ay - b.sy) * a, r: b.srot * (1 - a) };
    };

    function rr(x: number, y: number, w: number, h: number, r: number) {
      ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }
    let curA = 0;
    const scaleOf = (b: PB) => (b.fx < 0 ? 0.62 : 0.62 + 0.38 * curA) * (b.g === 'nav' ? 0.6 + 0.4 * curA : 1);
    function glyph(b: PB) {
      const { w, h } = b; const ink = '#16130F';
      ctx.fillStyle = b.color; ctx.strokeStyle = ink; ctx.lineWidth = 2;
      rr(0, 0, w, h, Math.min(16, h / 2.4)); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.stroke();
      ctx.fillStyle = b.g === 'nav' || b.g === 'button' ? '#FFFFFF' : ink;
      const line = (x: number, y: number, lw: number, lh: number) => { rr(x, y, lw, lh, lh / 2); ctx.fill(); };
      switch (b.g) {
        case 'nav': ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.arc(h * 0.6, h / 2, h * 0.22, 0, 7); ctx.fill(); ctx.fillStyle = '#FFFFFF'; for (let i = 0; i < 3; i++) line(w - h * (1.4 + i * 1.6), h * 0.42, h * 1.1, h * 0.16); break;
        case 'heading': line(w * 0.07, h * 0.24, w * 0.8, h * 0.2); line(w * 0.07, h * 0.56, w * 0.55, h * 0.2); break;
        case 'text': for (let i = 0; i < 3; i++) line(w * 0.06, h * (0.22 + i * 0.22), w * (i === 2 ? 0.5 : 0.84), Math.max(3, h * 0.1)); break;
        case 'button': case 'submit': ctx.fillStyle = b.g === 'submit' ? ink : '#FFFFFF'; ctx.font = `600 ${Math.max(10, h * 0.38)}px "JetBrains Mono", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.g === 'submit' ? 'SEND →' : 'BUTTON', w / 2, h / 2 + 1); break;
        case 'image': ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.arc(w * 0.72, h * 0.3, Math.min(w, h) * 0.11, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = ink; ctx.beginPath(); ctx.moveTo(w * 0.08, h * 0.88); ctx.lineTo(w * 0.38, h * 0.42); ctx.lineTo(w * 0.6, h * 0.72); ctx.lineTo(w * 0.72, h * 0.58); ctx.lineTo(w * 0.92, h * 0.88); ctx.closePath(); ctx.fill(); break;
        case 'card': ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(h * 0.3, h * 0.32, h * 0.15, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = ink; line(w * 0.1, h * 0.6, w * 0.7, Math.max(3, h * 0.09)); line(w * 0.1, h * 0.76, w * 0.45, Math.max(3, h * 0.09)); break;
        case 'input': ctx.fillStyle = '#16130F55'; line(w * 0.06, h * 0.42, w * 0.4, Math.max(3, h * 0.16)); ctx.fillStyle = '#2E5BFF'; if (Math.floor(t / 30) % 2 === 0) ctx.fillRect(w * 0.5, h * 0.25, 2, h * 0.5); break;
      }
    }

    function draw(a: number) {
      ctx.clearRect(0, 0, W, H);
      // page frame (fades in as blocks assemble)
      ctx.save(); ctx.globalAlpha = 0.35 + a * 0.65; ctx.setLineDash([7, 7]); ctx.strokeStyle = '#16130F'; ctx.lineWidth = 1.5;
      rr(frame.x - 14, frame.y - 40, frame.w + 28, frame.h + 54, 26); ctx.stroke(); ctx.setLineDash([]);
      ['#FF5A36', '#FFD84D', '#9FE6C3'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(frame.x + 8 + i * 18, frame.y - 20, 6, 0, 7); ctx.fill(); ctx.stroke(); });
      ctx.fillStyle = '#16130F'; ctx.font = '600 11px "JetBrains Mono", monospace'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(`landing-page.html · ${Math.round(a * 100)}% built`, frame.x + frame.w, frame.y - 20); ctx.restore();
      for (const b of blocks) {
        const sc = scaleOf(b);
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot); ctx.scale(sc, sc);
        if (b === drag) { ctx.shadowColor = 'rgba(22,19,15,.35)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 12; }
        else { ctx.shadowColor = 'rgba(22,19,15,.9)'; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 4; ctx.shadowBlur = 0; }
        glyph(b); ctx.restore();
      }
    }

    function step() {
      t++;
      const hero = canvas.parentElement!; const hh = hero.offsetHeight || H;
      const scrollA = Math.min(1, Math.max(0, window.scrollY / (hh * 0.55)));
      const a = Math.max(scrollA, toggled ? 1 : 0, assembleRef.current);
      curA += (a - curA) * 0.12;
      let close = 0, count = 0;
      for (const b of blocks) {
        if (b === drag) {
          const nx = mouse.x - dragOff.x, ny = mouse.y - dragOff.y; b.vx = nx - b.x; b.vy = ny - b.y; b.x = nx; b.y = ny; b.rot *= 0.85; continue;
        }
        const tg = target(b, a);
        const bob = (1 - a) * Math.sin(t / 60 + b.phase) * 6;
        b.vx += (tg.x - b.x) * 0.045; b.vy += (tg.y + bob - b.y) * 0.045; b.vr += (tg.r - b.rot) * 0.05;
        const cx = b.x + (b.w * scaleOf(b)) / 2, cy = b.y + (b.h * scaleOf(b)) / 2; const dx = cx - mouse.x, dy = cy - mouse.y; const d2 = dx * dx + dy * dy; const R = 130;
        if (d2 < R * R && !drag) { const d = Math.sqrt(d2) || 1; const f = (1 - d / R) * 2.4; b.vx += (dx / d) * f; b.vy += (dy / d) * f; b.vr += (dx > 0 ? 1 : -1) * 0.004 * f; }
        b.vx *= 0.82; b.vy *= 0.82; b.vr *= 0.8; b.x += b.vx; b.y += b.vy; b.rot += b.vr;
        if (b.fx >= 0) { const ax = frame.x + b.fx * frame.w, ay = frame.y + b.fy * frame.h; const dist = Math.hypot(ax - b.x, ay - b.y); close += Math.max(0, 1 - dist / 260); count++; }
      }
      draw(a);
      onStats?.({ x: mouse.x, y: mouse.y, pct: Math.round((close / Math.max(1, count)) * 100), dragging: !!drag });
      raf = requestAnimationFrame(step);
    }

    const pt = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const hit = (x: number, y: number) => { for (let i = blocks.length - 1; i >= 0; i--) { const b = blocks[i]; const sc = scaleOf(b); if (x >= b.x && x <= b.x + b.w * sc && y >= b.y && y <= b.y + b.h * sc) return b; } return null; };
    const onMove = (e: PointerEvent) => { const p = pt(e); mouse.x = p.x; mouse.y = p.y; canvas.style.cursor = drag ? 'grabbing' : hit(p.x, p.y) ? 'grab' : 'default'; };
    const onDown = (e: PointerEvent) => {
      const p = pt(e); const b = hit(p.x, p.y);
      if (b) { drag = b; dragOff = { x: p.x - b.x, y: p.y - b.y }; blocks.splice(blocks.indexOf(b), 1); blocks.push(b); canvas.setPointerCapture(e.pointerId); }
    };
    const onUp = () => { if (drag) { drag.vx *= 1.6; drag.vy *= 1.6; drag = null; } };
    const onLeave = () => { mouse.x = -9999; mouse.y = -9999; };
    const onDbl = () => { toggled = !toggled; };

    layout();
    if (reduced) { assembleRef.current = 1; curA = 1; blocks.forEach((b) => { const tg = target(b, 1); b.x = tg.x; b.y = tg.y; b.rot = tg.r; }); draw(1); onStats?.({ x: 0, y: 0, pct: 100, dragging: false }); }
    else raf = requestAnimationFrame(step);
    const ro = new ResizeObserver(() => { layout(); if (reduced) { blocks.forEach((b) => { const tg = target(b, 1); b.x = tg.x; b.y = tg.y; }); draw(1); } });
    ro.observe(canvas);
    canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp); canvas.addEventListener('pointerleave', onLeave); canvas.addEventListener('dblclick', onDbl);
    const onToggle = () => { toggled = !toggled; };
    window.addEventListener('paperbloc:assemble', onToggle);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointerleave', onLeave); canvas.removeEventListener('dblclick', onDbl);
      window.removeEventListener('paperbloc:assemble', onToggle);
    };
  }, [onStats]);

  return <canvas ref={ref} className="hero__canvas" role="img" aria-label="Interactive canvas: colourful paper blocks that you can drag and throw; scrolling assembles them into a web page layout." />;
}
