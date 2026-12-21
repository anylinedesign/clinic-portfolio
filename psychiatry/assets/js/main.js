/* =========================================================
   윤슬 정신건강의학과의원 — site interactions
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

  /* ---------- Mobile menu ---------- */
  const hamburger = $('#hamburger');
  const mainNav = $('#mainNav');

  const inertTargets = () => [$('#main'), $('.site-footer'), quick].filter(Boolean);
  const setMenu = (open) => {
    inertTargets().forEach((el) => { el.inert = open; });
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
      videoToggle.dataset.paused = String(paused);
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
    const hideToggle = () => { videoToggle.hidden = true; };
    if (video.error || video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) hideToggle();
    video.addEventListener('error', hideToggle, true);
  }

  /* ---------- Clinic tabs ---------- */
  const tablist = $('.tablist');
  const tabs = tablist ? $$('[role="tab"]', tablist) : [];
  const indicator = tablist ? $('.tab-indicator', tablist) : null;
  const selectedTab = () => tabs.find((t) => t.getAttribute('aria-selected') === 'true');

  const moveIndicator = (tab) => {
    if (!indicator || !tab) return;
    indicator.style.width = `${tab.offsetWidth}px`;
    indicator.style.transform = `translateX(${tab.offsetLeft}px)`;
  };

  const activateTab = (tab, { focus = false, note = null } = {}) => {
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
        $$('.tabpanel-note', panel).forEach((n) => { n.hidden = n.dataset.note !== note; });
      }
    });
    moveIndicator(tab);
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
    requestAnimationFrame(() => moveIndicator(selectedTab()));
    window.addEventListener('resize', () => moveIndicator(selectedTab()));
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => moveIndicator(selectedTab()));
    }
  }

  const matchBox = $('#clinicMatch');
  const scrollToMatch = () => {
    if (matchBox) matchBox.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  };
  $$('[data-tab-target]').forEach((card) => {
    card.addEventListener('click', () => {
      activateTab(tabById(card.dataset.tabTarget), { note: card.dataset.tabNote || null });
      scrollToMatch();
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
  let dialogOpener = null;
  let focusAfterClose = null;
  const isShown = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const openDialog = (dialog) => {
    if (!dialog || dialog.open) return;
    dialogOpener = document.activeElement;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    setScrollLock(dialog.id, true);
  };
  const closeDialog = (dialog) => {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else {
      dialog.removeAttribute('open');
      setScrollLock(dialog.id, false);
    }
  };

  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('close', () => {
      setScrollLock(dialog.id, false);
      const target = focusAfterClose || (isShown(dialogOpener) ? null : (isShown(hamburger) ? hamburger : null));
      focusAfterClose = null;
      if (target) requestAnimationFrame(() => target.focus({ preventScroll: target !== $('#cfName') }));
    });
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

  /* detail dialog (assessments & treatments) */
  const detailDialog = $('#detailDialog');
  const detailBody = $('#detailDialogBody');
  const detailImg = $('#detailDialogImg');
  const detailConsult = detailDialog ? $('[data-detail-consult]', detailDialog) : null;
  const brainStim = ['detail-tms', 'detail-tdcs'];

  $$('[data-detail]').forEach((card) => {
    card.addEventListener('click', () => {
      const src = document.getElementById(card.dataset.detail);
      if (!src || !detailDialog) return;
      detailBody.replaceChildren(...Array.from(src.children).map((n) => n.cloneNode(true)));
      const heading = $('h3', detailBody);
      if (heading) heading.id = 'detailDialogTitle';
      const cardImg = $('img', card);
      if (cardImg) {
        detailImg.src = cardImg.currentSrc || cardImg.src;
        detailImg.alt = cardImg.alt;
      }
      const title = heading ? heading.textContent.trim() : '';
      const isAssessment = !!card.closest('#assessment');
      let topic = '기타';
      if (isAssessment) topic = '검사 문의';
      else if (brainStim.includes(card.dataset.detail)) topic = 'rTMS·tDCS 치료';
      if (detailConsult) {
        detailConsult.dataset.topic = topic;
        detailConsult.dataset.title = title;
      }
      openDialog(detailDialog);
      const panel = $('.modal-panel', detailDialog);
      if (panel) panel.scrollTop = 0;
    });
  });
  if (detailConsult) {
    detailConsult.addEventListener('click', () => {
      focusAfterClose = $('#cfName');
      setTopic(detailConsult.dataset.topic);
      if (messageField && !messageField.value.trim() && detailConsult.dataset.title) {
        messageField.value = `${detailConsult.dataset.title} 관련 문의드립니다.`;
        messageField.dispatchEvent(new Event('input'));
      }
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
      const label = pad(Math.min(items.length, index + 1));
      if (current.textContent !== label) current.textContent = label;
      prev.setAttribute('aria-disabled', String(track.scrollLeft <= 2));
      next.setAttribute('aria-disabled', String(track.scrollLeft >= maxScroll - 2));
      const ratio = Math.min(1, visible / items.length);
      const progress = maxScroll > 0 ? track.scrollLeft / maxScroll : 0;
      bar.style.width = `${ratio * 100}%`;
      bar.style.transform = `translateX(${progress * ((1 / ratio) - 1) * 100}%)`;
    };
    prev.addEventListener('click', () => {
      if (prev.getAttribute('aria-disabled') !== 'true') track.scrollBy({ left: -step(), behavior: scrollBehavior() });
    });
    next.addEventListener('click', () => {
      if (next.getAttribute('aria-disabled') !== 'true') track.scrollBy({ left: step(), behavior: scrollBehavior() });
    });
    track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    window.addEventListener('resize', update);
    update();
  });

  /* ---------- Space gallery lightbox ---------- */
  const spaceImages = [
    { src: 'assets/img/space-waiting-1.jpg', caption: '대기 라운지 — 독립 좌석', alt: '서로의 시선이 닿지 않도록 배치된 독립 좌석 대기 라운지' },
    { src: 'assets/img/space-waiting-2.jpg', caption: '대기 라운지 — 창가 독서 공간', alt: '햇살이 드는 창가 독서 공간' },
    { src: 'assets/img/space-counter.jpg', caption: '접수 데스크', alt: '우드 톤의 접수 데스크' },
    { src: 'assets/img/space-exam.jpg', caption: '진료실', alt: '방음 설계된 원장 진료실' },
    { src: 'assets/img/space-entrance.jpg', caption: '출입구', alt: '윤슬 정신건강의학과의원 출입구' },
    { src: 'assets/img/space-hallway.jpg', caption: '복도', alt: '은은한 간접 조명이 비추는 복도' },
    { src: 'assets/img/space-tms-room.jpg', caption: '1인 치료실', alt: 'rTMS·tDCS 치료를 위한 1인 치료실' }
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

  /* ---------- Today's hours & open status (Asia/Seoul) ---------- */
  const schedule = {
    0: [],
    1: [[570, 780], [840, 1170]],
    2: [[570, 780], [840, 1230]],
    3: [],
    4: [[570, 780], [840, 1230]],
    5: [[570, 780], [840, 1170]],
    6: [[540, 840]]
  };
  const dayIndex = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  /* 공휴일·대체공휴일 (매년 갱신) */
  const holidays = new Set([
    '2026-01-01', '2026-02-16', '2026-02-17', '2026-02-18', '2026-03-02', '2026-05-05', '2026-05-25',
    '2026-06-03', '2026-08-17', '2026-09-24', '2026-09-25', '2026-09-26', '2026-10-05', '2026-10-09', '2026-12-25',
    '2027-01-01', '2027-02-08', '2027-02-09', '2027-03-01', '2027-05-05', '2027-05-13', '2027-08-16',
    '2027-09-14', '2027-09-15', '2027-09-16', '2027-10-04', '2027-10-11', '2027-12-27'
  ]);
  const CHECKIN_CUTOFF = 30;
  const seoulNow = () => {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
        weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      }).formatToParts(new Date());
      const get = (type) => (parts.find((p) => p.type === type) || {}).value;
      return {
        day: dayIndex[get('weekday')],
        date: `${get('year')}-${get('month')}-${get('day')}`,
        minutes: Number(get('hour')) * 60 + Number(get('minute'))
      };
    } catch (err) {
      const d = new Date();
      const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return { day: d.getDay(), date, minutes: d.getHours() * 60 + d.getMinutes() };
    }
  };
  const renderStatus = () => {
    const status = $('#openStatus');
    if (!status) return;
    const { day, date, minutes } = seoulNow();
    const isHoliday = holidays.has(date);
    const slots = isHoliday ? [] : (schedule[day] || []);
    $$('.hours-table tr[data-days]').forEach((row) => {
      const days = row.dataset.days.split(',').map(Number);
      row.classList.toggle('is-today', days.includes(day));
    });
    let text = isHoliday ? '공휴일 휴진' : '오늘 휴진';
    let open = false;
    if (slots.length) {
      const first = slots[0][0];
      const last = slots[slots.length - 1][1];
      if (minutes >= last - CHECKIN_CUTOFF && minutes < last) text = '오늘 접수 마감';
      else if (slots.some(([s, e]) => minutes >= s && minutes < e)) { text = '지금 진료 중'; open = true; }
      else if (minutes < first) text = '진료 시작 전';
      else if (minutes >= last) text = '오늘 진료 종료';
      else text = '점심시간';
    }
    if (status.textContent !== text) status.textContent = text;
    status.classList.toggle('is-open', open);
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
    const phonePattern = /^(01[016789]-?\d{3,4}-?\d{4}|0(?:[2-6]\d?|70)-?\d{3,4}-?\d{4})$/;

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
        if (!v.match(phonePattern)) return '연락처 형식을 다시 확인해 주세요.';
        return '';
      },
      agree: () => (agreeInput.checked ? '' : '개인정보 수집·이용에 동의해 주셔야 신청할 수 있습니다.')
    };
    const fields = { name: nameInput, phone: phoneInput, agree: agreeInput };

    phoneInput.addEventListener('input', () => {
      const atEnd = phoneInput.selectionStart === phoneInput.value.length;
      if (atEnd) phoneInput.value = formatPhone(phoneInput.value);
      if (phoneInput.getAttribute('aria-invalid') === 'true') setError(phoneInput, validators.phone());
    });
    nameInput.addEventListener('input', () => {
      if (nameInput.getAttribute('aria-invalid') === 'true') setError(nameInput, validators.name());
    });
    agreeInput.addEventListener('change', () => setError(agreeInput, validators.agree()));
    [nameInput, phoneInput].forEach((input) => {
      input.addEventListener('blur', () => {
        if (input === phoneInput) phoneInput.value = formatPhone(phoneInput.value);
        if (input.value.trim()) setError(input, validators[input.name]());
      });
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
        const consultBox = $('#consult');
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
