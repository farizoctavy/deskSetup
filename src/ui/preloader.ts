/**
 * Pixelquarium-inspired minimalist monochrome dot-art preloader.
 * Draws a tiny stippled iced coffee cup with falling rain pixels while ticking 000 -> 100.
 */
export function runCozyPreloader(reducedMotion: boolean, onComplete: () => void): void {
  const el = document.getElementById('preloader');
  const canvas = document.getElementById('preloader-canvas') as HTMLCanvasElement | null;
  const fillEl = document.getElementById('preloader-fill');
  const countEl = document.getElementById('preloader-count');
  const labelEl = document.getElementById('preloader-label');

  if (!el || !canvas || !fillEl || !countEl || !labelEl) {
    onComplete();
    return;
  }

  const ctx = canvas.getContext('2d');
  const steps = ['brewing tuku coffee...', 'opening laptop...', 'tuning rainy forest...'];
  const totalMs = reducedMotion ? 260 : 880;
  const start = performance.now();

  const drawFrame = (progress: number, timeSec: number) => {
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle monochrome falling rain dots
    ctx.fillStyle = 'rgba(44, 53, 61, 0.25)';
    for (let i = 0; i < 18; i++) {
      const rx = ((i * 19 + Math.floor(timeSec * 22)) % (w - 8)) + 4;
      const ry = ((i * 13 + Math.floor(timeSec * 48)) % (h - 10)) + 2;
      ctx.fillRect(rx, ry, 1, 4);
    }

    // Minimalist dot-art iced coffee cup centered
    const cx = 48;
    const topY = 20;
    const botY = 54;

    // Straw
    ctx.fillStyle = '#2c353d';
    for (let i = 0; i < 12; i++) {
      ctx.fillRect(cx + 2 + Math.floor(i * 0.45), topY - i, 2, 1);
    }

    // Lid rim
    ctx.fillRect(cx - 12, topY, 24, 2);

    // Tapered cup outline & dithered coffee fill rising with progress
    const fillRows = Math.floor((botY - topY - 4) * progress);
    for (let y = topY + 2; y <= botY; y++) {
      const f = (y - topY) / (botY - topY);
      const hw = Math.round(11 - f * 3);
      ctx.fillStyle = '#2c353d';
      ctx.fillRect(cx - hw, y, 1, 1);
      ctx.fillRect(cx + hw, y, 1, 1);
      if (y === botY) {
        ctx.fillRect(cx - hw, y, hw * 2 + 1, 1);
      } else if (botY - y <= fillRows) {
        // Ordered stipple fill
        for (let x = cx - hw + 2; x < cx + hw - 1; x++) {
          const isSleeve = y >= topY + 13 && y <= topY + 21;
          if (isSleeve) {
            if (y === topY + 13 || y === topY + 21) {
              ctx.fillStyle = '#2c353d';
              ctx.fillRect(x, y, 1, 1);
            }
          } else if (((x + y) & 1) === 0 || (botY - y) < fillRows * 0.35) {
            ctx.fillStyle = 'rgba(44, 53, 61, 0.72)';
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    }
  };

  const tick = (now: number) => {
    const progress = Math.min(1, (now - start) / totalMs);
    const pct = Math.round(progress * 100);
    el.setAttribute('aria-valuenow', String(pct));
    fillEl.style.width = `${pct}%`;
    countEl.textContent = String(pct).padStart(3, '0');
    labelEl.textContent = steps[Math.min(steps.length - 1, Math.floor(progress * steps.length))];

    drawFrame(progress, (now - start) / 1000);

    if (progress < 1) {
      requestAnimationFrame(tick);
    } else {
      el.classList.add('is-done');
      window.setTimeout(() => {
        el.remove();
        onComplete();
      }, reducedMotion ? 120 : 420);
    }
  };

  requestAnimationFrame(tick);
}
