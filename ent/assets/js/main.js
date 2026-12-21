/* 맑은숨이비인후과의원 — interactions */
(() => {
  'use strict';

  const doc = document.documentElement;
  doc.classList.remove('no-js');
  doc.classList.add('js');

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- header & quick menu ---------- */
  const header = $('#siteHeader');
  const quick = $('#quickMenu');
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('scrolled', y > 12);
    quick.classList.toggle('visible', y > 420);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  const hamburger = $('#hamburger');
  const mainNav = $('#mainNav');
  const desktopQuery = window.matchMedia('(min-width: 1025px)');
  const setMenu = (open) => {
    mainNav.classList.toggle('open', open);
    header.classList.toggle('menu-open', open);
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  hamburger.addEventListener('click', () => setMenu(!mainNav.classList.contains('open')));
  mainNav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mainNav.classList.contains('open')) { setMenu(false); hamburger.focus(); }
  });
  desktopQuery.addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  /* ---------- active nav ---------- */
  const navLinks = $$('.main-nav a[href^="#"]');
  const linkFor = new Map(navLinks.map((a) => [a.getAttribute('href').slice(1), a]));
  if ('IntersectionObserver' in window) {
    const navObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => a.classList.remove('active'));
        const link = linkFor.get(entry.target.id);
        if (link) link.classList.add('active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach((sec) => navObserver.observe(sec));
  }

  /* ---------- hero video ---------- */
  const video = $('#heroVideo');
  const videoToggle = $('#heroVideoToggle');
  if (video && videoToggle) {
    const setPaused = (paused) => {
      videoToggle.setAttribute('aria-pressed', String(paused));
      videoToggle.setAttribute('aria-label', paused ? '배경 영상 재생' : '배경 영상 일시정지');
    };
    const hideToggle = () => { videoToggle.hidden = true; };
    if (reduceMotion.matches) { video.removeAttribute('autoplay'); video.pause(); setPaused(true); }
    videoToggle.addEventListener('click', () => {
      if (video.paused) {
        const p = video.play();
        if (p && typeof p.catch === 'function') p.catch(() => setPaused(true));
        setPaused(false);
      } else {
        video.pause();
        setPaused(true);
      }
    });
    const source = $('source', video);
    if (source) source.addEventListener('error', hideToggle);
    video.addEventListener('error', hideToggle);
  }

  /* ---------- live clinic status (KST) ---------- */
  const SCHEDULE = {
    0: null,
    1: { open: 540, close: 1110, lunch: true },
    2: { open: 540, close: 1200, lunch: true },
    3: { open: 540, close: 1110, lunch: true },
    4: { open: 540, close: 1200, lunch: true },
    5: { open: 540, close: 1110, lunch: true },
    6: { open: 540, close: 810, lunch: false }
  };
  const LUNCH = { start: 780, end: 840 };
  const RECEPTION_GAP = 30;
  const FIXED_HOLIDAYS = ['01-01', '03-01', '05-05', '06-06', '08-15', '10-03', '10-09', '12-25'];
  const DATED_HOLIDAYS = [
    '2026-02-16', '2026-02-17', '2026-02-18', '2026-03-02', '2026-05-25', '2026-08-17',
    '2026-09-24', '2026-09-25', '2026-09-26', '2026-10-05',
    '2027-02-06', '2027-02-07', '2027-02-08', '2027-02-09', '2027-05-13',
    '2027-09-14', '2027-09-15', '2027-09-16'
  ];
  const DAY_KO = ['일', '월', '화', '수', '목', '금', '토'];

  const pad = (n) => String(n).padStart(2, '0');
  const fmt = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;

  const kstNow = () => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date());
    const get = (t) => Number(parts.find((p) => p.type === t).value);
    const y = get('year'); const m = get('month'); const d = get('day');
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    return { y, m, d, dow, minutes: get('hour') * 60 + get('minute') };
  };

  const isHoliday = (y, m, d) => {
    const md = `${pad(m)}-${pad(d)}`;
    return FIXED_HOLIDAYS.includes(md) || DATED_HOLIDAYS.includes(`${y}-${md}`);
  };

  const dayAfter = (y, m, d, offset) => {
    const dt = new Date(Date.UTC(y, m - 1, d + offset));
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(), dow: dt.getUTCDay() };
  };

  const nextOpenLabel = (now) => {
    for (let i = 1; i <= 10; i += 1) {
      const t = dayAfter(now.y, now.m, now.d, i);
      const plan = SCHEDULE[t.dow];
      if (plan && !isHoliday(t.y, t.m, t.d)) {
        const when = i === 1 ? '내일' : `${t.m}월 ${t.d}일(${DAY_KO[t.dow]})`;
        return `${when} ${fmt(plan.open)}`;
      }
    }
    return '';
  };

  const computeStatus = () => {
    const now = kstNow();
    const plan = SCHEDULE[now.dow];
    const t = now.minutes;
    if (!plan || isHoliday(now.y, now.m, now.d)) {
      return { state: 'closed', label: '오늘은 휴진입니다', detail: `다음 진료 ${nextOpenLabel(now)}부터`, dow: now.dow };
    }
    if (t < plan.open) {
      return { state: 'closed', label: '진료 시작 전입니다', detail: `오늘 ${fmt(plan.open)}부터 진료합니다`, dow: now.dow };
    }
    if (t >= plan.close) {
      return { state: 'closed', label: '오늘 진료가 종료되었습니다', detail: `다음 진료 ${nextOpenLabel(now)}부터`, dow: now.dow };
    }
    if (plan.lunch && t >= LUNCH.start && t < LUNCH.end) {
      return { state: 'break', label: '점심시간입니다', detail: `${fmt(LUNCH.end)}에 오후 진료를 시작합니다`, dow: now.dow };
    }
    if (t >= plan.close - RECEPTION_GAP) {
      return { state: 'break', label: '오늘 접수가 마감되었습니다', detail: `진료는 ${fmt(plan.close)}에 종료됩니다 · 다음 진료 ${nextOpenLabel(now)}`, dow: now.dow };
    }
    const night = plan.close >= 1200 ? ' · 야간진료' : '';
    return { state: 'open', label: `지금 진료 중${night}`, detail: `오늘 ${fmt(plan.close)}까지 · 접수 마감 ${fmt(plan.close - RECEPTION_GAP)}`, dow: now.dow };
  };

  const renderStatus = () => {
    const s = computeStatus();
    $$('[data-status-dot]').forEach((el) => {
      el.classList.remove('is-open', 'is-break', 'is-closed');
      el.classList.add(`is-${s.state}`);
    });
    $$('[data-status-label]').forEach((el) => { el.textContent = s.label; });
    $$('[data-status-detail]').forEach((el) => { el.textContent = s.detail; });
    $$('.hours tr[data-day]').forEach((row) => {
      row.classList.toggle('is-today', Number(row.dataset.day) === s.dow);
    });
  };
  renderStatus();
  window.setInterval(renderStatus, 60 * 1000);

  /* ---------- consult topic preset ---------- */
  const topicSelect = $('#cfTopic');
  const setTopic = (topic) => {
    if (!topic || !topicSelect) return;
    const match = Array.from(topicSelect.options).find((o) => o.text === topic || o.value === topic);
    if (match) topicSelect.value = match.value;
  };
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-topic]');
    if (el) setTopic(el.dataset.topic);
  });

  /* ---------- tabs ---------- */
  const tablist = $('.flow-tabs');
  if (tablist) {
    const tabs = $$('[role="tab"]', tablist);
    const ink = $('.flow-tab-ink', tablist);
    const moveInk = (tab) => {
      if (!ink || !tab) return;
      ink.style.width = `${tab.offsetWidth}px`;
      ink.style.transform = `translateX(${tab.offsetLeft - 6}px)`;
    };
    const activate = (tab, focus = true) => {
      tabs.forEach((t) => {
        const selected = t === tab;
        t.setAttribute('aria-selected', String(selected));
        t.tabIndex = selected ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !selected;
      });
      if (focus) tab.focus();
      moveInk(tab);
      if (tablist.scrollWidth > tablist.clientWidth) {
        tab.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      }
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => activate(tab, false));
      tab.addEventListener('keydown', (e) => {
        const keys = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
        if (!(e.key in keys)) return;
        e.preventDefault();
        const next = (keys[e.key] + tabs.length) % tabs.length;
        activate(tabs[next]);
      });
    });
    const selected = () => tabs.find((t) => t.getAttribute('aria-selected') === 'true');
    moveInk(selected());
    window.addEventListener('resize', () => moveInk(selected()));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => moveInk(selected()));
  }

  /* ---------- carousel ---------- */
  const track = $('#carTrack');
  if (track) {
    const prev = $('#carPrev');
    const next = $('#carNext');
    const bar = $('#carBar');
    const step = () => {
      const item = $('.car-item', track);
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return item ? item.getBoundingClientRect().width + gap : track.clientWidth;
    };
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max - 2;
      const ratio = track.clientWidth / track.scrollWidth;
      const progress = max > 0 ? track.scrollLeft / max : 0;
      bar.style.width = `${Math.min(100, ratio * 100)}%`;
      bar.style.transform = `translateX(${progress * ((1 / ratio) - 1) * 100}%)`;
    };
    const behavior = () => (reduceMotion.matches ? 'auto' : 'smooth');
    prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: behavior() }));
    next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: behavior() }));
    track.addEventListener('keydown', (e) => {
      if (e.target !== track) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); track.scrollBy({ left: step(), behavior: behavior() }); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); track.scrollBy({ left: -step(), behavior: behavior() }); }
    });
    track.addEventListener('scroll', () => window.requestAnimationFrame(update), { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ---------- dialogs ---------- */
  let lastFocus = null;
  const openDialog = (dialog) => {
    if (!dialog || dialog.open) return;
    lastFocus = document.activeElement;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    document.body.classList.add('modal-lock');
  };
  const closeDialog = (dialog) => {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else { dialog.removeAttribute('open'); dialog.dispatchEvent(new Event('close')); }
  };
  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('close', () => {
      document.body.classList.remove('modal-lock');
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
      lastFocus = null;
    });
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog || e.target.closest('[data-close-dialog]')) closeDialog(dialog);
    });
  });
  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-open-dialog]');
    if (opener) openDialog(document.getElementById(opener.dataset.openDialog));
  });

  /* ---------- detail modal (clinic & equipment) ---------- */
  const detailDialog = $('#detailDialog');
  const detailBody = $('#detailBody');
  const detailImg = $('#detailImg');
  const TOPIC_BY_TPL = {
    'tpl-treat-rhinitis': '코 · 비염 · 축농증',
    'tpl-treat-ear': '귀 · 중이염 · 난청 · 이명',
    'tpl-treat-throat': '목 · 편도 · 성대',
    'tpl-treat-dizziness': '어지럼 · 이석증',
    'tpl-treat-sleep': '수면 · 코골이 · 수면무호흡',
    'tpl-treat-allergy': '알레르기 · 면역치료',
    'tpl-equip-sleep': '수면 · 코골이 · 수면무호흡',
    'tpl-equip-vng': '어지럼 · 이석증'
  };
  const buildCta = (topic) => {
    const wrap = document.createElement('div');
    wrap.className = 'detail-cta';
    const consult = document.createElement('a');
    consult.href = '#consult';
    consult.className = 'btn btn-primary';
    consult.textContent = '이 진료로 상담 신청';
    consult.addEventListener('click', (e) => {
      e.preventDefault();
      setTopic(topic);
      lastFocus = null;
      closeDialog(detailDialog);
      const target = document.getElementById('consult');
      target.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
      const nameField = document.getElementById('cfName');
      if (nameField) window.setTimeout(() => nameField.focus({ preventScroll: true }), 50);
    });
    const tel = document.createElement('a');
    tel.href = 'tel:02-6450-0600';
    tel.className = 'btn btn-ghost';
    tel.textContent = '전화 문의';
    wrap.append(consult, tel);
    return wrap;
  };
  $$('[data-detail]').forEach((card) => {
    card.addEventListener('click', () => {
      const tpl = document.getElementById(card.dataset.detail);
      if (!tpl || !detailDialog) return;
      detailBody.replaceChildren(tpl.content.cloneNode(true), buildCta(TOPIC_BY_TPL[card.dataset.detail] || ''));
      const cardImg = $('img', card);
      detailImg.src = card.dataset.img;
      detailImg.alt = cardImg ? cardImg.alt : '';
      openDialog(detailDialog);
      const panel = detailDialog.querySelector('.modal-panel');
      panel.scrollTop = 0;
      window.requestAnimationFrame(() => { panel.scrollTop = 0; });
    });
  });

  /* ---------- lightbox ---------- */
  const lightbox = $('#lightbox');
  const galleryItems = $$('#spaceGallery .bento-item');
  if (lightbox && galleryItems.length) {
    const lbImg = $('#lbImg');
    const lbCap = $('#lbCap');
    const lbCount = $('#lbCount');
    let index = 0;
    const show = (i) => {
      index = (i + galleryItems.length) % galleryItems.length;
      const item = galleryItems[index];
      const img = $('img', item);
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt;
      lbCap.textContent = $('.bento-cap', item).textContent;
      lbCount.textContent = `${index + 1} / ${galleryItems.length}`;
    };
    galleryItems.forEach((item, i) => {
      item.addEventListener('click', () => { show(i); openDialog(lightbox); });
    });
    $('#lbPrev').addEventListener('click', () => show(index - 1));
    $('#lbNext').addEventListener('click', () => show(index + 1));
    lightbox.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') show(index - 1);
      if (e.key === 'ArrowRight') show(index + 1);
    });
    let touchX = null;
    lightbox.addEventListener('touchstart', (e) => { touchX = e.changedTouches[0].clientX; }, { passive: true });
    lightbox.addEventListener('touchend', (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 48) show(index + (dx < 0 ? 1 : -1));
      touchX = null;
    });
  }

  /* ---------- FAQ: one open at a time ---------- */
  const faqItems = $$('.faq-item');
  faqItems.forEach((item) => {
    item.addEventListener('toggle', () => {
      if (!item.open) return;
      faqItems.forEach((other) => { if (other !== item) other.open = false; });
    });
  });

  /* ---------- consult form ---------- */
  const form = $('#consultForm');
  if (form) {
    const nameInput = $('#cfName');
    const phoneInput = $('#cfPhone');
    const agreeInput = $('#cfAgree');
    const msgInput = $('#cfMsg');
    const countEl = $('#cfMsgCount [data-count]');
    const done = $('#consultDone');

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

    const validators = {
      name: () => {
        const v = nameInput.value.trim();
        if (!v) return '성함을 입력해 주세요.';
        if (v.length < 2) return '성함을 2자 이상 입력해 주세요.';
        if (!/^[가-힣a-zA-Z\s]+$/.test(v)) return '성함은 한글 또는 영문으로 입력해 주세요.';
        return '';
      },
      phone: () => {
        const v = phoneInput.value.trim();
        if (!v) return '연락처를 입력해 주세요.';
        if (!/^(01[016789]-\d{3,4}-\d{4}|0\d{1,2}-\d{3,4}-\d{4})$/.test(v)) return '연락처 형식을 확인해 주세요. (010-1234-5678)';
        return '';
      },
      agree: () => (agreeInput.checked ? '' : '개인정보 수집 · 이용에 동의해 주세요.')
    };
    const fields = { name: nameInput, phone: phoneInput, agree: agreeInput };

    const setError = (input, message) => {
      const err = document.getElementById(input.getAttribute('aria-describedby').split(' ').pop());
      if (err) err.textContent = message;
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
      return !message;
    };

    phoneInput.addEventListener('input', () => {
      phoneInput.value = formatPhone(phoneInput.value);
      if (phoneInput.getAttribute('aria-invalid') === 'true') setError(phoneInput, validators.phone());
    });
    nameInput.addEventListener('input', () => {
      if (nameInput.getAttribute('aria-invalid') === 'true') setError(nameInput, validators.name());
    });
    [nameInput, phoneInput].forEach((input) => {
      input.addEventListener('blur', () => { if (input.value.trim()) setError(input, validators[input.name]()); });
    });
    agreeInput.addEventListener('change', () => setError(agreeInput, validators.agree()));
    msgInput.addEventListener('input', () => { countEl.textContent = String(msgInput.value.length); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const results = Object.keys(fields).map((key) => ({ key, ok: setError(fields[key], validators[key]()) }));
      const firstBad = results.find((r) => !r.ok);
      if (firstBad) { fields[firstBad.key].focus(); return; }

      const data = new FormData(form);
      const rows = [
        ['연락처', data.get('phone')],
        ['상담 클리닉', data.get('topic') || '미선택'],
        ['연락 시간', data.get('time')]
      ];
      $('#consultDoneName').textContent = String(data.get('name')).trim();
      const summary = $('#consultSummary');
      summary.replaceChildren(...rows.map(([k, v]) => {
        const row = document.createElement('div');
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = k;
        dd.textContent = v;
        row.append(dt, dd);
        return row;
      }));
      form.hidden = true;
      done.hidden = false;
      done.focus();
    });

    $('#consultReset').addEventListener('click', () => {
      form.reset();
      countEl.textContent = '0';
      Object.values(fields).forEach((input) => setError(input, ''));
      done.hidden = true;
      form.hidden = false;
      nameInput.focus();
    });
  }

  /* ---------- reveal on scroll ---------- */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    const revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        obs.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach((el) => revealObserver.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('in'));
  }

  /* ---------- year ---------- */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(kstNow().y);
})();
