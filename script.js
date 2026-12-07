(function () {
  'use strict';

  var progress = document.getElementById('scrollProgress');
  function updateProgress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.height = (max > 0 ? (window.scrollY / max) * 100 : 0) + '%';
  }
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress);
  updateProgress();

  var revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach(function (el, i) {
      el.style.transitionDelay = (i % 3) * 0.07 + 's';
      io.observe(el);
    });
  } else {
    revealItems.forEach(function (el) { el.classList.add('in'); });
  }

  var modal = document.getElementById('modal');
  var modalImg = document.getElementById('modalImg');
  var modalTitle = document.getElementById('modalTitle');
  var modalCat = document.getElementById('modalCat');
  var modalType = document.getElementById('modalType');
  var modalDesc = document.getElementById('modalDesc');
  var modalClose = document.getElementById('modalClose');

  function openModal(el) {
    var src = el.getAttribute('data-src');
    var title = el.getAttribute('data-title') || '作品';
    var cat = el.getAttribute('data-cat') || '视觉';
    modalImg.src = src;
    modalImg.alt = '作品：' + title;
    modalTitle.textContent = title;
    modalCat.textContent = cat + ' · ' + (el.getAttribute('data-cat-en') || 'VISUAL');
    modalCat.classList.toggle('is-photo', cat === '摄影');
    modalType.textContent = el.getAttribute('data-type') || '';
    modalDesc.textContent = el.getAttribute('data-desc') || '';
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }
  document.querySelectorAll('.thumb').forEach(function (el) {
    el.addEventListener('click', function () { openModal(el); });
  });
  modalClose.addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

  if (window.location.hash) {
    window.addEventListener('load', function () {
      var target = document.querySelector(window.location.hash);
      if (!target) return;
      document.documentElement.style.scrollBehavior = 'auto';
      target.scrollIntoView();
      window.scrollBy(0, -68);
      requestAnimationFrame(function () { document.documentElement.style.scrollBehavior = ''; });
    });
  }

  var qr = document.getElementById('qr');
  var N = 21;
  var seed = 20261128;
  function rnd() {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  }
  var zones = [[0, 0], [N - 7, 0], [0, N - 7]];
  var frag = document.createDocumentFragment();
  for (var y = 0; y < N; y++) {
    for (var x = 0; x < N; x++) {
      var cell = document.createElement('i');
      var zone = null;
      for (var z = 0; z < zones.length; z++) {
        var zx = zones[z][0], zy = zones[z][1];
        if (x >= zx && x < zx + 7 && y >= zy && y < zy + 7) { zone = zones[z]; break; }
      }
      if (zone) {
        var dx = x - zone[0], dy = y - zone[1];
        var ring = dx === 0 || dx === 6 || dy === 0 || dy === 6;
        var core = dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4;
        if (ring || core) cell.className = (core && rnd() > 0.55) ? 'lime' : 'finder';
      } else if (rnd() > 0.52) {
        cell.className = rnd() > 0.68 ? 'lime' : 'on';
      }
      frag.appendChild(cell);
    }
  }
  qr.appendChild(frag);

  /* ---------- 视频作品：悬停循环预览 ----------
     规则：muted + loop + playsinline 静音循环；单段预览硬上限 10 秒，
     素材超长也只循环前 10 秒；移开暂停归零；触屏进入视口自动预览。 */
  var VIDEO_CAP = 10;
  var vcards = Array.prototype.slice.call(document.querySelectorAll('.video-card'));

  // 封面层由 video 的 poster 属性派生，替换封面只需改 HTML 一处
  vcards.forEach(function (card) {
    var v = card.querySelector('video');
    var poster = v.getAttribute('poster');
    if (!poster) return;
    var img = document.createElement('img');
    img.className = 'video-cover';
    img.src = poster;
    img.alt = '';
    img.setAttribute('aria-hidden', 'true');
    v.parentNode.insertBefore(img, v.nextSibling);
  });

  function capOf(v) {
    var d = (isFinite(v.duration) && v.duration > 0) ? v.duration : VIDEO_CAP;
    return Math.min(d, VIDEO_CAP);
  }
  function playCard(card) {
    if (card.classList.contains('is-playing')) return;
    var v = card.querySelector('video');
    card.classList.add('is-playing');
    var p = v.play();
    if (p && p.catch) p.catch(function () { card.classList.remove('is-playing'); });
  }
  function stopCard(card) {
    var v = card.querySelector('video');
    card.classList.remove('is-playing');
    v.pause();
    try { v.currentTime = 0; } catch (e) {}
    var bar = card.querySelector('.video-progress i');
    if (bar) bar.style.width = '0%';
  }

  vcards.forEach(function (card) {
    var v = card.querySelector('video');
    var bar = card.querySelector('.video-progress i');

    v.addEventListener('timeupdate', function () {
      var cap = capOf(v);
      if (cap > 0 && bar) bar.style.width = Math.min(100, (v.currentTime / cap) * 100) + '%';
      if (v.currentTime >= VIDEO_CAP) { try { v.currentTime = 0; } catch (e) {} }
    });
    v.addEventListener('error', function () {
      card.classList.add('is-missing');
      var b = card.querySelector('.video-play');
      if (b) b.textContent = '!';
    });

    card.addEventListener('mouseenter', function () { playCard(card); });
    card.addEventListener('mouseleave', function () { stopCard(card); });
    card.addEventListener('focusin', function () { playCard(card); });
    card.addEventListener('focusout', function (e) {
      if (!card.contains(e.relatedTarget)) stopCard(card);
    });

    // 点击放大观看完整成品
    function open() { openVmodal(card); }
    card.querySelector('.video-frame').addEventListener('click', open);
    card.querySelector('.video-expand').addEventListener('click', function (e) {
      e.stopPropagation(); open();
    });
  });

  // 触屏 / 无 hover：卡片进入视口自动静音循环预览
  var noHover = window.matchMedia('(hover: none)').matches;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (noHover && !reduceMotion && 'IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && en.intersectionRatio > .5) playCard(en.target);
        else stopCard(en.target);
      });
    }, { threshold: [0, .5, .8] });
    vcards.forEach(function (c) { vio.observe(c); });
  }

  // 视频放大弹层
  var vmodal = document.getElementById('vmodal');
  var vmodalVideo = document.getElementById('vmodalVideo');
  var vmodalTitle = document.getElementById('vmodalTitle');
  var vmodalSub = document.getElementById('vmodalSub');
  var vmodalClose = document.getElementById('vmodalClose');

  function openVmodal(card) {
    vmodalVideo.src = card.getAttribute('data-src');
    vmodalTitle.textContent = card.getAttribute('data-title') || '视频作品';
    vmodalSub.textContent = card.getAttribute('data-sub') || '';
    vmodal.classList.add('open');
    document.body.style.overflow = 'hidden';
    stopCard(card);
    var p = vmodalVideo.play();
    if (p && p.catch) p.catch(function () {});
  }
  function closeVmodal() {
    if (!vmodal.classList.contains('open')) return;
    vmodal.classList.remove('open');
    vmodalVideo.pause();
    vmodalVideo.removeAttribute('src');
    vmodalVideo.load();
    document.body.style.overflow = '';
  }
  vmodalClose.addEventListener('click', closeVmodal);
  vmodal.addEventListener('click', function (e) { if (e.target === vmodal) closeVmodal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeVmodal(); });
})();

/* 首屏背景视频：兜底触发自动播放，避免部分浏览器不响应 autoplay 属性 */
(function () {
  var v = document.querySelector('.hero-video');
  if (!v) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  function play() {
    var p = v.play();
    if (p && typeof p.catch === 'function') {
      p.catch(function () { /* 被播放策略拦截时保留 poster 静态画面 */ });
    }
  }
  play();
  v.addEventListener('loadeddata', function () { if (v.paused) play(); });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && v.paused) play();
  });
})();

/* 首屏聚焦：触发区收窄到「卡片区上方的画面部分」，下方卡片区保持可见可点 */
(function () {
  var heroEl = document.querySelector('.hero');
  if (!heroEl) return;
  var cardsEl = heroEl.querySelector('.hero-cards');
  var INSET = 32; /* 分界线在卡片顶部之上再收 32px，给卡片留更宽松的可点范围 */
  heroEl.classList.add('has-focus-control');

  function inPictureZone(e) {
    var heroTop = heroEl.getBoundingClientRect().top;
    var boundary = cardsEl
      ? cardsEl.getBoundingClientRect().top
      : heroTop + heroEl.offsetHeight * 0.6;
    return (e.clientY - heroTop) < (boundary - heroTop - INSET);
  }
  function update(e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    heroEl.classList.toggle('is-focused', inPictureZone(e));
  }
  heroEl.addEventListener('pointerenter', update);
  heroEl.addEventListener('pointermove', update, { passive: true });
  heroEl.addEventListener('pointerleave', function () {
    heroEl.classList.remove('is-focused');
  });
  /* 键盘 Tab 进入缩略卡时退出聚焦，保证卡片可见可点 */
  heroEl.addEventListener('focusin', function () {
    heroEl.classList.remove('is-focused');
  });
})();
