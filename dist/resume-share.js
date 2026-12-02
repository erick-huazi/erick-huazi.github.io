for (const details of document.querySelectorAll('.reader-share')) {
  const button = details.querySelector('button');
  const input = details.querySelector('input');
  const status = details.querySelector('[role="status"]');
  let attempt = 0;
  button.hidden = false;
  details.addEventListener('toggle', () => {
    if (!details.open) {
      attempt++;
      status.textContent = '';
    }
  });
  button.addEventListener('click', async () => {
    const current = ++attempt;
    try {
      await navigator.clipboard.writeText(input.value);
      if (current === attempt && details.open) status.textContent = '项目链接已复制。';
    } catch {
      if (current !== attempt || !details.open) return;
      if (document.activeElement === button || document.activeElement === document.body) {
        input.focus();
        input.select();
        status.textContent = '链接已选中，可使用系统复制功能。';
      } else {
        status.textContent = '请从链接框复制项目地址。';
      }
    }
  });
}
