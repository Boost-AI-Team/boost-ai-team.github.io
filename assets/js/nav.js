/* 右侧导航：选择框跟随鼠标，加减速滑到对应项 */
(() => {
  const nav = document.querySelector('.site-nav');
  if (!nav) return;

  const indicator = nav.querySelector('.nav-indicator');
  const links = Array.from(nav.querySelectorAll('[data-nav]'));
  const current = nav.querySelector('.is-current') || links[0];
  if (!indicator || !links.length) return;

  const move = (el) => {
    if (!el) return;
    indicator.style.width = el.offsetWidth + 'px';
    indicator.style.transform = 'translateX(' + el.offsetLeft + 'px)';
  };

  links.forEach((link) => {
    link.addEventListener('mouseenter', () => move(link));
    link.addEventListener('focus', () => move(link));
  });

  // 离开导航区域回到当前页对应项
  nav.addEventListener('mouseleave', () => move(current));
  window.addEventListener('resize', () => move(current));

  move(current);
  requestAnimationFrame(() => nav.classList.add('is-ready'));
})();
