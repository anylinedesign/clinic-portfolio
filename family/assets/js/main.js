/* =========================================================
   우리동네가정의학과의원 — interactions
   ========================================================= */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Image fallback ---------- */
  const markMissing = (img) => {
    img.classList.add('is-missing');
    if (img.parentElement) img.parentElement.classList.add('img-missing');
  };
  $$('img').forEach((img) => {
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) markMissing(img);
    img.addEventListener('error', () => markMissing(img), { once: true });
  });

  /* ---------- Toast ---------- */
  const toastEl = $('#toast');
  let toastTimer;
  const toast = (message) => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  };

  /* ---------- Header: scroll state + active nav ---------- */
  const header = $('#siteHeader');
  const quick = $('#quickMenu');
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 12);
    if (quick) quick.classList.toggle('show-top', y > 600);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const navLinks = $$('.nav-link');
  const sectionMap = new Map(navLinks.map((a) => [a.getAttribute('href').slice(1), a]));
  if ('IntersectionObserver' in window) {
    const navObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => a.classList.remove('is-active'));
        const link = sectionMap.get(entry.target.id);
        if (link) link.classList.add('is-active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sectionMap.forEach((_, id) => {
      const el = document.getElementById(id);
      if (el) navObserver.observe(el);
    });
  }

  /* ---------- Mobile menu ---------- */
  const hamburger = $('#hamburger');
  const mainNav = $('#mainNav');
  const setMenu = (open) => {
    mainNav.classList.toggle('open', open);
    header.classList.toggle('menu-on', open);
    document.body.classList.toggle('menu-open', open);
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  };
  hamburger.addEventListener('click', () => setMenu(!mainNav.classList.contains('open')));
  mainNav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mainNav.classList.contains('open')) { setMenu(false); hamburger.focus(); }
  });
  window.matchMedia('(min-width: 1101px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  /* ---------- Hero video (falls back to poster + slow zoom) ---------- */
  const hero = $('.hero');
  const video = $('#heroVideo');
  const videoToggle = $('#heroVideoToggle');
  const useFallback = () => {
    if (hero) hero.classList.add('no-video');
    if (videoToggle) videoToggle.hidden = true;
  };
  if (video && videoToggle) {
    const sync = () => {
      const paused = video.paused;
      videoToggle.setAttribute('aria-pressed', String(paused));
      videoToggle.setAttribute('aria-label', paused ? '배경 영상 재생' : '배경 영상 일시정지');
    };
    if (prefersReducedMotion) { video.removeAttribute('autoplay'); video.pause(); }
    videoToggle.addEventListener('click', () => {
      if (video.paused) {
        const p = video.play();
        if (p && p.catch) p.catch(() => toast('영상을 재생할 수 없습니다.'));
      } else {
        video.pause();
      }
    });
    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);
    const source = $('source', video);
    if (source) source.addEventListener('error', useFallback);
    video.addEventListener('error', useFallback);
    if (video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) useFallback();
    sync();
  }

  /* ---------- Live clinic status (Asia/Seoul) ---------- */
  const HOLIDAYS = new Set([
    '2026-01-01', '2026-02-16', '2026-02-17', '2026-02-18', '2026-03-01', '2026-03-02', '2026-05-05',
    '2026-05-24', '2026-05-25', '2026-06-03', '2026-06-06', '2026-08-15', '2026-08-17', '2026-09-24',
    '2026-09-25', '2026-09-26', '2026-10-03', '2026-10-05', '2026-10-09', '2026-12-25',
    '2027-01-01', '2027-02-06', '2027-02-07', '2027-02-08', '2027-02-09', '2027-03-01', '2027-05-05',
    '2027-05-13', '2027-06-06', '2027-08-15', '2027-08-16', '2027-09-14', '2027-09-15', '2027-09-16',
    '2027-10-03', '2027-10-04', '2027-10-09', '2027-10-11', '2027-12-25', '2027-12-27'
  ]);
  const DAY_NAMES = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  const RECEPTION_CUTOFF = 30;

  const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
  const fmt = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
  const WEEKDAY = { open: toMin('09:00'), close: toMin('19:00'), breaks: [[toMin('13:00'), toMin('14:00'), '점심시간']], label: '평일' };
  const WEDNESDAY = {
    open: toMin('09:00'), close: toMin('21:00'),
    breaks: [[toMin('13:00'), toMin('14:00'), '점심시간'], [toMin('18:00'), toMin('18:30'), '저녁시간']],
    label: '수요일 야간진료'
  };
  const SATURDAY = { open: toMin('09:00'), close: toMin('14:00'), breaks: [], label: '토요일' };
  const PLAN_BY_DOW = [null, WEEKDAY, WEEKDAY, WEDNESDAY, WEEKDAY, WEEKDAY, SATURDAY];

  const seoulParts = (date) => {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(date).reduce((acc, p) => ({ ...acc, [p.type]: p.value }), {});
    const ymd = `${parts.year}-${parts.month}-${parts.day}`;
    const dow = new Date(`${ymd}T00:00:00Z`).getUTCDay();
    return { ymd, dow, month: Number(parts.month), minutes: Number(parts.hour) * 60 + Number(parts.minute) };
  };

  const dayInfo = (ymd, dow) => {
    const holiday = HOLIDAYS.has(ymd);
    const plan = holiday ? null : PLAN_BY_DOW[dow];
    return { holiday, plan };
  };

  const nextOpening = (now) => {
    for (let i = 1; i <= 10; i += 1) {
      const p = seoulParts(new Date(now.getTime() + i * 86400000));
      const { plan } = dayInfo(p.ymd, p.dow);
      if (plan) {
        const when = i === 1 ? '내일' : DAY_NAMES[p.dow];
        return `${when} ${fmt(plan.open)} 진료 시작`;
      }
    }
    return '다음 진료일은 전화로 안내해 드립니다';
  };

  const computeStatus = (now = new Date()) => {
    const { ymd, dow, minutes } = seoulParts(now);
    const { holiday, plan } = dayInfo(ymd, dow);
    const base = { dow, holiday: holiday || dow === 0 };
    if (!plan) return { ...base, state: 'closed', label: '오늘 휴진', sub: `일요일·공휴일 휴진 · ${nextOpening(now)}` };
    const { open, close, breaks, label } = plan;
    const cutoff = close - RECEPTION_CUTOFF;
    if (minutes < open) return { ...base, state: 'soon', label: '진료 준비 중', sub: `오늘 ${fmt(open)} 진료 시작 · ${label}` };
    if (minutes >= close) return { ...base, state: 'closed', label: '오늘 진료 마감', sub: nextOpening(now) };
    const rest = breaks.find(([s, e]) => minutes >= s && minutes < e);
    if (rest) return { ...base, state: 'lunch', label: rest[2], sub: `${fmt(rest[1])}부터 진료 재개` };
    if (minutes >= cutoff) return { ...base, state: 'soon', label: '접수 마감', sub: `오늘 ${fmt(close)} 진료 종료 · ${nextOpening(now)}` };
    const nextBreak = breaks.find(([s]) => minutes < s);
    const breakNote = nextBreak ? ` · ${nextBreak[2]} ${fmt(nextBreak[0])}–${fmt(nextBreak[1])}` : '';
    return { ...base, state: 'open', label: dow === 3 ? '야간진료일 · 진료 중' : '진료 중', sub: `오늘 ${fmt(close)}까지 (접수 ${fmt(cutoff)} 마감)${breakNote}` };
  };

  const renderStatus = () => {
    const s = computeStatus();
    $$('[data-status-pill]').forEach((el) => { el.dataset.state = s.state; });
    $$('[data-status-label]').forEach((el) => { el.textContent = s.label; });
    $$('[data-status-text]').forEach((el) => { el.textContent = s.label; });
    $$('[data-status-sub]').forEach((el) => { el.textContent = s.sub; });
    const note = $('.hero-note--status');
    if (note) note.dataset.state = s.state;
    $$('.hours-table tr[data-days]').forEach((row) => {
      const days = row.dataset.days.split(',');
      const match = s.holiday ? days.includes('holiday') : days.includes(String(s.dow));
      row.classList.toggle('is-today', match);
    });
  };
  renderStatus();
  setInterval(renderStatus, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) renderStatus(); });

  /* ---------- Season calendar: mark current season ---------- */
  const { month } = seoulParts(new Date());
  $$('.season-card').forEach((card) => {
    const months = card.dataset.months.split(',').map(Number);
    const now = months.includes(month);
    card.classList.toggle('is-now', now);
    if (now) card.setAttribute('aria-current', 'date');
  });

  /* ---------- Tabs (family cards + clinic) ---------- */
  const setupTabs = (root) => {
    if (!root) return null;
    const tabs = $$('[role="tab"]', root);
    const activate = (tab, focus = false) => {
      tabs.forEach((t) => {
        const selected = t === tab;
        t.setAttribute('aria-selected', String(selected));
        t.tabIndex = selected ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !selected;
      });
      if (focus) tab.focus();
      const list = tab.parentElement;
      if (list && list.scrollWidth > list.clientWidth) {
        list.scrollTo({ left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', (e) => {
        const keys = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 };
        if (!(e.key in keys)) return;
        e.preventDefault();
        activate(tabs[(keys[e.key] + tabs.length) % tabs.length], true);
      });
    });
    return activate;
  };
  setupTabs($('#familyBoard'));
  setupTabs($('#clinicTabs'));

  /* ---------- Dialog helpers ---------- */
  let lastFocus = null;
  const openDialog = (dialog) => {
    if (!dialog) return;
    lastFocus = document.activeElement;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    document.body.style.overflow = 'hidden';
  };
  const closeDialog = (dialog) => {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  };
  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('close', () => {
      document.body.style.overflow = '';
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
    });
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog || e.target.closest('[data-close]')) closeDialog(dialog);
    });
  });
  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-open-dialog]');
    if (opener) openDialog(document.getElementById(opener.dataset.openDialog));
  });

  /* ---------- Detail modal (equipment) ---------- */
  const detailModal = $('#detailModal');
  const detailMedia = $('#detailMedia');
  const detailBody = $('#detailBody');
  $$('[data-detail]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const src = document.getElementById(btn.dataset.detail);
      if (!src || !detailModal) return;
      detailBody.replaceChildren(...Array.from(src.children).map((n) => n.cloneNode(true)));
      const heading = $('h3', detailBody);
      if (heading) heading.id = 'detailTitle';
      const img = $('img', btn);
      detailMedia.replaceChildren();
      detailMedia.classList.remove('img-missing');
      if (img) {
        const clone = document.createElement('img');
        clone.src = img.currentSrc || img.src;
        clone.alt = img.alt;
        clone.addEventListener('error', () => markMissing(clone), { once: true });
        if (img.classList.contains('is-missing')) markMissing(clone);
        detailMedia.append(clone);
      }
      openDialog(detailModal);
    });
  });
  const detailContact = $('#detailContact');
  if (detailContact) detailContact.addEventListener('click', () => { lastFocus = null; });

  /* ---------- Space lightbox ---------- */
  const lightbox = $('#lightbox');
  const lbImg = $('#lbImg');
  const lbCap = $('#lbCap');
  const lbCount = $('#lbCount');
  const shots = $$('#spaceGallery .bento-btn').map((btn) => {
    const img = $('img', btn);
    const title = $('.bento-cap strong', btn);
    const sub = $('.bento-cap small', btn);
    return { src: img.getAttribute('src'), alt: img.alt, cap: `${title ? title.textContent : ''}${sub ? ` · ${sub.textContent}` : ''}` };
  });
  let lbIndex = 0;
  const showShot = (i) => {
    if (!shots.length) return;
    lbIndex = (i + shots.length) % shots.length;
    const shot = shots[lbIndex];
    lbImg.classList.remove('is-missing');
    lbImg.src = shot.src;
    lbImg.alt = shot.alt;
    lbCap.textContent = shot.cap;
    lbCount.textContent = `${lbIndex + 1} / ${shots.length}`;
  };
  if (lightbox && lbImg) {
    lbImg.addEventListener('error', () => lbImg.classList.add('is-missing'));
    $$('#spaceGallery .bento-btn').forEach((btn) => {
      btn.addEventListener('click', () => { showShot(Number(btn.dataset.lbIndex)); openDialog(lightbox); });
    });
    $('#lbPrev').addEventListener('click', () => showShot(lbIndex - 1));
    $('#lbNext').addEventListener('click', () => showShot(lbIndex + 1));
    lightbox.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') showShot(lbIndex - 1);
      if (e.key === 'ArrowRight') showShot(lbIndex + 1);
    });
    let touchX = null;
    lightbox.addEventListener('touchstart', (e) => { touchX = e.changedTouches[0].clientX; }, { passive: true });
    lightbox.addEventListener('touchend', (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 48) showShot(lbIndex + (dx < 0 ? 1 : -1));
      touchX = null;
    });
  }

  /* ---------- FAQ: one open at a time ---------- */
  const faqItems = $$('.faq-item');
  faqItems.forEach((item) => {
    item.addEventListener('toggle', () => {
      if (item.open) faqItems.forEach((other) => { if (other !== item) other.open = false; });
    });
  });

  /* ---------- Reveal on scroll ---------- */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }
})();
