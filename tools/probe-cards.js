// 卡片探针：列数、圆角、图标加载状态
(() => {
  const cards = Array.from(document.querySelectorAll('.card'));
  const grid = getComputedStyle(document.querySelector('.cards'));
  return JSON.stringify({
    cardCount: cards.length,
    gridCols: grid.gridTemplateColumns,
    gap: grid.gap,
    radius: cards.map((c) => getComputedStyle(c).borderRadius),
    lefts: cards.map((c) => Math.round(c.getBoundingClientRect().left)),
    tops: cards.map((c) => Math.round(c.getBoundingClientRect().top)),
    sizes: cards.map((c) => { const r = c.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); }),
    names: cards.map((c) => c.querySelector('.card-name').textContent.trim()),
    icons: cards.map((c) => {
      const img = c.querySelector('.card-icon img');
      const r = img.getBoundingClientRect();
      return {
        src: img.getAttribute('src'),
        loaded: img.complete && img.naturalWidth > 0,
        natural: img.naturalWidth + 'x' + img.naturalHeight,
        box: Math.round(r.width) + 'x' + Math.round(r.height)
      };
    })
  });
})()
