/* =========================================================
   담윤피부과의원 — site interactions
   ========================================================= */
(() => {
  'use strict';

  const root = document.documentElement;
  root.classList.remove('no-js');

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scrollBehavior = () => (reduceMotion.matches ? 'auto' : 'smooth');

  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Scroll lock (menu, dialogs) ---------- */
  const lockReasons = new Set();
  const setScrollLock = (reason, locked) => {
    if (locked) lockReasons.add(reason);
    else lockReasons.delete(reason);
    document.body.classList.toggle('no-scroll', lockReasons.size > 0);
  };

  /* ---------- Variable-weight nav hover ---------- */
  $$('.nav-link').forEach((link) => {
    const label = link.textContent.trim();
    const chars = Array.from(label);
    const center = (chars.length - 1) / 2;
    link.setAttribute('aria-label', label);
    link.textContent = '';
    const wrap = document.createElement('span');
    wrap.setAttribute('aria-hidden', 'true');
    chars.forEach((ch, i) => {
      const span = document.createElement('span');
      span.className = 'nav-char';
      span.textContent = ch === ' ' ? ' ' : ch;
      span.style.transitionDelay = `${(Math.abs(i - center) * 0.035).toFixed(3)}s`;
      wrap.appendChild(span);
    });
    link.appendChild(wrap);
  });

  /* ---------- Header state & quick menu ---------- */
  const header = $('#siteHeader');
  const hero = $('#top');
  const quick = $('#quickMenu');

  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('scrolled', y > 24);
    const threshold = hero ? hero.offsetHeight * 0.45 : 300;
    if (quick) quick.classList.toggle('is-visible', y > threshold);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Mobile menu ---------- */
  const hamburger = $('#hamburger');
  const mainNav = $('#mainNav');

  const setMenu = (open) => {
    mainNav.classList.toggle('open', open);
    header.classList.toggle('menu-open', open);
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    setScrollLock('menu', open);
  };
  hamburger.addEventListener('click', () => setMenu(!mainNav.classList.contains('open')));
  mainNav.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) setMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mainNav.classList.contains('open')) {
      setMenu(false);
      hamburger.focus();
    }
  });
  window.matchMedia('(min-width: 981px)').addEventListener('change', (e) => {
    if (e.matches) setMenu(false);
  });

  /* ---------- Hero video ---------- */
  const video = $('#heroVideo');
  const videoToggle = $('#heroVideoToggle');
  if (video && videoToggle) {
    const label = $('.hero-video-toggle-label', videoToggle);
    const setPaused = (paused) => {
      videoToggle.setAttribute('aria-pressed', String(paused));
      videoToggle.setAttribute('aria-label', paused ? '배경 영상 재생' : '배경 영상 일시정지');
      if (label) label.textContent = paused ? '영상 재생' : '영상 일시정지';
    };
    const playVideo = () => {
      const p = video.play();
      if (p && typeof p.catch === 'function') p.catch(() => setPaused(true));
    };
    if (reduceMotion.matches) {
      video.removeAttribute('autoplay');
      video.pause();
      setPaused(true);
    }
    videoToggle.addEventListener('click', () => {
      if (video.paused) { playVideo(); setPaused(false); }
      else { video.pause(); setPaused(true); }
    });
    video.addEventListener('error', () => setPaused(true), true);
  }

  /* ---------- Signature program tabs ---------- */
  const tabs = $$('#programTabs [role="tab"]');
  const indicator = $('#programTabs .tab-indicator');
  const selectedTab = () => tabs.find((t) => t.getAttribute('aria-selected') === 'true');

  const moveIndicator = (tab) => {
    if (!indicator || !tab) return;
    indicator.style.width = `${tab.offsetWidth}px`;
    indicator.style.transform = `translateX(${tab.offsetLeft}px)`;
  };

  const activateTab = (tab, { focus = false } = {}) => {
    if (!tab) return;
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    });
    moveIndicator(tab);
    tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: scrollBehavior() });
    if (focus) tab.focus();
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => activateTab(tab));
    tab.addEventListener('keydown', (e) => {
      const keys = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
      if (!(e.key in keys)) return;
      e.preventDefault();
      const next = tabs[(keys[e.key] + tabs.length) % tabs.length];
      activateTab(next, { focus: true });
    });
  });
  if (tabs.length) {
    requestAnimationFrame(() => moveIndicator(selectedTab()));
    window.addEventListener('resize', () => moveIndicator(selectedTab()));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => moveIndicator(selectedTab()));
  }

  /* Clinic cards → open matching program tab */
  $$('[data-tab-target]').forEach((card) => {
    card.addEventListener('click', (e) => {
      const tab = document.getElementById(`tab-${card.dataset.tabTarget}`);
      if (!tab) return;
      e.preventDefault();
      activateTab(tab);
      const section = $('#program');
      if (section) section.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    });
  });

  /* Program "consult" links → preset topic in form */
  const topicSelect = $('#cTopic');
  $$('[data-topic]').forEach((link) => {
    link.addEventListener('click', () => {
      if (!topicSelect) return;
      const match = Array.from(topicSelect.options).find((o) => o.text === link.dataset.topic);
      if (match) topicSelect.value = match.value || match.text;
    });
  });

  /* ---------- Dialogs ---------- */
  const returnFocus = new WeakMap();

  const openDialog = (dialog, trigger) => {
    if (!dialog || dialog.open) return;
    returnFocus.set(dialog, trigger || document.activeElement);
    setMenu(false);
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    setScrollLock(dialog.id, true);
    const panel = $('.modal-panel', dialog);
    if (panel) panel.scrollTop = 0;
  };

  const closeDialog = (dialog) => {
    if (!dialog || !dialog.open) return;
    if (typeof dialog.close === 'function') dialog.close();
    else { dialog.removeAttribute('open'); dialog.dispatchEvent(new Event('close')); }
  };

  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('close', () => {
      setScrollLock(dialog.id, false);
      const el = returnFocus.get(dialog);
      if (el && typeof el.focus === 'function') el.focus({ preventScroll: true });
    });
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) closeDialog(dialog);
    });
  });

  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-open-dialog]');
    if (opener) {
      e.preventDefault();
      const target = document.getElementById(opener.dataset.openDialog);
      const current = opener.closest('dialog');
      if (current && current !== target) closeDialog(current);
      openDialog(target, opener);
      return;
    }
    const closer = e.target.closest('[data-close-dialog]');
    if (closer) closeDialog(closer.closest('dialog'));
  });

  /* Detail modal (equipment & programs) */
  const detailDialog = $('#detailDialog');
  const detailContent = $('#detailContent');
  $$('[data-detail]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tpl = document.getElementById(`tpl-${btn.dataset.detail}`);
      if (!tpl || !detailDialog || !detailContent) return;
      detailContent.replaceChildren(tpl.content.cloneNode(true));
      openDialog(detailDialog, btn);
    });
  });

  /* ---------- Space lightbox ---------- */
  const lightbox = $('#lightbox');
  const photos = $$('#spaceGallery .space-photo');
  if (lightbox && photos.length) {
    const lbImg = $('#lbImage');
    const lbCaption = $('#lbCaption');
    const lbCount = $('#lbCount');
    const items = photos.map((btn) => {
      const img = $('img', btn);
      const strong = $('.space-caption strong', btn);
      const sub = $('.space-caption span', btn);
      return {
        src: img.getAttribute('src'),
        alt: img.getAttribute('alt') || '',
        caption: [strong && strong.textContent, sub && sub.textContent].filter(Boolean).join(' · '),
      };
    });
    let current = 0;
    const pad = (n) => String(n).padStart(2, '0');

    const show = (i) => {
      current = (i + items.length) % items.length;
      const item = items[current];
      lbImg.classList.remove('is-swapping');
      void lbImg.offsetWidth;
      lbImg.src = item.src;
      lbImg.alt = item.alt;
      lbImg.classList.add('is-swapping');
      lbCaption.textContent = item.caption;
      lbCount.textContent = `${pad(current + 1)} / ${pad(items.length)}`;
    };

    photos.forEach((btn, i) => {
      btn.addEventListener('click', () => {
        show(Number(btn.dataset.index ?? i));
        openDialog(lightbox, btn);
      });
    });
    $('#lbPrev').addEventListener('click', () => show(current - 1));
    $('#lbNext').addEventListener('click', () => show(current + 1));
    lightbox.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(current - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(current + 1); }
    });

    let touchX = null;
    lightbox.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
    lightbox.addEventListener('touchend', (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 48) show(current + (dx < 0 ? 1 : -1));
      touchX = null;
    });
  }

  /* ---------- Opening status (Asia/Seoul) ---------- */
  const SCHEDULE = {
    0: null,
    1: { open: 600, close: 1140, lunch: [780, 840] },
    2: { open: 600, close: 1230, lunch: [780, 840] },
    3: null,
    4: { open: 600, close: 1140, lunch: [780, 840] },
    5: { open: 600, close: 1230, lunch: [780, 840] },
    6: { open: 600, close: 900, lunch: null },
  };
  const DAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  const seoulNow = () => {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Seoul', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      }).formatToParts(new Date());
      const get = (type) => (parts.find((p) => p.type === type) || {}).value;
      return { day: DAY_INDEX[get('weekday')], minutes: Number(get('hour')) * 60 + Number(get('minute')) };
    } catch (err) {
      const d = new Date();
      return { day: d.getDay(), minutes: d.getHours() * 60 + d.getMinutes() };
    }
  };
  const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

  const statusEl = $('#openStatus');
  const renderStatus = () => {
    const { day, minutes } = seoulNow();
    $$('.hours-table tr[data-days]').forEach((row) => {
      const days = row.dataset.days.split(',').map(Number);
      row.classList.toggle('is-today', days.includes(day));
    });
    if (!statusEl) return;
    const s = SCHEDULE[day];
    let text = '오늘 휴진';
    let open = false;
    if (s) {
      if (minutes < s.open) text = `진료 전 · ${fmt(s.open)} 시작`;
      else if (minutes >= s.close) text = '오늘 진료 마감';
      else if (s.lunch && minutes >= s.lunch[0] && minutes < s.lunch[1]) text = `점심시간 · ${fmt(s.lunch[1])} 재개`;
      else { text = `진료 중 · ${fmt(s.close)}까지`; open = true; }
    }
    statusEl.textContent = text;
    statusEl.classList.toggle('is-open', open);
  };
  renderStatus();
  window.setInterval(renderStatus, 60 * 1000);

  /* ---------- Consult form ---------- */
  const form = $('#consultForm');
  if (form) {
    const done = $('#consultDone');
    const summary = $('#consultSummary');
    const nameInput = $('#cName');
    const phoneInput = $('#cPhone');
    const agreeInput = $('#cAgree');
    const dateInput = $('#cDate');

    if (dateInput) {
      const t = new Date();
      dateInput.min = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    }

    const formatPhone = (raw) => {
      const d = raw.replace(/\D/g, '').slice(0, 11);
      if (d.startsWith('02')) {
        if (d.length <= 2) return d;
        if (d.length <= 5) return `${d.slice(0, 2)}-${d.slice(2)}`;
        if (d.length <= 9) return `${d.slice(0, 2)}-${d.slice(2, 5)}-${d.slice(5)}`;
        return `${d.slice(0, 2)}-${d.slice(2, 6)}-${d.slice(6, 10)}`;
      }
      if (d.length <= 3) return d;
      if (d.length <= 7) return `${d.slice(0, 3)}-${d.slice(3)}`;
      if (d.length <= 10) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
      return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
    };
    phoneInput.addEventListener('input', () => { phoneInput.value = formatPhone(phoneInput.value); });

    const setError = (input, message) => {
      const errId = (input.getAttribute('aria-describedby') || '').split(' ').find((id) => id.endsWith('Err'));
      const errEl = errId ? document.getElementById(errId) : null;
      if (errEl) errEl.textContent = message;
      input.classList.toggle('is-invalid', Boolean(message));
      input.setAttribute('aria-invalid', String(Boolean(message)));
    };

    const validators = [
      [nameInput, (v) => (v.trim().length < 2 ? '성함을 2자 이상 입력해 주세요.' : '')],
      [phoneInput, (v) => (/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(v.trim()) ? '' : '연락 가능한 번호를 정확히 입력해 주세요.')],
      [topicSelect, (v) => (v ? '' : '관심 분야를 선택해 주세요.')],
      [agreeInput, () => (agreeInput.checked ? '' : '개인정보 수집·이용에 동의해 주세요.')],
    ];

    validators.forEach(([input, check]) => {
      const evt = input.type === 'checkbox' || input.tagName === 'SELECT' ? 'change' : 'blur';
      input.addEventListener(evt, () => setError(input, check(input.value)));
    });

    const maskName = (name) => {
      const chars = Array.from(name.trim());
      if (chars.length <= 1) return name;
      return chars[0] + '*'.repeat(chars.length - 2 > 0 ? chars.length - 2 : 1) + (chars.length > 2 ? chars[chars.length - 1] : '');
    };
    const maskPhone = (phone) => phone.replace(/^(\d{2,3})-?(\d{3,4})-?(\d{4})$/, (m, a, b, c) => `${a}-${'*'.repeat(b.length)}-${c}`);

    const renderSummary = (data) => {
      const rows = [
        ['성함', maskName(data.name)],
        ['연락처', maskPhone(data.phone)],
        ['관심 분야', data.topic],
        ['희망 일정', [data.date, data.time].filter(Boolean).join(' · ') || '상담 시 조율'],
      ];
      summary.replaceChildren(...rows.map(([k, v]) => {
        const row = document.createElement('div');
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = k;
        dd.textContent = v;
        row.append(dt, dd);
        return row;
      }));
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let firstInvalid = null;
      validators.forEach(([input, check]) => {
        const msg = check(input.value);
        setError(input, msg);
        if (msg && !firstInvalid) firstInvalid = input;
      });
      if (firstInvalid) { firstInvalid.focus(); return; }

      const fd = new FormData(form);
      renderSummary({
        name: String(fd.get('name') || ''),
        phone: String(fd.get('phone') || ''),
        topic: String(fd.get('topic') || ''),
        date: String(fd.get('date') || ''),
        time: String(fd.get('time') || ''),
      });
      form.hidden = true;
      done.hidden = false;
      done.focus();
    });

    $('#consultReset').addEventListener('click', () => {
      form.reset();
      validators.forEach(([input]) => setError(input, ''));
      done.hidden = true;
      form.hidden = false;
      nameInput.focus();
    });
  }

  /* ---------- Reveal on scroll ---------- */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }
})();
