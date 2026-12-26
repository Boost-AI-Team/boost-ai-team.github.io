// 打开 Boost Connecter 的弹窗并等待动画结束（供截图使用）
(async () => {
  const btn = document.querySelector('.card-hit[data-modal="connecter"]');
  if (!btn) return 'no trigger';
  btn.click();
  await new Promise((r) => setTimeout(r, 450));
  const m = document.getElementById('modal');
  return JSON.stringify({ hidden: m.hidden, isOpen: m.classList.contains('is-open'), title: m.querySelector('.modal-title').textContent });
})()
