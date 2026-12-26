// 布局探针：在指定视口宽度下检查溢出与关键栅格状态
(() => {
  const de = document.documentElement;
  const cs = (sel) => {
    const el = document.querySelector(sel);
    return el ? getComputedStyle(el) : null;
  };
  const wide = [];
  document.querySelectorAll('body *').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && (r.right > de.clientWidth + 1 || r.left < -1)) {
      wide.push(el.tagName + '.' + (el.className || '').toString().split(' ')[0]);
    }
  });
  return JSON.stringify({
    scrollWidth: de.scrollWidth,
    clientWidth: de.clientWidth,
    horizontalOverflow: de.scrollWidth > de.clientWidth,
    overflowNodes: wide.slice(0, 8),
    heroCols: cs('.hero-grid') ? cs('.hero-grid').gridTemplateColumns : null,
    featureCols: cs('.grid-3') ? cs('.grid-3').gridTemplateColumns : null,
    platformCols: cs('.platform') ? cs('.platform').gridTemplateColumns : null,
    navDisplay: cs('.site-nav') ? cs('.site-nav').display : null,
    toggleDisplay: cs('.nav-toggle') ? cs('.nav-toggle').display : null,
    headerPosition: cs('.site-header') ? cs('.site-header').position : null,
    sections: document.querySelectorAll('section[data-section]').length
  });
})()
