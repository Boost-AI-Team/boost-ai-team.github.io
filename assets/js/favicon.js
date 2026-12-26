/* 标签页图标：按系统深浅色切换（浏览器不支持 SVG 内置 media query 时也能生效） */
(() => {
  const link = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
  if (!link) return;

  const dark = window.matchMedia('(prefers-color-scheme: dark)');
  const apply = () => {
    link.href = dark.matches ? 'assets/img/favicon-dark.svg' : 'assets/img/favicon.svg';
  };

  apply();
  dark.addEventListener('change', apply);
})();
