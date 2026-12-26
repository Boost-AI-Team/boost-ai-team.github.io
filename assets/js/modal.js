/* 弹窗：外壳共用，内容按产品从各自的 <template> 注入 */
(() => {
  const modal = document.getElementById('modal');
  if (!modal) return;

  const panel = modal.querySelector('.modal-panel');
  const title = modal.querySelector('.modal-title');
  const body = modal.querySelector('.modal-body');
  let lastFocus = null;

  const open = (trigger) => {
    lastFocus = trigger;
    if (trigger.dataset.name) title.textContent = trigger.dataset.name;

    // 按 data-modal 取对应产品的模板，互不干扰
    const key = trigger.dataset.modal;
    const tpl = key ? document.querySelector('template[data-modal="' + key + '"]') : null;
    body.replaceChildren();
    if (tpl) body.appendChild(tpl.content.cloneNode(true));

    modal.hidden = false;
    // 后台标签里 requestAnimationFrame 会被节流，加定时兜底保证弹窗一定能显示
    requestAnimationFrame(() => modal.classList.add('is-open'));
    setTimeout(() => modal.classList.add('is-open'), 32);
    document.body.style.overflow = 'hidden';
    panel.focus();
  };

  const close = () => {
    if (modal.hidden) return;
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
    let done = false;
    const hide = () => { if (done) return; done = true; modal.hidden = true; };
    panel.addEventListener('transitionend', (e) => { if (e.propertyName === 'opacity') hide(); }, { once: true });
    setTimeout(hide, 260);
    if (lastFocus) lastFocus.focus();
  };

  document.querySelectorAll('.card-hit:not([disabled])').forEach((btn) => {
    btn.addEventListener('click', () => open(btn));
  });

  modal.querySelectorAll('[data-close]').forEach((el) => {
    el.addEventListener('click', close);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });
})();
