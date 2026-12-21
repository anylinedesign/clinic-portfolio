/* =========================================================
   바로움정형외과의원 — site interactions
   ========================================================= */
(() => {
  'use strict';

  const root = document.documentElement;
  root.classList.remove('no-js');

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileQuery = window.matchMedia('(max-width: 980px)');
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

  /* current section → nav highlight */
  const navMap = {
    about: '#about', principle: '#about', system: '#about', space: '#about',
    clinic: '#clinic', diagnostics: '#diagnostics', treatment: '#diagnostics',
    faq: '#faq', visit: '#visit'
  };
  if ('IntersectionObserver' in window) {
    const navLinks = $$('.nav-link');
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const target = navMap[entry.target.id];
        navLinks.forEach((l) => l.classList.toggle('is-current', l.getAttribute('href') === target));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(navMap).forEach((id) => {
      const el = document.getElementById(id);
      if (el) sectionObserver.observe(el);
    });
  }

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
  mobileQuery.addEventListener('change', (e) => { if (!e.matches) setMenu(false); });

  /* ---------- Hero video ---------- */
  const video = $('#heroVideo');
  const videoToggle = $('#heroVideoToggle');
  if (video && videoToggle) {
    const label = $('.hero-video-toggle-label', videoToggle);
    const setPaused = (paused) => {
      videoToggle.setAttribute('aria-pressed', String(paused));
      videoToggle.setAttribute('aria-label', paused ? '배경 영상 재생' : '배경 영상 일시정지');
      label.textContent = paused ? '영상 재생' : '영상 일시정지';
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
    video.addEventListener('error', () => { videoToggle.hidden = true; }, true);
  }

  /* ---------- Clinic tabs + anatomy map ---------- */
  const tablist = $('.tablist');
  const tabs = tablist ? $$('[role="tab"]', tablist) : [];
  const indicator = tablist ? $('.tab-indicator', tablist) : null;
  const spots = $$('.bm-spot');
  const partCards = $$('.part-card');
  const selectedTab = () => tabs.find((t) => t.getAttribute('aria-selected') === 'true');
  const keyOf = (tab) => tab.id.replace('tab-', '');

  const moveIndicator = (tab) => {
    if (!indicator || !tab) return;
    indicator.style.width = `${tab.offsetWidth}px`;
    indicator.style.transform = `translateX(${tab.offsetLeft}px)`;
  };

  const syncMarkers = (key) => {
    spots.forEach((s) => {
      const on = s.dataset.spot === key;
      s.classList.toggle('is-active', on);
      s.setAttribute('aria-pressed', String(on));
    });
    partCards.forEach((c) => c.classList.toggle('is-active', c.dataset.tabTarget === key));
  };

  const activateTab = (tab, { focus = false } = {}) => {
    if (!tab) return;
    tabs.forEach((t) => {
      const selected = t === tab;
      t.setAttribute('aria-selected', String(selected));
      t.tabIndex = selected ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (!panel) return;
      panel.hidden = !selected;
      if (selected) {
        panel.classList.remove('is-entering');
        void panel.offsetWidth;
        panel.classList.add('is-entering');
      }
    });
    moveIndicator(tab);
    syncMarkers(keyOf(tab));
    if (tablist) {
      const left = tab.offsetLeft - (tablist.clientWidth - tab.offsetWidth) / 2;
      tablist.scrollTo({ left, behavior: scrollBehavior() });
    }
    if (focus) tab.focus();
  };

  const tabById = (key) => document.getElementById(`tab-${key}`);

  if (tabs.length) {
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
    syncMarkers(keyOf(selectedTab() || tabs[0]));
    requestAnimationFrame(() => moveIndicator(selectedTab()));
    window.addEventListener('resize', () => moveIndicator(selectedTab()));
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => moveIndicator(selectedTab()));
    }
  }

  const matchBox = $('#clinicMatch');
  const clinicTabs = $('.clinic-tabs');
  const scrollToMatch = () => {
    if (matchBox) matchBox.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  };
  partCards.forEach((card) => {
    card.addEventListener('click', () => {
      activateTab(tabById(card.dataset.tabTarget));
      scrollToMatch();
    });
  });
  spots.forEach((spot) => {
    spot.addEventListener('click', () => {
      activateTab(tabById(spot.dataset.spot));
      if (mobileQuery.matches && clinicTabs) {
        clinicTabs.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
      }
    });
  });
  $$('[data-tab-link]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      activateTab(tabById(link.dataset.tabLink));
      scrollToMatch();
    });
  });

  /* ---------- Consult topic preselect ---------- */
  const topicSelect = $('#cfTopic');
  const messageField = $('#cfMsg');
  const setTopic = (value) => {
    if (!topicSelect || !value) return;
    const found = Array.from(topicSelect.options).some((o) => o.value === value);
    if (found) topicSelect.value = value;
  };
  $$('[data-consult-topic]').forEach((el) => {
    el.addEventListener('click', () => setTopic(el.dataset.consultTopic));
  });

  /* ---------- Dialogs ---------- */
  const openDialog = (dialog) => {
    if (!dialog || dialog.open) return;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    setScrollLock(dialog.id, true);
  };
  const closeDialog = (dialog) => {
    if (!dialog || !dialog.open) return;
    if (typeof dialog.close === 'function') dialog.close();
    else {
      dialog.removeAttribute('open');
      setScrollLock(dialog.id, false);
    }
  };

  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('close', () => setScrollLock(dialog.id, false));
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog || e.target.closest('[data-close-dialog]')) closeDialog(dialog);
    });
  });
  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-open-dialog]');
    if (!opener) return;
    e.preventDefault();
    openDialog(document.getElementById(opener.dataset.openDialog));
  });

  /* detail dialog (equipment & treatments) */
  const detailDialog = $('#detailDialog');
  const detailBody = $('#detailDialogBody');
  const detailImg = $('#detailDialogImg');
  const detailConsult = detailDialog ? $('[data-detail-consult]', detailDialog) : null;
  const detailTopics = {
    'eq-mri': 'MRI·정밀검사',
    'eq-ultrasound': 'MRI·정밀검사',
    'eq-xray': 'MRI·정밀검사',
    'eq-carm': '비수술 치료',
    'eq-eswt': '비수술 치료',
    'eq-rehab': '스포츠 손상·재활',
    'tr-carm': '비수술 치료',
    'tr-eswt': '비수술 치료',
    'tr-manual': '비수술 치료',
    'tr-exercise': '비수술 치료',
    'tr-ultrasound': '비수술 치료',
    'tr-sports': '스포츠 손상·재활'
  };

  $$('[data-detail]').forEach((card) => {
    card.addEventListener('click', () => {
      const key = card.dataset.detail;
      const tpl = document.getElementById(`detail-${key}`);
      if (!tpl || !detailDialog) return;
      detailBody.replaceChildren(tpl.content.cloneNode(true));
      const heading = $('h3', detailBody);
      if (heading) heading.id = 'detailDialogTitle';
      const cardImg = $('img', card);
      if (cardImg) {
        detailImg.src = cardImg.currentSrc || cardImg.src;
        detailImg.alt = cardImg.alt;
      }
      if (detailConsult) {
        detailConsult.dataset.topic = detailTopics[key] || '기타';
        detailConsult.dataset.title = heading ? heading.textContent.trim() : '';
      }
      openDialog(detailDialog);
      const panel = $('.modal-panel', detailDialog);
      if (panel) panel.scrollTop = 0;
    });
  });

  const consultBox = $('#consult');
  if (detailConsult) {
    detailConsult.addEventListener('click', (e) => {
      e.preventDefault();
      setTopic(detailConsult.dataset.topic);
      if (messageField && !messageField.value.trim() && detailConsult.dataset.title) {
        messageField.value = `${detailConsult.dataset.title} 상담을 희망합니다.`;
        messageField.dispatchEvent(new Event('input'));
      }
      closeDialog(detailDialog);
      requestAnimationFrame(() => {
        if (consultBox) consultBox.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
      });
    });
  }

  /* ---------- Treatment slider ---------- */
  $$('[data-slider]').forEach((slider) => {
    const track = $('[data-slider-track]', slider);
    const items = track ? $$('.treat-item', track) : [];
    const prev = $('[data-slider-prev]', slider);
    const next = $('[data-slider-next]', slider);
    const current = $('[data-slider-current]', slider);
    const total = $('[data-slider-total]', slider);
    const bar = $('[data-slider-bar]', slider);
    const pad = (n) => String(n).padStart(2, '0');
    if (!items.length) return;
    total.textContent = pad(items.length);

    const step = () => {
      const a = items[0].getBoundingClientRect();
      const b = items[1] ? items[1].getBoundingClientRect() : a;
      return Math.max(1, b.left - a.left);
    };
    const update = () => {
      const maxScroll = track.scrollWidth - track.clientWidth;
      const index = Math.round(track.scrollLeft / step());
      const visible = Math.max(1, Math.round(track.clientWidth / step()));
      current.textContent = pad(Math.min(items.length, index + 1));
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= maxScroll - 2;
      const ratio = Math.min(1, visible / items.length);
      const progress = maxScroll > 0 ? track.scrollLeft / maxScroll : 0;
      bar.style.width = `${ratio * 100}%`;
      bar.style.transform = `translateX(${progress * ((1 / ratio) - 1) * 100}%)`;
    };
    prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: scrollBehavior() }));
    next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: scrollBehavior() }));
    track.addEventListener('keydown', (e) => {
      if (e.target !== track) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); next.click(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); prev.click(); }
    });
    track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    window.addEventListener('resize', update);
    update();
  });

  /* ---------- Space gallery lightbox ---------- */
  const spaceImages = [
    { src: 'assets/img/space-waiting.jpg', caption: '대기 라운지 — 여유 있는 좌석 간격과 자연광', alt: '자연광이 드는 넓은 대기 라운지' },
    { src: 'assets/img/space-entrance.jpg', caption: '출입구 — 서교메디컬빌딩 5층', alt: '바로움정형외과의원 출입구' },
    { src: 'assets/img/space-counter.jpg', caption: '접수 데스크', alt: '밝고 정돈된 접수 데스크' },
    { src: 'assets/img/space-exam.jpg', caption: '진료실 — 영상을 함께 보는 판독 모니터', alt: '영상 판독 모니터가 있는 원장 진료실' },
    { src: 'assets/img/space-rehab.jpg', caption: '운동재활 공간 — 기능 평가와 운동치료', alt: '재활 장비를 갖춘 넓은 운동재활 공간' },
    { src: 'assets/img/space-treatment.jpg', caption: '치료실 — 도수·체외충격파 독립 공간', alt: '커튼으로 분리된 독립 치료실' }
  ];
  const lightbox = $('#lightbox');
  if (lightbox) {
    const lbImg = $('#lbImg');
    const lbCaption = $('#lbCaption');
    const lbCount = $('#lbCount');
    let index = 0;

    const show = (i) => {
      index = (i + spaceImages.length) % spaceImages.length;
      const item = spaceImages[index];
      lbImg.classList.remove('is-swapping');
      void lbImg.offsetWidth;
      lbImg.classList.add('is-swapping');
      lbImg.src = item.src;
      lbImg.alt = item.alt;
      lbCaption.textContent = item.caption;
      lbCount.textContent = `${index + 1} / ${spaceImages.length}`;
      const preload = new Image();
      preload.src = spaceImages[(index + 1) % spaceImages.length].src;
    };

    $$('.space-photo').forEach((btn) => {
      btn.addEventListener('click', () => {
        show(Number(btn.dataset.index) || 0);
        openDialog(lightbox);
      });
    });
    $('#lbPrev').addEventListener('click', () => show(index - 1));
    $('#lbNext').addEventListener('click', () => show(index + 1));
    lightbox.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
    });
    let touchX = null;
    lightbox.addEventListener('touchstart', (e) => { touchX = e.changedTouches[0].clientX; }, { passive: true });
    lightbox.addEventListener('touchend', (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 48) show(dx < 0 ? index + 1 : index - 1);
      touchX = null;
    }, { passive: true });
  }

  /* ---------- FAQ: one open at a time (fallback for details[name]) ---------- */
  const faqItems = $$('.faq-item');
  faqItems.forEach((item) => {
    item.addEventListener('toggle', () => {
      if (!item.open) return;
      faqItems.forEach((other) => { if (other !== item && other.open) other.open = false; });
    });
  });

  /* ---------- Live clinic status (Asia/Seoul) ---------- */
  const LAST_CALL = 30;
  const schedule = {
    0: [],
    1: [[540, 780], [840, 1140]],
    2: [[540, 780], [840, 1230]],
    3: [],
    4: [[540, 780], [840, 1230]],
    5: [[540, 780], [840, 1140]],
    6: [[540, 840]]
  };
  const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
  const dayNotes = {
    1: '점심 13:00 – 14:00',
    2: '야간진료 · 점심 13:00 – 14:00',
    4: '야간진료 · 점심 13:00 – 14:00',
    5: '점심 13:00 – 14:00',
    6: '토요일 · 점심시간 없이 진료'
  };
  const dayIndex = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

  const seoulNow = () => {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Seoul', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      }).formatToParts(new Date());
      const get = (type) => (parts.find((p) => p.type === type) || {}).value;
      return { day: dayIndex[get('weekday')], minutes: (Number(get('hour')) % 24) * 60 + Number(get('minute')) };
    } catch (err) {
      const d = new Date();
      return { day: d.getDay(), minutes: d.getHours() * 60 + d.getMinutes() };
    }
  };

  const nextOpenDay = (day) => {
    for (let i = 1; i <= 7; i += 1) {
      const d = (day + i) % 7;
      if (schedule[d].length) return { day: d, label: i === 1 ? '내일' : `${dayNames[d]}요일` };
    }
    return null;
  };

  const computeStatus = ({ day, minutes }) => {
    const slots = schedule[day] || [];
    if (!slots.length) return { state: 'closed', text: '오늘 휴진', short: '휴진' };
    const last = slots[slots.length - 1][1];
    const active = slots.find(([s, e]) => minutes >= s && minutes < e);
    if (active) {
      if (active[1] === last && minutes >= last - LAST_CALL) {
        return { state: 'soon', text: '접수 마감 임박', short: '마감임박' };
      }
      return { state: 'open', text: '지금 진료 중', short: '진료중' };
    }
    if (minutes < slots[0][0]) return { state: 'before', text: '진료 시작 전', short: '준비중' };
    if (minutes >= last) return { state: 'after', text: '오늘 진료 종료', short: '종료' };
    return { state: 'break', text: '점심시간', short: '점심' };
  };

  const renderStatus = () => {
    const now = seoulNow();
    const status = computeStatus(now);
    $$('[data-live-status]').forEach((el) => {
      el.dataset.state = status.state;
      const text = $('[data-live-text]', el);
      const short = $('[data-live-short]', el);
      if (text) text.textContent = status.text;
      if (short) short.textContent = status.short;
    });

    const slots = schedule[now.day] || [];
    const hoursEl = $('[data-live-hours]');
    const noteEl = $('[data-live-note]');
    if (hoursEl && noteEl) {
      const nextDay = nextOpenDay(now.day);
      const nextText = nextDay ? `다음 진료 ${nextDay.label} ${hhmm(schedule[nextDay.day][0][0])}부터` : '';
      if (!slots.length) {
        hoursEl.textContent = `오늘(${dayNames[now.day]}) 휴진`;
        noteEl.textContent = nextText;
      } else {
        hoursEl.textContent = `오늘(${dayNames[now.day]}) ${hhmm(slots[0][0])} – ${hhmm(slots[slots.length - 1][1])}`;
        noteEl.textContent = status.state === 'after' ? nextText : `${dayNotes[now.day] || ''} · 접수 마감 ${hhmm(slots[slots.length - 1][1] - LAST_CALL)}`;
      }
    }

    $$('.hours-table tr[data-days]').forEach((row) => {
      const days = row.dataset.days.split(',').map(Number);
      row.classList.toggle('is-today', days.includes(now.day));
    });
  };
  renderStatus();
  setInterval(renderStatus, 60 * 1000);

  /* ---------- Quick consult form ---------- */
  const form = $('#consultForm');
  if (form) {
    const nameInput = $('#cfName');
    const phoneInput = $('#cfPhone');
    const agreeInput = $('#cfAgree');
    const countEl = $('[data-count]', form);
    const submitBtn = $('.consult-submit', form);
    const formWrap = $('#consultFormWrap');
    const done = $('#consultDone');
    const summary = $('#consultSummary');
    const phonePattern = /^(01[016789]-?\d{3,4}-?\d{4}|0[2-6]\d?-?\d{3,4}-?\d{4})$/;

    const formatPhone = (raw) => {
      const d = raw.replace(/\D/g, '').slice(0, 11);
      if (d.startsWith('02')) {
        if (d.length < 3) return d;
        if (d.length < 6) return `${d.slice(0, 2)}-${d.slice(2)}`;
        if (d.length < 10) return `${d.slice(0, 2)}-${d.slice(2, 5)}-${d.slice(5)}`;
        return `${d.slice(0, 2)}-${d.slice(2, 6)}-${d.slice(6, 10)}`;
      }
      if (d.length < 4) return d;
      if (d.length < 8) return `${d.slice(0, 3)}-${d.slice(3)}`;
      if (d.length < 11) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
      return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
    };

    const setError = (input, message) => {
      const field = input.closest('.field');
      const errId = (input.getAttribute('aria-describedby') || '').split(' ').find((id) => id.endsWith('Err'));
      const errEl = errId ? document.getElementById(errId) : null;
      if (field) field.classList.toggle('has-error', !!message);
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
      if (errEl) errEl.textContent = message || '';
    };

    const validators = {
      name: () => {
        const v = nameInput.value.trim();
        if (!v) return '성함을 입력해 주세요.';
        if (v.length < 2) return '성함을 두 글자 이상 입력해 주세요.';
        return '';
      },
      phone: () => {
        const v = phoneInput.value.trim();
        if (!v) return '연락받으실 번호를 입력해 주세요.';
        if (!phonePattern.test(v)) return '연락처 형식을 다시 확인해 주세요.';
        return '';
      },
      agree: () => (agreeInput.checked ? '' : '개인정보 수집·이용에 동의해 주셔야 신청할 수 있습니다.')
    };
    const fields = { name: nameInput, phone: phoneInput, agree: agreeInput };

    phoneInput.addEventListener('input', () => {
      phoneInput.value = formatPhone(phoneInput.value);
      if (phoneInput.getAttribute('aria-invalid') === 'true') setError(phoneInput, validators.phone());
    });
    nameInput.addEventListener('input', () => {
      if (nameInput.getAttribute('aria-invalid') === 'true') setError(nameInput, validators.name());
    });
    agreeInput.addEventListener('change', () => setError(agreeInput, validators.agree()));
    [nameInput, phoneInput].forEach((input) => {
      input.addEventListener('blur', () => { if (input.value.trim()) setError(input, validators[input.name]()); });
    });
    if (messageField && countEl) {
      messageField.addEventListener('input', () => { countEl.textContent = String(messageField.value.length); });
    }

    const maskName = (name) => {
      const chars = Array.from(name);
      if (chars.length <= 1) return name;
      if (chars.length === 2) return `${chars[0]}*`;
      return `${chars[0]}${'*'.repeat(chars.length - 2)}${chars[chars.length - 1]}`;
    };
    const maskPhone = (phone) => phone.replace(/^(\d{2,3})-?(\d{3,4})-?(\d{4})$/, (m, a, b, c) => `${a}-${'*'.repeat(b.length)}-${c}`);

    const renderSummary = (data) => {
      const rows = [
        ['성함', maskName(data.name)],
        ['연락처', maskPhone(data.phone)],
        ['상담 분야', data.topic || '상담 시 안내'],
        ['연락 희망', data.time]
      ];
      summary.replaceChildren(...rows.map(([k, v]) => {
        const div = document.createElement('div');
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = k;
        dd.textContent = v;
        div.append(dt, dd);
        return div;
      }));
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let firstInvalid = null;
      Object.entries(validators).forEach(([key, check]) => {
        const msg = check();
        setError(fields[key], msg);
        if (msg && !firstInvalid) firstInvalid = fields[key];
      });
      if (firstInvalid) { firstInvalid.focus(); return; }

      const fd = new FormData(form);
      const data = {
        name: String(fd.get('name') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
        topic: String(fd.get('topic') || ''),
        time: String(fd.get('time') || '')
      };

      submitBtn.classList.add('is-loading');
      submitBtn.disabled = true;
      setTimeout(() => {
        submitBtn.classList.remove('is-loading');
        submitBtn.disabled = false;
        $('#consultDoneName').textContent = maskName(data.name);
        renderSummary(data);
        formWrap.hidden = true;
        done.hidden = false;
        done.focus({ preventScroll: true });
        const rectTop = consultBox.getBoundingClientRect().top;
        if (rectTop < header.offsetHeight) {
          const top = rectTop + window.scrollY - (header.offsetHeight + 16);
          window.scrollTo({ top, behavior: scrollBehavior() });
        }
      }, 900);
    });

    $('#consultReset').addEventListener('click', () => {
      form.reset();
      if (countEl) countEl.textContent = '0';
      Object.values(fields).forEach((input) => setError(input, ''));
      done.hidden = true;
      formWrap.hidden = false;
      nameInput.focus();
    });
  }

  /* ---------- Reveal on scroll ---------- */
  const reveals = $$('.reveal');
  if (!('IntersectionObserver' in window) || reduceMotion.matches) {
    reveals.forEach((el) => el.classList.add('is-visible'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach((el) => {
      const siblings = el.parentElement ? $$(':scope > .reveal', el.parentElement) : [];
      const pos = siblings.indexOf(el);
      if (pos > 0) el.style.transitionDelay = `${Math.min(pos, 5) * 0.08}s`;
      io.observe(el);
    });
  }
})();
