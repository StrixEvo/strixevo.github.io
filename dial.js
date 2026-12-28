// A speedometer that shows how fast you scroll. It sweeps once on load, like a car at key-on.
(() => {
  const dial = document.querySelector('.dial');
  const needle = document.getElementById('needle');
  const ticks = document.getElementById('ticks');
  const START = -130, SWEEP = 260, MAX = 120;
  const NS = 'http://www.w3.org/2000/svg';

  for (let mph = 0; mph <= MAX; mph += 10) {
    const deg = START + (mph / MAX) * SWEEP;
    const major = mph % 20 === 0;
    const line = document.createElementNS(NS, 'line');
    for (const [k, v] of Object.entries({
      x1: 100, x2: 100, y1: 13, y2: major ? 26 : 20,
      stroke: mph >= 100 ? '#ee4422' : '#17232f',
      'stroke-width': major ? 3 : 1.5, transform: `rotate(${deg} 100 100)`
    })) line.setAttribute(k, v);
    ticks.append(line);
    if (major) {
      const a = (deg - 90) * Math.PI / 180;
      const t = document.createElementNS(NS, 'text');
      t.setAttribute('x', 100 + 61 * Math.cos(a));
      t.setAttribute('y', 105 + 61 * Math.sin(a));
      t.setAttribute('text-anchor', 'middle');
      t.setAttribute('font-size', '16');
      t.textContent = mph;
      ticks.append(t);
    }
  }

  const visible = () => getComputedStyle(dial).display !== 'none';
  const PX_PER_SEC_AT_MAX = 9000;
  let shown = 0, target = 0, lastY = scrollY, lastT = performance.now();
  let sweepUntil = lastT + 700, running = false;

  function frame(now) {
    const dt = Math.max(now - lastT, 1);
    const speed = Math.abs(scrollY - lastY) / dt * 1000;
    lastY = scrollY; lastT = now;
    target = now < sweepUntil ? MAX : Math.min(MAX, speed / PX_PER_SEC_AT_MAX * MAX);
    shown += (target - shown) * (1 - Math.exp(-dt / (target > shown ? 120 : 260)));
    needle.style.transform = `rotate(${START + shown / MAX * SWEEP}deg)`;
    if (shown > 0.2 || now < sweepUntil) requestAnimationFrame(frame);
    else {
      running = false;
      // Below the opening picture, get out of the way once scrolling stops
      if (scrollY > innerHeight * 0.5) dial.classList.add('idle');
    }
  }
  function start() {
    if (running || !visible()) return;
    running = true; lastT = performance.now();
    dial.classList.remove('idle');
    requestAnimationFrame(frame);
  }
  addEventListener('scroll', start, { passive: true });
  start();
})();
