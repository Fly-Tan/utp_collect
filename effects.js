// Shared visual effects for the "tech" theme: animated cursor ring + particle constellation.
// Adapted from the sample you provided. Skips automatically on touch / reduced-motion.

export function initEffects(theme) {
  if (theme !== "tech") return;
  initCursorRing();
  initParticles();
}

function initCursorRing() {
  const ring = document.querySelector(".cursor-ring");
  if (!ring) return;
  if (window.matchMedia("(hover: none), (pointer: coarse)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.documentElement.classList.add("tech-cursor");

  const INTERACTIVE = 'a,button,summary,label,select,input,[role="button"],[role="tab"],[onclick],.btn,.opt,.cursor-pointer';
  let tx = -100, ty = -100, cx = -100, cy = -100, seen = false;

  window.addEventListener("pointermove", (e) => {
    tx = e.clientX; ty = e.clientY;
    if (!seen) { seen = true; cx = tx; cy = ty; ring.style.opacity = "1"; }
    ring.classList.toggle("cursor-ring--lock", !!e.target?.closest?.(INTERACTIVE));
  }, { passive: true });
  window.addEventListener("pointerdown", () => ring.classList.add("cursor-ring--press"), { passive: true });
  window.addEventListener("pointerup", () => ring.classList.remove("cursor-ring--press"), { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { ring.style.opacity = "0"; seen = false; });

  const tick = () => {
    requestAnimationFrame(tick);
    cx += (tx - cx) * 0.3; cy += (ty - cy) * 0.3;
    ring.style.transform = `translate3d(${(cx - 32).toFixed(2)}px, ${(cy - 32).toFixed(2)}px, 0)`;
  };
  requestAnimationFrame(tick);
}

function initParticles() {
  const canvas = document.getElementById("bg");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: true });
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    resize(); drawOnce(); window.addEventListener("resize", () => { resize(); drawOnce(); });
    return;
  }

  const MAX = 190, CONNECT = 150, VMAX = 0.95, REACH = CONNECT * 1.5;
  let W = 0, H = 0, DPR = 1, particles = [], mx = -1e4, my = -1e4, nx = 0, ny = 0, px = 0, py = 0;
  let lastScroll = window.scrollY;
  const trail = [];

  const make = () => ({
    x: Math.random() * W, y: Math.random() * H,
    vx: (Math.random() - 0.5) * VMAX, vy: (Math.random() - 0.5) * VMAX,
    z: 0.35 + Math.random() * 0.65,
  });
  const target = () => Math.max(34, Math.min(MAX, Math.round(W * H / 9000)));

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    const pw = W, ph = H;
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (!particles.length) particles = Array.from({ length: target() }, make);
    else {
      const sx = W / (pw || W), sy = H / (ph || H);
      particles.forEach((p) => { p.x *= sx; p.y *= sy; });
      while (particles.length > target()) particles.pop();
      while (particles.length < target()) particles.push(make());
    }
  }

  function integrate(drift) {
    const w = W + 60, h = H + 60;
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy - drift;
      p.x = ((p.x + 30) % w + w) % w - 30;
      p.y = ((p.y + 30) % h + h) % h - 30;
    }
  }

  function drawPairLines() {
    ctx.lineWidth = 1;
    const cd2 = CONNECT * CONNECT;
    for (let i = 0; i < particles.length; i++) {
      const a = particles[i];
      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j];
        const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 > cd2) continue;
        const prox = 1 - Math.sqrt(d2) / CONNECT;
        ctx.strokeStyle = `rgba(255,46,78,${(prox * 0.5 * ((a.z + b.z) / 2)).toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(a.x + px * a.z, a.y + py * a.z);
        ctx.lineTo(b.x + px * b.z, b.y + py * b.z); ctx.stroke();
      }
    }
  }

  function drawCursorLines() {
    if (mx <= -1000) return;
    const md2 = REACH * REACH;
    for (const p of particles) {
      const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
      if (d2 > md2) continue;
      const prox = 1 - Math.sqrt(d2) / REACH;
      ctx.strokeStyle = `rgba(255,120,140,${(prox * 0.7).toFixed(3)})`;
      ctx.lineWidth = 1 + prox * 0.6;
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(p.x + px * p.z, p.y + py * p.z); ctx.stroke();
    }
    ctx.lineWidth = 1;
    for (const t of trail) {
      t.life -= 0.045; if (t.life <= 0) continue;
      ctx.fillStyle = `rgba(255,90,112,${(t.life * 0.5).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(t.x, t.y, t.life * 3, 0, Math.PI * 2); ctx.fill();
    }
    while (trail.length && trail[0].life <= 0) trail.shift();
  }

  function drawDots() {
    for (const p of particles) {
      ctx.fillStyle = `rgba(255,92,116,${(0.34 + p.z * 0.5).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(p.x + px * p.z, p.y + py * p.z, 0.8 + p.z * 1.6, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawOnce() { ctx.clearRect(0, 0, W, H); integrate(0); drawPairLines(); drawDots(); }

  function step() {
    requestAnimationFrame(step);
    px += (nx * 16 - px) * 0.04; py += (ny * 12 - py) * 0.04;
    const now = window.scrollY;
    const drift = Math.max(-45, Math.min(45, (now - lastScroll) * 0.16));
    lastScroll = now;
    ctx.clearRect(0, 0, W, H);
    integrate(drift); drawPairLines(); drawCursorLines(); drawDots();
  }

  window.addEventListener("pointermove", (e) => {
    mx = e.clientX; my = e.clientY;
    nx = (mx / window.innerWidth) * 2 - 1; ny = (my / window.innerHeight) * 2 - 1;
    const last = trail[trail.length - 1];
    if (!last || Math.hypot(mx - last.x, my - last.y) > 9) {
      trail.push({ x: mx, y: my, life: 1 });
      if (trail.length > 26) trail.shift();
    }
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { mx = -1e4; my = -1e4; nx = 0; ny = 0; });
  window.addEventListener("resize", resize, { passive: true });

  resize(); requestAnimationFrame(step);
}
