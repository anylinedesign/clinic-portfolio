/* =========================================================
   해뜰소아청소년과의원 — interactions
   ========================================================= */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Image fallback (keeps warm gradient when a file is unavailable) ---------- */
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
  window.matchMedia('(min-width: 1081px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  /* ---------- Hero video ---------- */
  const video = $('#heroVideo');
  const videoToggle = $('#heroVideoToggle');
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
    if (source) source.addEventListener('error', () => { videoToggle.hidden = true; });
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
  // 설날 · 추석 당일 휴진
  const CLOSED_DAYS = new Set(['2026-02-17', '2026-09-25', '2027-02-07', '2027-09-15']);
  const DAY_NAMES = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  const RECEPTION_CUTOFF = 30;

  const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
  const fmt = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
  const SCHEDULE = {
    weekday: { open: toMin('09:00'), close: toMin('18:30'), lunch: [toMin('13:00'), toMin('14:00')], label: '평일' },
    saturday: { open: toMin('09:00'), close: toMin('14:00'), lunch: null, label: '토요일' },
    holiday: { open: toMin('09:00'), close: toMin('13:00'), lunch: null, label: '일·공휴일 열린진료' }
  };

  const seoulParts = (date) => {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(date).reduce((acc, p) => ({ ...acc, [p.type]: p.value }), {});
    const ymd = `${parts.year}-${parts.month}-${parts.day}`;
    const dow = new Date(`${ymd}T00:00:00Z`).getUTCDay();
    return { ymd, dow, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
  };

  const dayInfo = (ymd, dow) => {
    if (CLOSED_DAYS.has(ymd)) return { closed: true, holiday: true };
    if (dow === 0 || HOLIDAYS.has(ymd)) return { closed: false, holiday: true, plan: SCHEDULE.holiday };
    if (dow === 6) return { closed: false, holiday: false, plan: SCHEDULE.saturday };
    return { closed: false, holiday: false, plan: SCHEDULE.weekday };
  };

  const nextOpening = (now) => {
    for (let i = 1; i <= 10; i += 1) {
      const p = seoulParts(new Date(now.getTime() + i * 86400000));
      const info = dayInfo(p.ymd, p.dow);
      if (!info.closed) {
        const when = i === 1 ? '내일' : DAY_NAMES[p.dow];
        return `${when} ${fmt(info.plan.open)} 진료 시작`;
      }
    }
    return '다음 진료일은 전화로 안내해 드립니다';
  };

  const computeStatus = (now = new Date()) => {
    const { ymd, dow, minutes } = seoulParts(now);
    const info = dayInfo(ymd, dow);
    if (info.closed) {
      return { state: 'closed', label: '오늘 휴진', sub: `설·추석 당일 휴진 · ${nextOpening(now)}`, dow, holiday: true };
    }
    const { open, close, lunch, label } = info.plan;
    const cutoff = close - RECEPTION_CUTOFF;
    const base = { dow, holiday: info.holiday };
    if (minutes < open) return { ...base, state: 'soon', label: '진료 준비 중', sub: `오늘 ${fmt(open)} 진료 시작 · ${label}` };
    if (minutes >= close) return { ...base, state: 'closed', label: '오늘 진료 마감', sub: nextOpening(now) };
    if (lunch && minutes >= lunch[0] && minutes < lunch[1]) {
      return { ...base, state: 'lunch', label: '점심시간', sub: `${fmt(lunch[1])}부터 오후 진료 재개` };
    }
    if (minutes >= cutoff) return { ...base, state: 'soon', label: '접수 마감', sub: `오늘 ${fmt(close)} 진료 종료 · ${nextOpening(now)}` };
    const lunchNote = lunch && minutes < lunch[0] ? ` · 점심 ${fmt(lunch[0])}–${fmt(lunch[1])}` : '';
    return { ...base, state: 'open', label: info.holiday ? '열린진료 중' : '진료 중', sub: `오늘 ${fmt(close)}까지 (접수 ${fmt(cutoff)} 마감)${lunchNote}` };
  };

  const renderStatus = () => {
    const s = computeStatus();
    $$('[data-status-pill]').forEach((el) => { el.dataset.state = s.state; });
    $$('[data-status-label]').forEach((el) => { el.textContent = s.label; });
    $$('[data-status-text]').forEach((el) => { el.textContent = s.label; });
    $$('[data-status-sub]').forEach((el) => { el.textContent = s.sub; });
    const heroCard = $('.hero-card--status');
    if (heroCard) heroCard.dataset.state = s.state;
    $$('.hours-table tr[data-days]').forEach((row) => {
      const days = row.dataset.days.split(',');
      const match = s.holiday ? days.includes('holiday') : days.includes(String(s.dow));
      row.classList.toggle('is-today', match);
    });
  };
  renderStatus();
  setInterval(renderStatus, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) renderStatus(); });

  /* ---------- Clinic tabs ---------- */
  const tabs = $$('#clinicTabs [role="tab"]');
  const activateTab = (tab, focus = false) => {
    tabs.forEach((t) => {
      const selected = t === tab;
      t.setAttribute('aria-selected', String(selected));
      t.tabIndex = selected ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !selected;
    });
    if (focus) tab.focus();
    tab.scrollIntoView({ block: 'nearest', inline: 'center', behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => activateTab(tab));
    tab.addEventListener('keydown', (e) => {
      const keys = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
      if (!(e.key in keys)) return;
      e.preventDefault();
      activateTab(tabs[(keys[e.key] + tabs.length) % tabs.length], true);
    });
  });
  $$('[data-open-tab]').forEach((card) => {
    card.addEventListener('click', () => {
      const tab = document.getElementById(`tab-${card.dataset.openTab}`);
      if (tab) activateTab(tab);
    });
  });

  /* ---------- Consult topic prefill ---------- */
  const topicSelect = $('#cfTopic');
  const setTopic = (topic) => {
    if (!topicSelect || !topic) return;
    const option = Array.from(topicSelect.options).find((o) => o.value === topic || o.text === topic);
    if (option) topicSelect.value = option.value || option.text;
  };
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-consult-topic]');
    if (trigger) setTopic(trigger.dataset.consultTopic);
  });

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

  /* ---------- Detail modal (programs + equipment) ---------- */
  const DETAIL_TOPIC = {
    'p-respiratory': '호흡기·발열·감기', 'e-nebulizer': '호흡기·발열·감기', 'e-rapidtest': '호흡기·발열·감기', 'e-otoscope': '호흡기·발열·감기',
    'p-growth': '성장·성조숙증', 'e-boneage': '성장·성조숙증', 'e-growth': '성장·성조숙증',
    'p-vaccine': '예방접종', 'p-checkup': '영유아 건강검진', 'p-allergy': '알레르기·아토피·비염',
    'p-fluid': '수액·영양 회복', 'e-ultrasound': '기타 문의'
  };
  const detailModal = $('#detailModal');
  const detailMedia = $('#detailMedia');
  const detailBody = $('#detailBody');
  const detailConsult = $('#detailConsult');
  let detailTopic = '';

  $$('[data-detail]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const src = document.getElementById(btn.dataset.detail);
      if (!src) return;
      detailBody.replaceChildren(...Array.from(src.children).map((n) => n.cloneNode(true)));
      const heading = $('h3', detailBody);
      if (heading) heading.id = 'detailTitle';
      const img = $('img', btn);
      detailMedia.replaceChildren();
      detailMedia.classList.toggle('is-square', btn.classList.contains('equip-card'));
      detailMedia.classList.remove('img-missing');
      if (img) {
        const clone = document.createElement('img');
        clone.src = img.currentSrc || img.src;
        clone.alt = img.alt;
        clone.addEventListener('error', () => markMissing(clone), { once: true });
        if (img.classList.contains('is-missing')) markMissing(clone);
        detailMedia.append(clone);
      }
      detailTopic = DETAIL_TOPIC[btn.dataset.detail] || '';
      openDialog(detailModal);
    });
  });
  if (detailConsult) {
    detailConsult.addEventListener('click', () => {
      setTopic(detailTopic);
      lastFocus = $('#cfName');
      closeDialog(detailModal);
    });
  }

  /* ---------- Program carousel ---------- */
  const track = $('#progTrack');
  const prevBtn = $('#progPrev');
  const nextBtn = $('#progNext');
  const bar = $('#progBar');
  if (track) {
    const step = () => {
      const card = $('.prog-card', track);
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return card ? card.getBoundingClientRect().width + gap : track.clientWidth;
    };
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const ratio = max > 0 ? track.scrollLeft / max : 0;
      const visible = max > 0 ? track.clientWidth / track.scrollWidth : 1;
      if (bar) {
        bar.style.width = `${visible * 100}%`;
        bar.style.transform = `translateX(${(ratio * (1 - visible) / visible) * 100}%)`;
      }
      if (prevBtn) prevBtn.disabled = track.scrollLeft <= 4;
      if (nextBtn) nextBtn.disabled = track.scrollLeft >= max - 4;
    };
    if (prevBtn) prevBtn.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    if (nextBtn) nextBtn.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
    track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    window.addEventListener('resize', update);
    update();
  }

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

  /* ---------- Consult form ---------- */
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
        if (!v) return '보호자 성함을 입력해 주세요.';
        if (!/^[가-힣a-zA-Z\s]{2,20}$/.test(v)) return '성함은 한글 또는 영문 2자 이상으로 입력해 주세요.';
        return '';
      },
      phone: () => {
        const d = phoneInput.value.replace(/\D/g, '');
        if (!d) return '연락받으실 번호를 입력해 주세요.';
        if (!/^(01[016789]\d{7,8}|0[2-6]\d{7,9})$/.test(d)) return '전화번호 형식을 다시 확인해 주세요.';
        return '';
      },
      agree: () => (agreeInput.checked ? '' : '개인정보 수집 · 이용에 동의해 주세요.')
    };

    const setError = (input, message) => {
      const field = input.closest('.field');
      const errEl = document.getElementById(`${input.id}Err`);
      if (field) field.classList.toggle('has-error', Boolean(message));
      if (errEl) errEl.textContent = message;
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
    nameInput.addEventListener('blur', () => { if (nameInput.value) setError(nameInput, validators.name()); });
    phoneInput.addEventListener('blur', () => { if (phoneInput.value) setError(phoneInput, validators.phone()); });
    agreeInput.addEventListener('change', () => setError(agreeInput, validators.agree()));
    msgInput.addEventListener('input', () => { countEl.textContent = String(msgInput.value.length); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const results = [
        setError(nameInput, validators.name()),
        setError(phoneInput, validators.phone()),
        setError(agreeInput, validators.agree())
      ];
      if (results.includes(false)) {
        const firstInvalid = $('[aria-invalid="true"]', form);
        if (firstInvalid) firstInvalid.focus();
        toast('입력 내용을 다시 확인해 주세요.');
        return;
      }
      const data = new FormData(form);
      const rows = [
        ['연락처', data.get('phone')],
        ['아이 나이', data.get('age') || '선택 안 함'],
        ['상담 항목', data.get('topic') || '선택 안 함'],
        ['통화 희망', data.get('time')]
      ];
      const summary = $('#consultSummary');
      summary.replaceChildren(...rows.map(([k, v]) => {
        const row = document.createElement('div');
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = k;
        dd.textContent = String(v);
        row.append(dt, dd);
        return row;
      }));
      $('#consultDoneName').textContent = String(data.get('name')).trim();
      form.hidden = true;
      done.hidden = false;
      done.focus();
    });

    $('#consultReset').addEventListener('click', () => {
      form.reset();
      countEl.textContent = '0';
      $$('[aria-invalid]', form).forEach((el) => setError(el, ''));
      done.hidden = true;
      form.hidden = false;
      nameInput.focus();
    });
  }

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
