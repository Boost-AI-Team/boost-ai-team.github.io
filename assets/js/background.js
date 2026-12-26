/* 背景层：科技网格 + 随机漂移的线框立方体
   每个立方体的大小、初始方向、速度、自转、闪烁相位都是随机的。 */
(() => {
  const layer = document.querySelector('.bg');
  if (!layer) return;

  const NS = 'http://www.w3.org/2000/svg';
  const rand = (a, b) => a + Math.random() * (b - a);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 网格与柔光
  const grid = document.createElement('div');
  grid.className = 'bg-grid';
  const glow = document.createElement('div');
  glow.className = 'bg-glow';
  layer.append(grid, glow);

  // 立方体几何（等轴测线框：5 条棱 + 8 个顶点）
  const EDGES = [
    'M40 0L180 0L180 140L40 140Z',
    'M40 0L85 -38L225 -38L180 0',
    'M180 140L225 102L225 -38',
    'M40 140L85 102L225 102',
    'M85 -38L85 102'
  ];
  const DOTS = [[40, 0], [180, 0], [180, 140], [40, 140], [85, -38], [225, -38], [225, 102], [85, 102]];

  const COUNT = 3;
  const cubes = [];
  const vw = layer.clientWidth || window.innerWidth;
  const vh = layer.clientHeight || window.innerHeight;

  for (let i = 0; i < COUNT; i++) {
    const scale = rand(0.45, 1.45);           // 大小随机
    const angle = rand(0, Math.PI * 2);        // 初始方向随机
    const speed = rand(7, 20);                 // 速度随机（px/s）
    const spin = rand(-7, 7);                  // 自转随机（deg/s）
    const rot = rand(-35, 35);                 // 初始姿态随机
    const opacity = rand(0.16, 0.42);          // 可见度随机

    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'bg-cube');
    svg.setAttribute('viewBox', '30 -50 205 200');
    svg.setAttribute('width', '205');
    svg.setAttribute('height', '200');
    svg.style.opacity = opacity.toFixed(3);

    const pulse = rand(5, 9).toFixed(2);       // 闪烁周期随机
    for (const d of EDGES) {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      p.setAttribute('class', 'bg-edge');
      p.style.animationDuration = pulse + 's';
      p.style.animationDelay = (-rand(0, 8)).toFixed(2) + 's';
      svg.appendChild(p);
    }
    for (const [cx, cy] of DOTS) {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', cx);
      c.setAttribute('cy', cy);
      c.setAttribute('r', '2.6');
      c.setAttribute('class', 'bg-dot');
      c.style.animationDuration = (parseFloat(pulse) * rand(0.6, 1.1)).toFixed(2) + 's';
      c.style.animationDelay = (-rand(0, 8)).toFixed(2) + 's';
      svg.appendChild(c);
    }

    layer.appendChild(svg);

    cubes.push({
      el: svg,
      x: rand(0, Math.max(1, vw - 220)),
      y: rand(0, Math.max(1, vh - 210)),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      rot,
      spin,
      scale,
      hw: 100 * scale,
      hh: 95 * scale
    });
  }

  if (reduce) {
    // 减弱动效：静止摆放，不跑动画循环
    for (const c of cubes) {
      c.el.style.transform = 'translate3d(' + c.x + 'px,' + c.y + 'px,0) rotate(' + c.rot + 'deg) scale(' + c.scale + ')';
    }
    return;
  }

  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const w = layer.clientWidth;
    const h = layer.clientHeight;

    for (const c of cubes) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.spin * dt;

      // 触边反弹
      if (c.x < -c.hw * 0.2) { c.x = -c.hw * 0.2; c.vx = Math.abs(c.vx); }
      if (c.x > w - c.hw * 0.8) { c.x = w - c.hw * 0.8; c.vx = -Math.abs(c.vx); }
      if (c.y < -c.hh * 0.2) { c.y = -c.hh * 0.2; c.vy = Math.abs(c.vy); }
      if (c.y > h - c.hh * 0.8) { c.y = h - c.hh * 0.8; c.vy = -Math.abs(c.vy); }

      c.el.style.transform = 'translate3d(' + c.x.toFixed(1) + 'px,' + c.y.toFixed(1) + 'px,0) rotate(' +
        c.rot.toFixed(2) + 'deg) scale(' + c.scale.toFixed(3) + ')';
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
