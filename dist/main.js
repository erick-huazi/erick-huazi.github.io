'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const contactEmail = 'zjh_fxh@163.com';
const contactPhone = '17621988864';
const contactWechat = 'ErickX1024';
const siteUrl = 'https://erick-huazi.github.io/';
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('motion-paused');
const menu = $('.menu');
const nav = $('#nav-links');
function closeMenu(returnFocus = false) { menu.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); if (returnFocus) menu.focus(); }
menu.addEventListener('click', () => { const open = menu.getAttribute('aria-expanded') !== 'true'; menu.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open); });
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => closeMenu()));
document.addEventListener('keydown', event => { if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') closeMenu(true); });
document.addEventListener('click', event => { if (!event.target.closest('.nav')) closeMenu(); });
matchMedia('(min-width: 761px)').addEventListener('change', event => { if (event.matches) closeMenu(); });
document.documentElement.classList.add('js');
let toastTimer;
function notify(message) { const toast = $('#toast'); toast.textContent = message; toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 3600); }
let copyOrigin;
let pendingCopy;
document.addEventListener('focusin', event => {
  // Moving into or out of a dialog abandons clipboard prompts from the previous view.
  if (pendingCopy && event.target.closest('dialog') !== pendingCopy.dialog) pendingCopy = null;
});
const copyFeedback = new WeakMap();
function markCopied(origin) {
  if (!(origin instanceof HTMLElement) || !origin.matches('[data-copy-email],[data-copy-phone],[data-copy-wechat]')) return;
  clearTimeout(copyFeedback.get(origin));
  origin.dataset.copied = 'true';
  copyFeedback.set(origin, setTimeout(() => { delete origin.dataset.copied; copyFeedback.delete(origin); }, 2200));
}
async function copyText(text, origin = document.activeElement, isCurrent = () => true) {
  const request = { dialog: origin?.closest('dialog') ?? null };
  pendingCopy = request;
  const acceptsResult = () => pendingCopy === request && isCurrent();
  try {
    await navigator.clipboard.writeText(text);
    if (!acceptsResult()) return 'superseded';
    markCopied(origin); notify('已复制，可以粘贴使用。'); return 'copied';
  } catch {
    if (!acceptsResult()) return 'superseded';
    const dialog = $('#copy-dialog'), value = $('#copy-value');
    copyOrigin = origin;
    value.value = text;
    const short = text.length <= 120 && !text.includes('\n');
    dialog.dataset.copySize = short ? 'short' : 'long';
    value.rows = short ? 3 : 9;
    dialog.showModal();
    value.focus(); value.select();
    return 'manual';
  } finally {
    if (pendingCopy === request) pendingCopy = null;
  }
}
$('#close-copy').addEventListener('click', () => $('#copy-dialog').close());
$('#copy-dialog').addEventListener('close', () => copyOrigin?.focus());
$$('[data-copy-email]').forEach(button => { button.addEventListener('click', () => copyText(contactEmail, button)); button.hidden = false; });
$$('[data-copy-phone]').forEach(button => { button.addEventListener('click', () => copyText(contactPhone, button)); button.hidden = false; });
const wechatDialog = $('#wechat-dialog');
let wechatOrigin;
let wechatSession = 0;
$$('[data-copy-wechat]').forEach(button => {
  button.addEventListener('click', async () => {
    const fromDialog = button.closest('#wechat-dialog');
    const session = wechatSession;
    // Clipboard permissions may resolve after the dialog has been closed or reopened.
    const isCurrent = () => !fromDialog || (wechatDialog.open && session === wechatSession);
    const result = await copyText(contactWechat, button, isCurrent);
    if (result === 'copied' && fromDialog && isCurrent()) $('#wechat-copy-status').textContent = '微信号已复制，可切换到微信添加好友。';
  });
  button.hidden = false;
});
if (typeof wechatDialog.showModal === 'function') {
  $$('[data-open-wechat]').forEach(button => {
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-controls', wechatDialog.id);
    button.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      wechatSession += 1;
      wechatOrigin = button.closest('#nav-links') && matchMedia('(max-width:760px)').matches ? menu : button;
      closeMenu();
      $('#wechat-copy-status').textContent = '复制微信号，在微信中搜索添加。';
      const qr = wechatDialog.querySelector('[data-qr-src]');
      if (!qr.hasAttribute('src')) qr.src = qr.dataset.qrSrc;
      wechatDialog.showModal();
      wechatDialog.scrollTop = 0;
    });
  });
}
$('#close-wechat').addEventListener('click', () => wechatDialog.close());
wechatDialog.addEventListener('close', () => {
  if (wechatDialog.open) return;
  wechatSession += 1;
  wechatOrigin?.focus();
});
wechatDialog.addEventListener('click', event => { if (event.target === wechatDialog) { const r = wechatDialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) wechatDialog.close(); } });
// The original image links remain usable without dialog support or with modified clicks.
(() => {
  const projectViewer = $('#project-viewer');
  if (!projectViewer || typeof projectViewer.showModal !== 'function') return;
  let viewerImage = projectViewer.querySelector('img[data-viewer-src]');
  const viewerFrame = $('#project-viewer-frame');
  const viewerZoom = $('#project-viewer-zoom');
  const viewerCase = $('#project-viewer-case');
  const viewerCategory = $('#project-viewer-category');
  const viewerPosition = $('#project-viewer-position');
  const viewerOriginal = $('#project-viewer-original');
  const viewerVisit = $('#project-viewer-visit');
  const viewerDate = $('#project-viewer-date');
  const viewerAccess = $('#project-viewer-access');
  const viewerStatus = $('#project-viewer-status');
  const viewerNotes = $('#project-viewer-notes');
  const viewerRecovery = $('#project-viewer-recovery');
  const viewerRetry = $('#project-viewer-retry');
  const viewerThumbs = $('#project-viewer-thumbs');
  const viewerPicker = $('#project-viewer-picker');
  const viewerPrevious = $('#project-viewer-prev');
  const viewerNext = $('#project-viewer-next');
  const viewerClose = $('#close-project-viewer');
  const viewerHint = $('#project-viewer-hint');
  if (![viewerImage, viewerFrame, viewerZoom, viewerCase, viewerCategory, viewerPosition,
    viewerOriginal, viewerVisit, viewerDate, viewerAccess, viewerStatus, viewerThumbs,
    viewerPrevious, viewerNext, viewerClose, viewerNotes, viewerRecovery, viewerRetry, viewerPicker].every(Boolean)) return;
  viewerNotes.open = matchMedia('(min-width: 900px), (min-width: 600px) and (max-height: 540px)').matches;

  const items = $$('[data-open-project-viewer]').map(link => {
    const card = link.closest('.case-row');
    const image = card?.querySelector('.case-artwork img');
    const title = card?.querySelector('h3')?.textContent.trim();
    const date = card?.querySelector('.case-image-label time');
    const visit = card?.querySelector('.case-footer .btn')?.href;
    const width = Number(image?.getAttribute('width'));
    const height = Number(image?.getAttribute('height'));
    if (!image || !title || !visit || !Number.isFinite(width) || !Number.isFinite(height)
      || width <= 0 || height <= 0) return null;
    const smallSource = image.closest('picture')?.querySelector('source[type="image/webp"]')
      ?.getAttribute('srcset')?.split(',')[0]?.trim().split(/\s+/)[0];
    return {
      link, caseId: card.id, src: link.href, title, width, height, alt: image.alt,
      thumbnail: image.currentSrc || (smallSource ? new URL(smallSource, document.baseURI).href : image.src),
      category: card.querySelector('.case-eyebrow>span:first-child')?.textContent.trim() || 'PRODUCT SCREEN',
      dateTime: date?.dateTime || '', dateLabel: date?.textContent.trim() || '', visit,
      access: [card.querySelector('.case-access-note'), card.querySelector('.case-snapshot-note')].filter(Boolean).map(note => note.textContent.trim()).join(' ')
    };
  }).filter(Boolean);
  if (!items.length) return;

  let viewerOrigin;
  let activeIndex = -1;
  let loadRequest = 0;
  let settledRequest = 0;
  let thumbnailsBuilt = false;
  let mousePan = null;
  let suppressImageClick = false;
  const fitHint = '点图放大该处，左右滑动或用方向键切换实屏。';

  function resetProjectView() {
    stopMousePan();
    projectViewer.classList.remove('is-zoomed');
    viewerZoom.setAttribute('aria-pressed', 'false');
    viewerZoom.textContent = '原尺寸';
    if (viewerHint) viewerHint.textContent = fitHint;
    viewerFrame.scrollTop = 0;
    viewerFrame.scrollLeft = 0;
  }

  function buildThumbnails() {
    if (thumbnailsBuilt) return;
    const fragment = document.createDocumentFragment();
    items.forEach((item, index) => {
      viewerPicker.add(new Option(item.title, String(index)));
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'viewer-thumb';
      button.dataset.viewerIndex = String(index);
      button.setAttribute('aria-label', `查看实屏：${item.title}`);
      button.setAttribute('aria-pressed', 'false');
      const image = document.createElement('img');
      image.src = item.thumbnail;
      image.alt = '';
      image.width = 72;
      image.height = 48;
      image.loading = 'lazy';
      image.decoding = 'async';
      const title = document.createElement('span');
      title.textContent = item.title;
      button.append(image, title);
      fragment.append(button);
    });
    viewerThumbs.replaceChildren(fragment);
    thumbnailsBuilt = true;
  }

  function finishImage(request, failed = false) {
    if (request !== loadRequest || settledRequest === request || !projectViewer.open) return;
    settledRequest = request;
    viewerFrame.setAttribute('aria-busy', 'false');
    if (failed || !viewerImage.naturalWidth) {
      viewerImage.hidden = true;
      viewerZoom.disabled = true;
      projectViewer.dataset.viewerState = 'error';
      viewerRecovery.hidden = false;
      viewerStatus.textContent = `${items[activeIndex].title} 实屏未能加载。可重新加载图片或继续切换作品。`;
      return;
    }
    viewerImage.width = viewerImage.naturalWidth;
    viewerImage.height = viewerImage.naturalHeight;
    projectViewer.style.setProperty('--viewer-image-width', `${viewerImage.naturalWidth}px`);
    viewerImage.hidden = false;
    viewerZoom.disabled = false;
    projectViewer.dataset.viewerState = 'ready';
    viewerStatus.textContent = `已显示 ${items[activeIndex].title}，第 ${activeIndex + 1} 张，共 ${items.length} 张。`;
  }

  function keepSelectedThumbVisible() {
    const button = viewerThumbs.querySelector('[aria-pressed="true"]');
    if (!button || viewerThumbs.scrollWidth <= viewerThumbs.clientWidth) return;
    const itemRect = button.getBoundingClientRect();
    const stripRect = viewerThumbs.getBoundingClientRect();
    if (itemRect.left < stripRect.left) viewerThumbs.scrollLeft += itemRect.left - stripRect.left;
    else if (itemRect.right > stripRect.right) viewerThumbs.scrollLeft += itemRect.right - stripRect.right;
  }

  function showItem(index) {
    activeIndex = (index + items.length) % items.length;
    const item = items[activeIndex];
    const request = ++loadRequest;
    viewerRecovery.hidden = true;
    resetProjectView();
    viewerCase.textContent = item.title;
    viewerCase.href = '#' + item.caseId;
    viewerCategory.textContent = item.category;
    viewerPosition.textContent = `${String(activeIndex + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
    viewerPicker.value = String(activeIndex);
    viewerOriginal.href = item.src;
    viewerVisit.href = item.visit;
    viewerDate.textContent = item.dateLabel;
    if (item.dateTime) viewerDate.dateTime = item.dateTime;
    else viewerDate.removeAttribute('datetime');
    viewerAccess.textContent = item.access;
    viewerAccess.hidden = !item.access;
    viewerFrame.setAttribute('aria-label', `${item.title} 实屏，聚焦后可用左右方向键切换图片`);
    viewerFrame.setAttribute('aria-busy', 'true');
    // Each request owns a new image node, so a queued event from an old source
    // cannot run a newer source's callback after a rapid switch.
    const nextImage = document.createElement('img');
    nextImage.dataset.viewerSrc = item.src;
    nextImage.decoding = 'async';
    viewerImage.onload = viewerImage.onerror = null;
    viewerImage.removeAttribute('src');
    viewerImage.replaceWith(nextImage);
    viewerImage = nextImage;
    viewerImage.hidden = true;
    viewerImage.width = item.width;
    viewerImage.height = item.height;
    viewerImage.alt = item.alt;
    viewerZoom.disabled = true;
    projectViewer.style.setProperty('--viewer-image-width', `${item.width}px`);
    projectViewer.dataset.viewerState = 'loading';
    viewerStatus.textContent = `正在加载 ${item.title} 实屏…`;
    viewerThumbs.querySelectorAll('[data-viewer-index]').forEach(button => {
      const selected = Number(button.dataset.viewerIndex) === activeIndex;
      button.setAttribute('aria-pressed', String(selected));

    });
    keepSelectedThumbVisible();
    viewerPrevious.disabled = viewerNext.disabled = items.length < 2;
    viewerImage.onload = () => finishImage(request);
    viewerImage.onerror = () => finishImage(request, true);
    viewerImage.src = item.src;
    if (viewerImage.complete) finishImage(request, !viewerImage.naturalWidth);
  }

  items.forEach((item, index) => {
    item.link.id ||= 'screenshot-from-' + item.caseId;
    item.link.setAttribute('aria-haspopup', 'dialog');
    item.link.setAttribute('aria-controls', 'project-viewer');
    item.link.setAttribute('aria-label', `查看实屏大图：${item.title}`);
    item.link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey
        || event.shiftKey || event.altKey || projectViewer.open) return;
      buildThumbnails();
      showItem(index);
      try { projectViewer.showModal(); } catch { return; }
      keepSelectedThumbVisible();
      event.preventDefault();
      viewerOrigin = item.link;
      document.body.classList.add('project-viewer-open');
      projectViewer.scrollTop = 0;
      if (viewerImage.complete) finishImage(loadRequest, !viewerImage.naturalWidth);
    });
  });
  viewerClose.addEventListener('click', () => projectViewer.close());
  viewerRetry.addEventListener('click', () => {
    if (projectViewer.dataset.viewerState !== 'error') return;
    viewerFrame.focus({ preventScroll: true });
    showItem(activeIndex);
  });
  viewerCase.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const origin = viewerOrigin;
    viewerOrigin = null;
    projectViewer.close();
    navigateToSection(items[activeIndex].caseId, true, origin);
  });
  viewerPrevious.addEventListener('click', () => showItem(activeIndex - 1));
  viewerPicker.addEventListener('change', () => {
    if (viewerPicker.selectedIndex >= 0) showItem(viewerPicker.selectedIndex);
  });
  viewerNext.addEventListener('click', () => showItem(activeIndex + 1));
  viewerThumbs.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest('[data-viewer-index]') : null;
    if (!button || !viewerThumbs.contains(button)) return;
    const index = Number(button.dataset.viewerIndex);
    if (Number.isInteger(index) && index >= 0 && index < items.length) showItem(index);
  });
  projectViewer.addEventListener('keydown', event => {
    if (event.key === 'Tab' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const controls = [...projectViewer.querySelectorAll('a[href],button:not([disabled]),select:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')]
        .filter(element => element.getClientRects().length && !element.closest('[hidden]'));
      const first = controls[0], last = controls[controls.length - 1];
      if ((event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
      return;
    }
    // Arrow shortcuts belong to the image region, not every button/link in the dialog.
    if (event.target !== viewerFrame && event.target !== projectViewer) return;
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey
      || projectViewer.classList.contains('is-zoomed') || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    showItem(activeIndex + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  // Touch navigation is only active at fit size; original-size images keep native panning.
  let touchStart = null;
  viewerFrame.addEventListener('touchstart', event => {
    if (event.touches.length !== 1) { suppressImageClick = true; touchStart = null; return; }
    if (projectViewer.classList.contains('is-zoomed')) { touchStart = null; return; }
    const touch = event.touches[0];
    touchStart = { x: touch.clientX, y: touch.clientY, id: touch.identifier, time: Date.now() };
  }, { passive: true });
  viewerFrame.addEventListener('touchcancel', () => { touchStart = null; suppressImageClick = true; }, { passive: true });
  viewerFrame.addEventListener('touchend', event => {
    const start = touchStart;
    touchStart = null;
    if (!start || event.touches.length || projectViewer.classList.contains('is-zoomed') || !projectViewer.open) return;
    const touch = [...event.changedTouches].find(point => point.identifier === start.id);
    if (!touch || Date.now() - start.time > 900) return;
    const dx = touch.clientX - start.x, dy = touch.clientY - start.y;
    if (Math.hypot(dx, dy) > 8) suppressImageClick = true;
    if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    showItem(activeIndex + (dx < 0 ? 1 : -1));
  }, { passive: true });
  function toggleImageZoom(x = 0.5, y = 0.5) {
    if (projectViewer.dataset.viewerState !== 'ready') return;
    const zoomed = projectViewer.classList.toggle('is-zoomed');
    viewerZoom.setAttribute('aria-pressed', String(zoomed));
    viewerZoom.textContent = zoomed ? '适应窗口' : '原尺寸';
    if (viewerHint) viewerHint.textContent = zoomed
      ? '拖动、滑动或用方向键查看细节；点图返回全图。'
      : fitHint;
    viewerFrame.setAttribute('aria-label', zoomed
      ? `${items[activeIndex].title} 实屏，可用方向键滚动查看原尺寸图片`
      : `${items[activeIndex].title} 实屏，聚焦后可用左右方向键切换图片`);
    if (zoomed) {
      // Account for frame borders and the scrollbars that appear at natural size.
      const image = viewerImage.getBoundingClientRect();
      const frame = viewerFrame.getBoundingClientRect();
      viewerFrame.scrollLeft += image.left + x * image.width - frame.left - viewerFrame.clientLeft - viewerFrame.clientWidth / 2;
      viewerFrame.scrollTop += image.top + y * image.height - frame.top - viewerFrame.clientTop - viewerFrame.clientHeight / 2;
      viewerFrame.focus({ preventScroll: true });
    } else viewerFrame.scrollTo(0, 0);
  }
  viewerZoom.addEventListener('click', () => toggleImageZoom());
  viewerFrame.addEventListener('click', event => {
    if (suppressImageClick || event.target !== viewerImage || event.button !== 0 || event.defaultPrevented
      || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const image = viewerImage.getBoundingClientRect();
    toggleImageZoom((event.clientX - image.left) / image.width, (event.clientY - image.top) / image.height);
  });

  function stopMousePan() {
    if (!mousePan) return;
    const { target, id } = mousePan;
    mousePan = null;
    projectViewer.classList.remove('is-panning');
    if (target.hasPointerCapture(id)) target.releasePointerCapture(id);
  }
  viewerFrame.addEventListener('dragstart', event => {
    if (event.target === viewerImage && mousePan) event.preventDefault();
  });
  viewerFrame.addEventListener('pointerdown', event => {
    suppressImageClick = !event.isPrimary;
    if (event.pointerType !== 'mouse' || event.button !== 0 || event.target !== viewerImage
      || !projectViewer.classList.contains('is-zoomed') || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    mousePan = { id:event.pointerId, target:viewerImage, x:event.clientX, y:event.clientY,
      left:viewerFrame.scrollLeft, top:viewerFrame.scrollTop };
    viewerImage.setPointerCapture(event.pointerId);
  });
  viewerFrame.addEventListener('pointermove', event => {
    if (!mousePan || event.pointerId !== mousePan.id) return;
    const dx = event.clientX - mousePan.x, dy = event.clientY - mousePan.y;
    if (!suppressImageClick && Math.hypot(dx, dy) < 5) return;
    suppressImageClick = true;
    projectViewer.classList.add('is-panning');
    viewerFrame.scrollTo(mousePan.left - dx, mousePan.top - dy);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    viewerFrame.addEventListener(type, event => { if (event.pointerId === mousePan?.id) stopMousePan(); });
  }
  projectViewer.addEventListener('close', () => {
    if (projectViewer.open) return;
    loadRequest += 1;
    viewerImage.onload = viewerImage.onerror = null;
    viewerImage.hidden = true;
    viewerImage.removeAttribute('src');
    viewerFrame.setAttribute('aria-busy', 'false');
    projectViewer.dataset.viewerState = 'idle';
    viewerStatus.textContent = '';
    document.body.classList.remove('project-viewer-open');
    resetProjectView();
    if (viewerOrigin?.isConnected) viewerOrigin.focus({ preventScroll: true });
  });
  projectViewer.addEventListener('click', event => {
    if (event.target !== projectViewer) return;
    const bounds = projectViewer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right
      || event.clientY < bounds.top || event.clientY > bounds.bottom) projectViewer.close();
  });
})();
$('#share-page').addEventListener('click', event => copyText(siteUrl, event.currentTarget));
$('#share-page').hidden = false;
const shareResume = $('#share-resume');
shareResume.addEventListener('click', () => copyText(new URL('resume/', siteUrl).href, shareResume));
shareResume.hidden = false;
for (const button of $$('.project-share')) {
  button.hidden = false;
  button.addEventListener('click', () => {
    const url = new URL(siteUrl);
    const view = $('[data-project-filter][aria-pressed="true"]')?.dataset.projectFilter;
    if (view === 'all' || view === 'archive') url.searchParams.set('view', view);
    url.hash = button.closest('.archive-detail-content, article').id;
    const from = location.href;
    copyText(url.href, button, () => location.href === from && button.getClientRects().length > 0);
  });
}
const form = $('#inquiry-form');
const inquiryDetails = $('#inquiry-details');
const output = $('#summary-output');
const outputPlaceholder = $('#summary-placeholder');
const nameField = $('#visitor-name');
const needField = $('#visitor-need');
const inquiryCopyButton = $('#copy-inquiry');
const inquiryCopyStatus = $('#inquiry-copy-status');
let inquiryCopyAttempt = 0;
let generatedBody = '';
let generatedFilename = '咨询需求.txt';
const serviceField = $('#service-select');
const referenceField = $('#inquiry-reference');
const defaultNeedPrompt = needField.placeholder;
const publicContext = $('#inquiry-public-context');
const includePublicCases = $('#include-public-cases');
function getIncomingCases() {
  if (location.hash !== '#inquiry-details') return [];
  const params = new URLSearchParams(location.search).getAll('cases');
  const ids = params.length === 1 ? params[0].split(',') : [];
  if (ids.length !== 2 || ids[0] === ids[1]) return [];
  const records = JSON.parse($('#inquiry-public-records').textContent);
  const pair = ids.map(id => records.find(record => record.id === id));
  return pair.every(Boolean) ? pair : [];
}
const incomingCases = getIncomingCases();
if (incomingCases.length) {
  const list = $('#inquiry-public-list');
  for (const record of incomingCases) {
    const li = document.createElement('li');
    const source = document.createElement('a');
    source.href = record.url;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    source.textContent = record.title;
    source.setAttribute('aria-label', record.title + '，打开原文（新标签页）');
    const provider = document.createElement('small');
    provider.textContent = record.provider;
    li.append(source, provider);
    list.append(li);
  }
  publicContext.hidden = false;
}
function publicCaseText() {
  if (!incomingCases.length || !includePublicCases.checked) return '';
  return ['想讨论的外部公开案例：', ...incomingCases.map(({provider, title, url}) => provider + ' · ' + title + '\n' + url)].join('\n');
}
const serviceOffers = new Map($$('.offer [data-service]').map(link => [link.dataset.service, link]));
const serviceOutline = $('#inquiry-service-outline');
const referenceOutline = $('#inquiry-reference-outline');
function updateInquiryOutlines() {
  const offer = serviceOffers.get(serviceField.value);
  serviceOutline.hidden = !offer;
  if (offer) serviceOutline.href = location.pathname + '#' + offer.closest('.offer-body').id;
  else serviceOutline.removeAttribute('href');
  const record = projectReferences.get(referenceField.value);
  referenceOutline.hidden = !record;
  if (record) {
    referenceOutline.href = location.pathname + new URL(record.url).hash;
    const caption = record.label === '过往实践' ? '查看职责与交付' : '查看所选作品';
    referenceOutline.querySelector('[data-reference-label]').textContent = caption;
    referenceOutline.setAttribute('aria-label', caption + '，' + record.title + '（新标签页）');
  } else {
    referenceOutline.removeAttribute('href');
    referenceOutline.removeAttribute('aria-label');
  }
}
const projectReferences = new Map();
const referenceGroups = new Map();
for (const link of $$('.case-inquiry')) {
  const project = link.closest('article');
  const archived = project.matches('.archive-item');
  const label = archived ? '过往实践' : '参考作品';
  const title = project.querySelector('h3').textContent.trim();
  const url = archived ? siteUrl + '?view=archive#' + project.querySelector('.archive-detail-content').id : siteUrl + '#' + project.id;
  if (!referenceGroups.has(label)) {
    const group = document.createElement('optgroup');
    group.label = label;
    referenceField.append(group);
    referenceGroups.set(label, group);
  }
  referenceGroups.get(label).append(new Option(title, project.id));
  projectReferences.set(project.id, { label, title, url, prompt:link.dataset.prompt, linkLabel:archived ? '职责与交付' : '作品链接' });
}
$('#reference-field').hidden = false;
const inquirySources = new Map($$('[data-inquiry-source][data-service]').map(link => [link.dataset.inquirySource, link]));
const manualInquiryChoices = new Set();
let currentInquirySource = null;
function updateInquiryContext(keptChoice = false) {
  const record = projectReferences.get(referenceField.value);
  needField.placeholder = record?.prompt || serviceOffers.get(serviceField.value)?.dataset.prompt || defaultNeedPrompt;
  updateInquiryOutlines();
  const reference = record ? `，${record.label}为「${record.title}」` : '';
  $('#form-status').textContent = `已选择「${serviceField.value}」${reference}。${keptChoice ? '已保留你在表单中手选的内容。' : ''}`;
}
function inquirySourceReference(link) {
  return projectReferences.has(link.dataset.inquirySource) ? link.dataset.inquirySource : '';
}
function inquiryLocation() {
  const url = new URL(location.href);
  const link = currentInquirySource;
  if (link && serviceField.value === link.dataset.service && referenceField.value === inquirySourceReference(link)) {
    url.searchParams.set('inquiry', link.dataset.inquirySource);
  } else url.searchParams.delete('inquiry');
  return url;
}
function applyInquirySource(link) {
  currentInquirySource = link;
  let changed = false;
  let keptChoice = false;
  for (const [field, value] of [[serviceField, link.dataset.service], [referenceField, inquirySourceReference(link)]]) {
    if (field.value === value) continue;
    if (manualInquiryChoices.has(field)) keptChoice = true;
    else {
      field.value = value;
      changed = true;
    }
  }
  if (changed) invalidateSummary();
  if (changed || keptChoice || !generatedBody) updateInquiryContext(keptChoice);
}
function restoreInquiryHash() {
  if (location.hash === '#inquiry-details') inquiryDetails.open = true;
}
function restoreInquirySource() {
  if (location.hash !== '#inquiry-details') return;
  restoreInquiryHash();
  const sources = new URLSearchParams(location.search).getAll('inquiry');
  currentInquirySource = sources.length === 1 ? inquirySources.get(sources[0]) : null;
  if (currentInquirySource) applyInquirySource(currentInquirySource);
  const url = inquiryLocation();
  if (url.href !== location.href) history.replaceState(history.state, '', url);
}
restoreInquirySource();
updateInquiryOutlines();
window.addEventListener('hashchange', restoreInquiryHash);
window.addEventListener('popstate', restoreInquirySource);
// A same-hash click does not emit hashchange; open the existing tool before
// native anchor navigation without changing or submitting the visitor's text.
document.addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const link = event.target instanceof Element ? event.target.closest('a[href="#inquiry-details"]') : null;
  if (link) inquiryDetails.open = true;
});
const requiredInquiryFields = new Map([
  [nameField, '请填写你的称呼。'],
  [needField, '请简单描述希望解决的问题。']
]);
function validateInquiryField(field) {
  const error = document.getElementById(field.id + '-error');
  field.setCustomValidity(field.value.trim() ? '' : requiredInquiryFields.get(field));
  error.textContent = field.validationMessage;
  error.hidden = field.validity.valid;
  if (error.hidden) field.removeAttribute('aria-invalid');
  else field.setAttribute('aria-invalid', 'true');
}
function invalidateSummary(event) {
  resetInquiryCopy();
  if (generatedBody) { generatedBody = ''; output.hidden = true; outputPlaceholder.hidden = false; $('#summary-text').value = ''; $('#email-draft').href = `mailto:${contactEmail}`; $('#form-status').textContent = '内容已修改，请重新整理需求后发送。'; }
  $('#need-count').textContent = `${needField.value.length} / 1500`;
  if (event?.target.getAttribute('aria-invalid') === 'true') validateInquiryField(event.target);
}
inquiryDetails.addEventListener('toggle', () => { if (!inquiryDetails.open) resetInquiryCopy(); });
form.addEventListener('input', invalidateSummary);
form.addEventListener('change', invalidateSummary);
for (const field of [serviceField, referenceField]) {
  field.addEventListener('change', () => {
    manualInquiryChoices.add(field);
    updateInquiryContext();
    const url = inquiryLocation();
    if (location.hash === '#inquiry-details' && url.href !== location.href) history.replaceState(history.state, '', url);
  });
}
for (const link of inquirySources.values()) {
  link.id ||= 'inquiry-from-' + link.dataset.inquirySource;
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    inquiryDetails.open = true;
    applyInquirySource(link);
    navigateToSection(inquiryDetails.id, true, link, inquiryLocation());
  });
}
form.addEventListener('submit', event => {
  event.preventDefault();
  for (const field of requiredInquiryFields.keys()) validateInquiryField(field);
  const firstInvalid = form.querySelector(':invalid');
  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }
  const data = new FormData(form);
  const name = nameField.value.trim(), service = String(data.get('service'));
  const record = projectReferences.get(referenceField.value);
  const referenceLine = record ? `${record.label}：${record.title}\n${record.linkLabel}：${record.url}` : '';
  const mode = data.get('mode');
  const timing = String(data.get('timing')).trim();
  const preferences = [mode && `希望的沟通方式：${mode}`, timing && `期望时间：${timing}`].filter(Boolean).join('\n');
  generatedBody = [
    '张建华你好，', `我是 ${name}，想咨询「${service}」。`,
    referenceLine, `我的需求：\n${needField.value.trim()}`, preferences,
    publicCaseText(), '请告知合适的沟通时间、合作范围及费用。谢谢！'
  ].filter(Boolean).join('\n\n');
  generatedFilename = `咨询需求-${service}.txt`;
  resetInquiryCopy();
  $('#summary-text').value = generatedBody;
  const subject = encodeURIComponent(`合作咨询｜${service}｜${name}`);
  const fullLink = `mailto:${contactEmail}?subject=${subject}&body=${encodeURIComponent(generatedBody)}`;
  const long = fullLink.length > 1800;
  $('#email-draft').href = long ? `mailto:${contactEmail}?subject=${subject}` : fullLink;
  $('#email-draft').textContent = long ? '打开空白邮件 ↗' : '打开邮件 ↗';
  $('#email-help').textContent = long ? '需求较长：先复制全文，再打开邮件粘贴发送，避免邮件软件截断。也可下载文本作为附件。' : '可以直接打开邮件软件发送；也可复制全文，通过微信发送给我。';
  outputPlaceholder.hidden = true;
  output.hidden = false;
  $('#form-status').textContent = '需求已整理，尚未发送。';
  $('#summary-title').focus({ preventScroll: true });
  $('#summary-title').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
});
$('#edit-inquiry').addEventListener('click', () => {
  needField.focus({ preventScroll: true });
  needField.closest('label').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
});
function resetInquiryCopy() {
  inquiryCopyAttempt += 1;
  inquiryCopyButton.textContent = '复制全文';
  delete inquiryCopyButton.dataset.copied;
  inquiryCopyStatus.textContent = '';
}
inquiryCopyButton.addEventListener('click', async () => {
  if (!generatedBody) return;
  const bodyToCopy = generatedBody;
  resetInquiryCopy();
  const attempt = inquiryCopyAttempt;
  const result = await copyText(bodyToCopy, inquiryCopyButton, () => inquiryDetails.open && bodyToCopy === generatedBody && attempt === inquiryCopyAttempt);
  if (bodyToCopy !== generatedBody || attempt !== inquiryCopyAttempt) return;
  if (result === 'copied') {
    inquiryCopyButton.textContent = '已复制全文';
    inquiryCopyButton.dataset.copied = 'true';
    inquiryCopyStatus.textContent = '全文已复制。可粘贴到微信或邮件中发送。';
  } else if (result === 'manual') inquiryCopyStatus.textContent = '自动复制未完成，可在弹窗中手动复制全文。';
});
$('#download-inquiry').addEventListener('click', () => {
  if (!generatedBody) return;
  const url = URL.createObjectURL(new Blob(['\uFEFF' + generatedBody], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = generatedFilename; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
  notify('已生成需求文本，尚未发送。');
});
form.noValidate = true;
$('#generate-inquiry').disabled = false;
$('#inquiry-unavailable').hidden = true;
// Project index: native buttons remain keyboard accessible; all content exists without JS.
const projectFilters = $$('[data-project-filter]');
const archivedProjects = $('#project-archive');
const liveProjectList = $('.case-list');
const projectDirectory = $('.project-directory');
const liveProjects = [...liveProjectList.querySelectorAll('.case-row')];
const projectCounts = { live: liveProjects.length, archive: archivedProjects.querySelectorAll('.archive-item').length };
projectCounts.all = projectCounts.live + projectCounts.archive;
projectFilters.forEach(button => {
  const count = button.querySelector('span');
  if (count) count.textContent = String(projectCounts[button.dataset.projectFilter] || 0).padStart(2, '0');
});
// This reading index observes the existing cards; passive scrolling never changes
// the URL or focus. One queued frame reads all card positions together.
const workReadingIndex = (() => {
  const layout = $('#work-layout');
  const index = $('#work-index');
  const scroller = index?.querySelector('.work-index-links');
  const toggle = index?.querySelector('#work-index-toggle');
  const currentName = toggle?.querySelector('[data-work-current]');
  const position = index?.querySelector('[data-work-position]');
  const fixedNav = $('.nav');
  const records = [...(index?.querySelectorAll('a[data-work-link]') || [])].map(link => {
    const card = document.getElementById(link.hash.slice(1));
    return card ? { link, card, archive: archivedProjects.contains(card) } : null;
  }).filter(Boolean);
  if (!layout || !index || !scroller || !toggle || !currentName || !records.length) {
    return { syncFilter() {}, prepareNavigation() {}, refresh() {}, restoreLinkFocus(link) { link.focus(); } };
  }

  const compactLayout = matchMedia('(max-width: 1279px)');
  const number = value => String(value).padStart(2, '0');
  let listed = records;
  let activeLink = null;
  let frame = 0;
  let nearby = false;
  let watchingScroll = false;
  let revealSelected = false;
  const setVariable = (name, value) => {
    if (layout.style.getPropertyValue(name) !== value) layout.style.setProperty(name, value);
  };

  const menuOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  const closeIndex = () => toggle.setAttribute('aria-expanded', 'false');
  const mobileBar = $('.mobile-contact');
  function menuRoom() {
    const bar = mobileBar?.getBoundingClientRect();
    const bottom = bar?.height ? Math.min(innerHeight, bar.top) : innerHeight;
    return Math.floor(bottom - toggle.getBoundingClientRect().bottom - 8);
  }
  function openIndex() {
    toggle.setAttribute('aria-expanded', 'true');
    if (menuRoom() < scroller.scrollHeight + 2) {
      index.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    setVariable('--work-menu-room', Math.max(48, menuRoom()) + 'px');
    if (activeLink) revealCurrentLink(activeLink);
  }
  toggle.hidden = false;
  toggle.addEventListener('click', () => { if (menuOpen()) closeIndex(); else openIndex(); });
  index.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !menuOpen()) return;
    event.preventDefault();
    closeIndex();
    toggle.focus();
  });
  index.addEventListener('click', event => {
    if (event.target.closest('[data-work-link]') && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) closeIndex();
  }, true);
  const dismissOutside = event => { if (menuOpen() && !index.contains(event.target)) closeIndex(); };
  document.addEventListener('click', dismissOutside);
  document.addEventListener('focusin', dismissOutside);
  compactLayout.addEventListener('change', () => {
    closeIndex();
    if (compactLayout.matches && scroller.contains(document.activeElement)) toggle.focus({ preventScroll: true });
    else if (!compactLayout.matches && document.activeElement === toggle) activeLink?.focus({ preventScroll: true });
  });

  function readOffsets() {
    const navHeight = Math.ceil(fixedNav?.getBoundingClientRect().height || 0);
    const indexHeight = index.hidden ? 0 : Math.ceil(index.getBoundingClientRect().height);
    return {
      top: navHeight + 14,
      anchor: navHeight + (compactLayout.matches ? indexHeight : 0) + 24,
      padding: Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
    };
  }

  function writeOffsets(offsets) {
    setVariable('--work-index-top', `${offsets.top}px`);
    setVariable('--work-anchor-offset', `${offsets.anchor}px`);
    setVariable('--work-scroll-padding', `${offsets.padding}px`);
  }

  function clearPosition() {
    records.forEach(record => record.link.removeAttribute('aria-current'));
    activeLink = null;
    currentName.textContent = '';
    if (position) position.textContent = `— / ${number(listed.length)}`;
    setVariable('--work-progress', '0');
  }

  function revealCurrentLink(link) {
    if (!scroller.clientHeight || scroller.scrollHeight <= scroller.clientHeight) return;
    const visible = scroller.getBoundingClientRect();
    const current = link.getBoundingClientRect();
    if (current.top < visible.top) scroller.scrollTop += current.top - visible.top;
    else if (current.bottom > visible.bottom) scroller.scrollTop += current.bottom - visible.bottom;
  }

  function measure() {
    frame = 0;
    if (document.hidden) return;
    const ensureVisible = revealSelected;
    revealSelected = false;
    const offsets = readOffsets();
    const measured = listed.flatMap((record, recordIndex) => {
      if (record.archive && !archivedProjects.open) return [];
      const rect = record.card.getBoundingClientRect();
      return rect.height && rect.width ? [{ record, recordIndex, rect }] : [];
    });
    writeOffsets(offsets);
    if (!measured.length) { clearPosition(); return; }
    let current = measured[0];
    for (const item of measured) {
      if (item.rect.top <= offsets.anchor + 1) current = item;
    }
    const following = measured.find(item => item.rect.top > offsets.anchor + 1);
    if (following && current.rect.bottom < offsets.anchor
      && following.rect.top - offsets.anchor < offsets.anchor - current.rect.bottom) current = following;
    const changed = activeLink !== current.record.link;
    if (changed) {
      activeLink?.removeAttribute('aria-current');
      activeLink = current.record.link;
      activeLink.setAttribute('aria-current', 'location');
      currentName.textContent = activeLink.querySelector('strong').textContent;
      if (position) position.textContent = `${number(current.recordIndex + 1)} / ${number(listed.length)}`;
    }
    const start = measured[0].rect.top;
    const span = measured[measured.length - 1].rect.bottom - start;
    const progress = span > 0 ? Math.max(0, Math.min(1, (offsets.anchor - start) / span)) : 0;
    setVariable('--work-progress', progress.toFixed(4));
    if (menuOpen()) setVariable('--work-menu-room', Math.max(48, menuRoom()) + 'px');
    if ((changed || ensureVisible) && !scroller.contains(document.activeElement)) revealCurrentLink(current.record.link);
  }

  function refresh(force = true) {
    if (document.hidden || (!force && !nearby)) return;
    revealSelected ||= force;
    if (!frame) frame = requestAnimationFrame(measure);
  }

  const onScroll = () => refresh(false);
  function setNearby(value) {
    nearby = value;
    if (nearby && !watchingScroll) {
      window.addEventListener('scroll', onScroll, { passive: true });
      watchingScroll = true;
    } else if (!nearby && watchingScroll) {
      window.removeEventListener('scroll', onScroll);
      watchingScroll = false;
    }
    if (nearby) refresh();
  }
  if ('IntersectionObserver' in window) {
    const proximity = new IntersectionObserver(entries => {
      setNearby(entries.some(entry => entry.isIntersecting));
    }, { rootMargin: '300px 0px', threshold: 0 });
    proximity.observe(layout);
  } else setNearby(true);
  if ('ResizeObserver' in window) {
    const sizes = new ResizeObserver(() => refresh());
    [fixedNav, index, liveProjectList, archivedProjects].filter(Boolean).forEach(element => sizes.observe(element));
  }
  window.addEventListener('resize', () => refresh(), { passive: true });
  window.addEventListener('hashchange', () => refresh());
  window.addEventListener('pageshow', () => refresh());
  layout.addEventListener('toggle', () => refresh(), true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(frame); frame = 0; }
    else refresh();
  });

  return {
    syncFilter(value) {
      closeIndex();
      listed = records.filter(record => value === 'all' || record.archive === (value === 'archive'));
      records.forEach(record => { record.link.hidden = !listed.includes(record); });
      index.querySelector('[data-work-index-title]').textContent = {
        live: '应用目录', archive: '过往实践目录', all: '全部作品目录'
      }[value];
      clearPosition();
      refresh();
    },
    prepareNavigation() { writeOffsets(readOffsets()); },
    restoreLinkFocus(link) {
      if (compactLayout.matches) openIndex();
      revealCurrentLink(link);
      link.focus({ preventScroll: true });
    },
    refresh
  };
})();
function projectDeparture(origin) {
  const expanded = $$('.archive-item .project-details[open]').map(details => details.closest('article').id);
  const services = $$('.service-card[open] .offer-body').map(body => body.id);
  return { y: scrollY, width: innerWidth, archiveOpen: archivedProjects.open, expanded, services, focusId: origin?.id || null };
}
function pushProjectLocation(url, departure, arrival) {
  if (url.href === location.href) return;
  // A fragment entry created with pushState can restore its anchor instead of
  // the reading position. Record it only when leaving via a portfolio control.
  history.replaceState({ ...history.state, workReturn: departure }, '');
  history.pushState(arrival, '', url);
}
function setProjectFilter(value, origin) {
  const departure = origin && projectDeparture(origin);
  if (!['live', 'archive', 'all'].includes(value)) value = 'live';
  projectFilters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.projectFilter === value)));
  liveProjects.forEach(project => { project.hidden = value === 'archive'; });
  liveProjectList.hidden = value === 'archive';
  projectDirectory.hidden = value === 'archive';
  archivedProjects.hidden = value === 'live';
  if (value !== 'live') archivedProjects.open = true;
  workReadingIndex.syncFilter(value);
  $('#project-count').textContent = value === 'live' ? `${projectCounts.live} 个作品条目` : value === 'archive' ? `${projectCounts.archive} 个过往项目实践` : `共 ${projectCounts.all} 个作品条目`;
  if (origin) {
    const url = new URL(location.href);
    if (value === 'live') url.searchParams.delete('view'); else url.searchParams.set('view', value);
    url.hash = 'work';
    pushProjectLocation(url, departure, { workFocus: origin.id });
  }
}
projectFilters.forEach(button => {
  button.id ||= 'work-filter-' + button.dataset.projectFilter;
  button.addEventListener('click', () => setProjectFilter(button.dataset.projectFilter, button));
});
$('.project-filter').hidden = false;
setProjectFilter(new URLSearchParams(location.search).get('view') || 'live');
function revealProject(id) {
  const target = document.getElementById(id);
  if (!target) return null;
  if (target.matches('.offer-body')) target.closest('details').open = true;
  if (target === archivedProjects || target.closest('.archive-item')) {
    if (archivedProjects.hidden) setProjectFilter('archive');
    archivedProjects.open = true;
    const details = target.closest('.project-details');
    if (details) details.open = true;
  }
  else if (target.matches('.case-row') && target.hidden) setProjectFilter('live');
  return target;
}
function sectionStart(target) {
  return target.matches('.offer-body') ? target.closest('details').querySelector('summary') : target;
}
function focusProjectTarget(target) {
  target = sectionStart(target);
  if (target.matches('summary')) {
    target.focus({ preventScroll: true });
    return;
  }
  const heading = target.matches('details') ? target.querySelector('summary') : target.querySelector('h2,h3') || target;
  if (!heading.matches('summary')) heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}
function navigateToSection(id, moveFocus = false, origin = document.activeElement, url = new URL(location.href)) {
  const departure = projectDeparture(origin);
  const target = revealProject(id);
  if (!target) return;
  workReadingIndex.prepareNavigation();
  const filter = projectFilters.find(button => button.getAttribute('aria-pressed') === 'true')?.dataset.projectFilter || 'live';
  if (filter === 'live') url.searchParams.delete('view'); else url.searchParams.set('view', filter);
  url.hash = id;
  pushProjectLocation(url, departure, moveFocus ? { workTarget: id } : null);
  sectionStart(target).scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  workReadingIndex.refresh();
  if (moveFocus) focusProjectTarget(target);
}
$$('a[href^="#project-"]').forEach((link, index) => {
  link.id ||= 'work-source-' + index;
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    const moveFocus = event.detail === 0 || !link.closest('#work-index') || matchMedia('(max-width:1279px)').matches;
    const id = link.hash.slice(1);
    const target = document.getElementById(id);
    const keyboardReveal = event.detail === 0 && link.closest('#about') && target?.closest('[hidden]');
    navigateToSection(id, moveFocus, link);
    if (keyboardReveal) {
      // Chrome can drop focus on the first paint after an archived filter reveals a card.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (location.hash === link.hash && document.activeElement === document.body && document.hasFocus()) {
          focusProjectTarget(target);
        }
      }));
    }
  });
});
function settleInitialServiceAnchor(target) {
  const cancel = new AbortController();
  const options = {signal:cancel.signal, passive:true, capture:true};
  for (const event of ['pointerdown','touchstart','wheel','keydown','hashchange','popstate','pagehide']) {
    window.addEventListener(event, () => cancel.abort(), options);
  }
  async function align() {
    // The work section above may shed its estimated card heights after the first anchor jump.
    await document.fonts?.ready;
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    if (!cancel.signal.aborted && location.hash === '#' + target.id) {
      sectionStart(target).scrollIntoView({behavior:'instant', block:'start'});
    }
    cancel.abort();
  }
  if (document.readyState === 'complete') align();
  else window.addEventListener('load', align, {signal:cancel.signal, once:true});
}
function restoreSectionHash(initial = false) {
  if (location.hash !== '#services' && !location.hash.startsWith('#project-') && !location.hash.startsWith('#service-')) return;
  const target = document.getElementById(location.hash.slice(1));
  if (!target) return;
  const wasHidden = target.closest('[hidden], details:not([open])');
  revealProject(target.id);
  if (wasHidden) {
    const url = new URL(location.href);
    const filter = projectFilters.find(button => button.getAttribute('aria-pressed') === 'true').dataset.projectFilter;
    if (filter === 'live') url.searchParams.delete('view'); else url.searchParams.set('view', filter);
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }
  workReadingIndex.prepareNavigation();
  // On traversal the browser restores the reader's exact position in the case.
  // Only align a fresh deep link or a fragment the browser could not see.
  if (initial && (target.id === 'services' || target.matches('.offer-body'))) settleInitialServiceAnchor(target);
  else if (initial) requestAnimationFrame(() => {
    if (location.hash === '#' + target.id) sectionStart(target).scrollIntoView({ behavior: 'instant', block: 'start' });
  });
  else if (wasHidden) sectionStart(target).scrollIntoView({ behavior: 'instant', block: 'start' });
  workReadingIndex.refresh();
}
restoreSectionHash(true);
for (const button of $$('.service-share')) {
  const body = button.closest('.offer-body');
  const card = body.closest('details');
  button.setAttribute('aria-label', '复制服务链接，' + body.querySelector('[data-service]').dataset.service);
  button.hidden = false;
  button.addEventListener('click', () => {
    const from = location.href;
    copyText(siteUrl + '#' + body.id, button, () => card.open && location.href === from);
  });
  card.addEventListener('toggle', () => {
    if (card.open || location.hash !== '#' + body.id) return;
    const url = new URL(location.href);
    url.hash = 'services';
    history.replaceState(history.state, '', url);
  });
}
// Keep a detail permalink accurate when its reader explicitly folds the section.
archivedProjects.addEventListener('toggle', event => {
  const destination = document.getElementById(location.hash.slice(1));
  if (!destination?.matches('.archive-detail-content') || event.target.open || !event.target.contains(destination)) return;
  const url = new URL(location.href);
  url.hash = event.target === archivedProjects ? 'work' : destination.closest('article').id;
  history.replaceState(history.state, '', url);
}, true);
window.addEventListener('hashchange', () => {
  // Traversal has already restored this entry, including a deliberately collapsed archive.
  if (!history.state?.workReturn) restoreSectionHash();
});
window.addEventListener('popstate', event => {
  setProjectFilter(new URLSearchParams(location.search).get('view') || 'live');
  restoreSectionHash();
  const saved = event.state?.workReturn;
  if (Array.isArray(saved?.services)) {
    for (const body of $$('.service-card .offer-body')) body.closest('details').open = saved.services.includes(body.id);
  }
  if (Array.isArray(saved?.expanded)) {
    for (const details of $$('.archive-item .project-details')) {
      details.open = saved.expanded.includes(details.closest('article').id);
    }
  }
  if (typeof saved?.archiveOpen === 'boolean') archivedProjects.open = saved.archiveOpen;
  const entry = event.state;
  if (!entry) return;
  const href = location.href;
  requestAnimationFrame(() => {
    if (location.href !== href) return;
    const source = document.getElementById(saved?.focusId || entry.workFocus || '');
    const target = entry.workTarget && document.getElementById(entry.workTarget);
    if (source?.matches('[data-work-link]')) workReadingIndex.restoreLinkFocus(source);
    else if (source?.getClientRects().length) source.focus({ preventScroll: true });
    else if (target?.getClientRects().length) focusProjectTarget(target);
    if (saved?.width === innerWidth && Number.isFinite(saved.y) && Math.abs(scrollY - saved.y) > 1) {
      window.scrollTo({ top: saved.y, behavior: 'instant' });
    }
  });
});

// Native combobox keeps typing focus while the active result follows keyboard selection.
const quickDialog = $('#quick-dialog');
const quickTrigger = $('.quick-trigger');
quickTrigger.id ||= 'quick-trigger';
const quickInput = $('#quick-query');
const quickItems = $$('.quick-item');
const quickRecords = quickItems.map((item, index) => {
  item.id = `quick-option-${index}`;
  item.setAttribute('role', 'option'); item.setAttribute('aria-selected', 'false'); item.tabIndex = -1;
  const title = item.querySelector('span').firstChild.textContent.trim();
  const compactTitle = title.normalize('NFKC').replace(/[\s·:—–-]+/gu, '');
  return { id: item.id, title, description: item.querySelector('small').textContent, aliases: [item.dataset.searchAlias || '', compactTitle].join(' ') };
});
let quickOrigin, restoreQuickFocus = true, quickComposing = false;
let quickVisible = [], quickActive = -1, searchRanker, searchLoading;
function setQuickActive(index, scroll = false) {
  quickActive = quickVisible.length ? Math.max(0, Math.min(index, quickVisible.length - 1)) : -1;
  quickItems.forEach(item => item.setAttribute('aria-selected', String(item === quickVisible[quickActive])));
  const selected = quickVisible[quickActive];
  if (selected) {
    quickInput.setAttribute('aria-activedescendant', selected.id);
    if (scroll && quickDialog.open) {
      const list = $('#quick-results');
      const itemRect = selected.getBoundingClientRect(), listRect = list.getBoundingClientRect();
      if (itemRect.top < listRect.top) list.scrollTop += itemRect.top - listRect.top;
      else if (itemRect.bottom > listRect.bottom) list.scrollTop += itemRect.bottom - listRect.bottom;
    }
  } else quickInput.removeAttribute('aria-activedescendant');
}
function filterQuickItems(keepActive = false) {
  const previousId = keepActive ? quickVisible[quickActive]?.id : null;
  // Visitors commonly type product names and Chinese keywords without spaces.
  const query = quickInput.value.normalize('NFKC').toLowerCase()
    .replace(/([a-z0-9])(\p{Script=Han})/gu, '$1 $2')
    .replace(/(\p{Script=Han})([a-z0-9])/gu, '$1 $2').trim();
  const terms = query.split(/\s+/).filter(Boolean);
  const matches = searchRanker ? searchRanker(query) : quickRecords.filter(record => {
    const searchable = [record.title, record.description, record.aliases].join(' ').toLocaleLowerCase();
    return terms.every(term => /^[a-z]{1,2}$/.test(term) ? new RegExp(`\\b${term}`).test(searchable) : searchable.includes(term));
  }).map(record => ({ id: record.id, approximate: false }));
  quickItems.forEach(item => { item.hidden = true; });
  quickVisible = matches.map(match => {
    const item = document.getElementById(match.id);
    item.hidden = false;
    item.dataset.approximate = String(match.approximate);
    $('#quick-results').appendChild(item);
    return item;
  });
  $('#quick-results').hidden = quickVisible.length === 0;
  quickInput.setAttribute('aria-expanded', String(quickDialog.open && quickVisible.length > 0));
  $('#quick-empty').hidden = quickVisible.length > 0;
  $('#quick-clear').hidden = !quickInput.value;
  $('#quick-count').textContent = `${quickVisible.length} 个结果${matches.some(item => item.approximate) ? '，含拼写近似结果' : ''}`;
  const previousIndex = quickVisible.findIndex(item => item.id === previousId);
  setQuickActive(previousIndex < 0 ? 0 : previousIndex, true);
}
function loadQuickSearch() {
  if (!searchLoading) searchLoading = Promise.all([import('./assets/vendor/fuse.basic.min.mjs'), import('./assets/quick-search.mjs')])
    .then(([fuse, search]) => {
      searchRanker = search.createQuickSearch(quickRecords, fuse.default);
      if (quickDialog.open && !quickComposing) filterQuickItems(true);
    }).catch(() => { /* Exact matching remains available without the optional module. */ searchLoading = null; });
}
function openQuick() {
  if ($$('dialog[open]').length) return;
  quickOrigin = nav.contains(document.activeElement) && matchMedia('(max-width:760px)').matches ? menu : document.activeElement;
  closeMenu();
  restoreQuickFocus = true;
  quickComposing = false;
  quickInput.value = '';
  filterQuickItems();
  quickDialog.showModal();
  $('#quick-results').scrollTop = 0;
  quickInput.setAttribute('aria-expanded', String(quickVisible.length > 0));
  quickInput.focus();
  loadQuickSearch();
}
$$('[data-open-quick]').forEach(button => { button.hidden = false; button.addEventListener('click', openQuick); });
$('#close-quick').addEventListener('click', () => quickDialog.close());
quickDialog.addEventListener('close', () => {
  if (quickDialog.open) return; // A queued close may follow a new search.
  quickComposing = false;
  quickInput.setAttribute('aria-expanded', 'false'); quickInput.removeAttribute('aria-activedescendant');
  if (restoreQuickFocus) (quickOrigin?.getClientRects().length ? quickOrigin : quickTrigger).focus();
});
function isQuickImeKey(event) {
  // Some IMEs end composition before the keydown that confirms the candidate.
  return event.isComposing || quickComposing || event.keyCode === 229;
}
quickDialog.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || isQuickImeKey(event)) return;
  event.preventDefault(); event.stopPropagation();
  quickDialog.close();
});
quickDialog.addEventListener('cancel', event => { if (quickComposing) event.preventDefault(); });
quickInput.addEventListener('compositionstart', () => { quickComposing = true; });
quickInput.addEventListener('compositionend', () => { quickComposing = false; filterQuickItems(); });
quickInput.addEventListener('input', event => { if (!event.isComposing && !quickComposing) filterQuickItems(); });
$('#quick-clear').addEventListener('click', () => { quickInput.value = ''; filterQuickItems(); quickInput.focus(); });
$$('[data-quick-query]').forEach(button => button.addEventListener('click', () => { quickInput.value = button.dataset.quickQuery; filterQuickItems(); quickInput.focus(); }));
quickInput.addEventListener('keydown', event => {
  if (isQuickImeKey(event) || !quickVisible.length) return;
  if (event.key === 'ArrowDown') { event.preventDefault(); setQuickActive((quickActive + 1) % quickVisible.length, true); }
  if (event.key === 'ArrowUp') { event.preventDefault(); setQuickActive((quickActive - 1 + quickVisible.length) % quickVisible.length, true); }
  if (event.key === 'Enter') { event.preventDefault(); quickVisible[quickActive]?.click(); }
});
quickItems.forEach(item => item.addEventListener('pointermove', () => { const index = quickVisible.indexOf(item); if (index >= 0) setQuickActive(index); }));
quickItems.forEach(item => item.addEventListener('click', () => {
  const href = item.dataset.quickHref;
  const id = item.dataset.quickTarget;
  restoreQuickFocus = false;
  quickDialog.close();
  if (href) location.assign(href);
  else {
    if (id === 'inquiry-details') inquiryDetails.open = true;
    navigateToSection(id, true, quickOrigin?.id ? quickOrigin : quickTrigger);
  }
}));
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !isQuickImeKey(event)) { event.preventDefault(); if (quickDialog.open) quickDialog.close(); else openQuick(); }
});
const shortcutLabel = quickTrigger.querySelector('kbd');
shortcutLabel.textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
quickTrigger.setAttribute('aria-label', `快速前往 ${shortcutLabel.textContent}`);
// Treat all native overlays consistently; returning focus stays with the original control.
[quickDialog, $('#copy-dialog')].forEach(dialog => dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
}));
document.addEventListener('focusin', event => { if (menu.getAttribute('aria-expanded') === 'true' && !event.target.closest('.nav')) closeMenu(); });
if ('IntersectionObserver' in window) {
  const sectionLinks = $$('#nav-links a[href^="#"]').map(link => ({ link, section:document.getElementById(link.hash.slice(1)) }))
    .filter(item => item.section);
  const header = nav.closest('.nav');
  let sectionObserver;
  function observeReadingLine() {
    const height = document.documentElement.clientHeight;
    if (!height) return;
    const headerHeight = header.offsetHeight;
    const line = Math.min(height - 1, Math.round(headerHeight + Math.max(0, height - headerHeight) / 4));
    const rootMargin = `-${line}px 0px -${height - line - 1}px 0px`;
    if (sectionObserver?.rootMargin === rootMargin) return;
    sectionObserver?.disconnect();
    const intersecting = new Set();
    sectionObserver = new IntersectionObserver((entries, observer) => {
      if (observer !== sectionObserver) return;
      for (const entry of entries) {
        if (entry.isIntersecting) intersecting.add(entry.target);
        else intersecting.delete(entry.target);
      }
      // Adjacent sections can touch the same one-pixel strip; prefer the section starting there.
      let current;
      for (const item of sectionLinks) if (intersecting.has(item.section)) current = item.link;
      for (const {link} of sectionLinks) {
        if (link === current) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    }, {rootMargin});
    for (const {section} of sectionLinks) sectionObserver.observe(section);
  }
  observeReadingLine();
  window.addEventListener('resize', observeReadingLine);
  if ('ResizeObserver' in window) new ResizeObserver(observeReadingLine).observe(header);
  const mobileBar = $('.mobile-contact');
  const heroRegions = [$('#spatial-intro'), $('.hero')].filter(Boolean);
  const heroVisibility = new Map(heroRegions.map(region => [region, true]));
  let heroVisible = true, contactVisible = false;
  const updateBar = () => { mobileBar.hidden = heroVisible || contactVisible; };
  const barObserver = new IntersectionObserver(entries => { for (const entry of entries) { if (heroVisibility.has(entry.target)) heroVisibility.set(entry.target, entry.isIntersecting); else contactVisible = entry.isIntersecting; } heroVisible = [...heroVisibility.values()].some(Boolean); updateBar(); }, { threshold: 0 });
  heroRegions.forEach(region => barObserver.observe(region)); barObserver.observe($('#contact'));
}

const printResume = document.querySelector('[data-print-resume]');
if (printResume) {
  printResume.hidden = false;
  printResume.addEventListener('click', () => window.print());
  window.addEventListener('beforeprint', () => {
    // Chromium turns same-document links into internal PDF destinations.
    const printBase = location.origin + location.pathname + location.search === siteUrl
      ? siteUrl + '?view=live' : siteUrl;
    for (const link of $$('.resume-case-link')) {
      link.href = printBase + link.hash;
    }
  });
}
