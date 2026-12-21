/* =========================================================
   온아치과의원 · Ona Dental Clinic — site interactions
   ========================================================= */
(() => {
  'use strict';

  const root = document.documentElement;
  root.classList.remove('no-js');
  root.classList.add('js');

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileQuery = window.matchMedia('(max-width: 980px)');
  const scrollBehavior = () => (reduceMotion.matches ? 'auto' : 'smooth');

  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Toast ---------- */
  const toastEl = $('#toast');
  let toastTimer = null;
  const toast = (message) => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-show'), 2400);
  };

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
      span.style.transitionDelay = `${(Math.abs(i - center) * 0.04).toFixed(3)}s`;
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
    const threshold = hero ? hero.offsetHeight * 0.5 : 320;
    if (quick) quick.classList.toggle('is-visible', y > threshold);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Current section highlight */
  const navLinks = $$('.nav-link');
  if ('IntersectionObserver' in window) {
    const linkFor = new Map(navLinks.map((a) => [a.getAttribute('href').slice(1), a]));
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => a.classList.remove('is-current'));
        const link = linkFor.get(entry.target.id);
        if (link) link.classList.add('is-current');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    linkFor.forEach((_, id) => {
      const section = document.getElementById(id);
      if (section) sectionObserver.observe(section);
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
    setScrollLock('menu', open && mobileQuery.matches);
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
  document.addEventListener('click', (e) => {
    if (mainNav.classList.contains('open') && !e.target.closest('.header-pill')) setMenu(false);
  });
  mobileQuery.addEventListener('change', (e) => { if (!e.matches) setMenu(false); });

  /* ---------- Hero video ---------- */
  const video = $('#heroVideo');
  const videoToggle = $('#heroVideoToggle');
  if (video && videoToggle) {
    const setPaused = (paused) => {
      videoToggle.setAttribute('aria-pressed', String(paused));
      videoToggle.setAttribute('aria-label', paused ? '배경 영상 재생' : '배경 영상 일시정지');
    };
    const play = () => {
      const p = video.play();
      if (p && typeof p.catch === 'function') p.catch(() => setPaused(true));
    };
    if (reduceMotion.matches) {
      video.removeAttribute('autoplay');
      video.pause();
      setPaused(true);
    }
    videoToggle.addEventListener('click', () => {
      if (video.paused) { play(); setPaused(false); } else { video.pause(); setPaused(true); }
    });
    video.addEventListener('error', () => { videoToggle.hidden = true; }, true);
  }

  /* ---------- Count-up numbers ---------- */
  const counters = $$('[data-count]');
  const formatCount = (el, value) => (el.dataset.format === 'comma' ? value.toLocaleString('ko-KR') : String(value));
  const runCounter = (el) => {
    const target = Number(el.dataset.count) || 0;
    if (reduceMotion.matches) { el.textContent = formatCount(el, target); return; }
    const duration = 1600;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = formatCount(el, Math.round(target * eased));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window) {
    const countObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        runCounter(entry.target);
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => countObserver.observe(el));
  }

  /* ---------- Live clinic status (Asia/Seoul) ---------- */
  const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];
  const OPEN = 9 * 60 + 30;
  const LUNCH = [13 * 60, 14 * 60];
  const SCHEDULE = {
    0: null,
    1: { open: OPEN, close: 19 * 60, lunch: LUNCH },
    2: { open: OPEN, close: 20 * 60 + 30, lunch: LUNCH },
    3: null,
    4: { open: OPEN, close: 20 * 60 + 30, lunch: LUNCH },
    5: { open: OPEN, close: 19 * 60, lunch: LUNCH },
    6: { open: OPEN, close: 14 * 60, lunch: null }
  };
  const RECEPTION_CUTOFF = 30;
  const WEEKDAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  const seoulNow = () => {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Seoul', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      }).formatToParts(new Date());
      const get = (type) => (parts.find((p) => p.type === type) || {}).value;
      return { day: WEEKDAY_INDEX[get('weekday')], minutes: Number(get('hour')) * 60 + Number(get('minute')) };
    } catch (err) {
      const d = new Date();
      return { day: d.getDay(), minutes: d.getHours() * 60 + d.getMinutes() };
    }
  };
  const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const nextOpenLabel = (day) => {
    for (let offset = 1; offset <= 7; offset += 1) {
      const d = (day + offset) % 7;
      if (SCHEDULE[d]) {
        const when = offset === 1 ? `내일(${DAY_NAMES[d]})` : `${DAY_NAMES[d]}요일`;
        return `다음 진료는 ${when} ${hhmm(SCHEDULE[d].open)}부터입니다.`;
      }
    }
    return '진료 일정은 전화로 확인해 주세요.';
  };

  const computeStatus = () => {
    const { day, minutes } = seoulNow();
    const today = SCHEDULE[day];
    if (!today) {
      return { day, state: 'off', text: '오늘은 휴진일입니다', short: '휴진', detail: nextOpenLabel(day) };
    }
    if (minutes < today.open) {
      return { day, state: 'before', text: '진료 준비 중', short: '준비 중', detail: `오늘 ${hhmm(today.open)}부터 ${hhmm(today.close)}까지 진료합니다.` };
    }
    if (minutes >= today.close) {
      return { day, state: 'off', text: '오늘 진료 마감', short: '진료 마감', detail: nextOpenLabel(day) };
    }
    if (today.lunch && minutes >= today.lunch[0] && minutes < today.lunch[1]) {
      return { day, state: 'break', text: '점심시간', short: '점심시간', detail: `${hhmm(today.lunch[1])}부터 진료를 다시 시작합니다.` };
    }
    const cutoff = today.close - RECEPTION_CUTOFF;
    if (minutes >= cutoff) {
      return { day, state: 'soon', text: '접수 마감', short: '접수 마감', detail: `오늘 진료는 ${hhmm(today.close)}에 종료됩니다. 급한 경우 전화 주세요.` };
    }
    const night = today.close > 19 * 60 ? ' · 야간진료' : '';
    return { day, state: 'open', text: '지금 진료 중', short: '진료 중', detail: `오늘 ${hhmm(today.close)}까지${night} · 접수 마감 ${hhmm(cutoff)}` };
  };

  const renderStatus = () => {
    const status = computeStatus();
    $$('[data-live-status]').forEach((el) => {
      el.dataset.state = status.state;
      const textEl = $('.status-text', el);
      if (textEl) textEl.textContent = el.classList.contains('quick-status') ? status.short : status.text;
    });
    $$('[data-live-detail]').forEach((el) => { el.textContent = status.detail; });
    $$('.hours-table tr[data-day]').forEach((row) => {
      row.classList.toggle('is-today', Number(row.dataset.day) === status.day);
    });
  };
  renderStatus();
  window.setInterval(renderStatus, 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) renderStatus(); });

  /* ---------- Clinic tabs ---------- */
  const tabList = $('.tab-list');
  if (tabList) {
    const tabs = $$('[role="tab"]', tabList);
    const indicator = $('.tab-indicator', tabList);
    const selectedTab = () => tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
    const moveIndicator = (tab) => {
      if (!indicator || !tab) return;
      indicator.style.width = `${tab.offsetWidth}px`;
      indicator.style.transform = `translateX(${tab.offsetLeft}px)`;
    };
    const activateTab = (tab, focus = false) => {
      tabs.forEach((t) => {
        const selected = t === tab;
        t.setAttribute('aria-selected', String(selected));
        t.tabIndex = selected ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !selected;
      });
      moveIndicator(tab);
      if (focus) tab.focus();
      if (tabList.scrollWidth > tabList.clientWidth) {
        tabList.scrollTo({ left: tab.offsetLeft - (tabList.clientWidth - tab.offsetWidth) / 2, behavior: scrollBehavior() });
      }
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => activateTab(tab));
      tab.addEventListener('keydown', (e) => {
        let next = null;
        if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
        if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === 'Home') next = tabs[0];
        if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); activateTab(next, true); }
      });
    });
    moveIndicator(selectedTab());
    window.addEventListener('resize', () => moveIndicator(selectedTab()));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => moveIndicator(selectedTab()));
  }

  /* ---------- Dialogs ---------- */
  const openDialog = (dialog) => {
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    setScrollLock(dialog.id, true);
  };
  const closeDialog = (dialog) => {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
    setScrollLock(dialog.id, false);
  };
  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('close', () => setScrollLock(dialog.id, false));
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) closeDialog(dialog);
    });
  });

  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-open-dialog]');
    if (opener) {
      const dialog = document.getElementById(opener.dataset.openDialog);
      $$('dialog[open]').forEach((d) => { if (d !== dialog) closeDialog(d); });
      openDialog(dialog);
      const focusId = opener.dataset.feeFocus;
      if (dialog && focusId) {
        const group = document.getElementById(focusId);
        if (group) {
          window.setTimeout(() => {
            group.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
            group.classList.add('is-focus');
            window.setTimeout(() => group.classList.remove('is-focus'), 2200);
          }, 120);
        }
      } else if (dialog) {
        const panel = $('.modal-panel', dialog);
        if (panel) panel.scrollTop = 0;
      }
      return;
    }
    const closer = e.target.closest('[data-close-dialog]');
    if (closer) closeDialog(closer.closest('dialog'));
  });

  /* ---------- Consult topic preset ---------- */
  const topicSelect = $('#cTopic');
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-consult-topic]');
    if (!trigger) return;
    const topic = trigger.dataset.consultTopic;
    if (topicSelect && topic) {
      const exists = Array.from(topicSelect.options).some((o) => o.value === topic);
      if (exists) topicSelect.value = topic;
    }
    const parentDialog = trigger.closest('dialog');
    if (parentDialog) closeDialog(parentDialog);
  });

  /* ---------- Equipment detail modal ---------- */
  const equipDialog = $('#equipDialog');
  const equipBody = $('#equipDialogBody');
  const equipImg = $('#equipDialogImg');
  const equipConsult = $('#equipConsult');
  const EQUIP_TOPIC = {
    ct: '임플란트',
    scanner: '심미보철',
    microscope: '자연치아 보존',
    milling: '심미보철',
    sterile: '',
    xray: '일반진료'
  };
  if (equipDialog && equipBody) {
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-open-equip]');
      if (!btn) return;
      const key = btn.dataset.openEquip;
      const source = document.getElementById(`equip-${key}`);
      if (!source) return;
      const nodes = Array.from(source.children).map((child, i) => {
        const node = child.cloneNode(true);
        if (i === 1) node.id = 'equipDialogTitle';
        return node;
      });
      equipBody.replaceChildren(...nodes);
      const cardImg = $(`.equip-btn[data-open-equip="${key}"] .equip-img img`);
      if (cardImg && equipImg) {
        equipImg.src = cardImg.getAttribute('src');
        equipImg.alt = cardImg.getAttribute('alt');
      }
      const topic = EQUIP_TOPIC[key] || '';
      equipConsult.dataset.consultTopic = topic;
      equipConsult.textContent = topic ? `${topic} 상담 신청` : '진료 예약하기';
      $$('dialog[open]').forEach((d) => { if (d !== equipDialog) closeDialog(d); });
      const panel = $('.modal-panel', equipDialog);
      if (panel) panel.scrollTop = 0;
      openDialog(equipDialog);
    });
  }

  /* ---------- Treatment carousel ---------- */
  const track = $('#treatTrack');
  const prev = $('#treatPrev');
  const next = $('#treatNext');
  const progress = $('#treatProgress');
  if (track && prev && next) {
    const step = () => {
      const card = $('.treat-card', track);
      const gap = parseFloat(getComputedStyle(track).columnGap) || 24;
      return card ? card.offsetWidth + gap : track.clientWidth * 0.8;
    };
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      prev.disabled = track.scrollLeft <= 4;
      next.disabled = track.scrollLeft >= max - 4;
      if (progress) {
        const ratio = track.clientWidth / track.scrollWidth;
        progress.style.width = `${Math.min(100, ratio * 100)}%`;
        progress.style.marginLeft = `${(track.scrollLeft / track.scrollWidth) * 100}%`;
      }
    };
    prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: scrollBehavior() }));
    next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: scrollBehavior() }));
    track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); track.scrollBy({ left: step(), behavior: scrollBehavior() }); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); track.scrollBy({ left: -step(), behavior: scrollBehavior() }); }
    });
    window.addEventListener('resize', update);
    update();
  }

  /* ---------- Space lightbox ---------- */
  const lightbox = $('#lightbox');
  const bentoItems = $$('.bento-item');
  if (lightbox && bentoItems.length) {
    const lbImg = $('#lbImg');
    const lbCaption = $('#lbCaption');
    const lbCount = $('#lbCount');
    const images = bentoItems.map((btn) => {
      const img = $('img', btn);
      return { src: img.getAttribute('src'), alt: img.getAttribute('alt') };
    });
    let index = 0;
    const show = (i) => {
      index = (i + images.length) % images.length;
      const item = images[index];
      lbImg.classList.remove('is-swapping');
      void lbImg.offsetWidth;
      lbImg.classList.add('is-swapping');
      lbImg.src = item.src;
      lbImg.alt = item.alt;
      lbCaption.textContent = item.alt;
      lbCount.textContent = `${String(index + 1).padStart(2, '0')} / ${String(images.length).padStart(2, '0')}`;
      const preload = new Image();
      preload.src = images[(index + 1) % images.length].src;
    };
    bentoItems.forEach((btn) => {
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
    lightbox.addEventListener('click', (e) => {
      if (e.target.classList.contains('lb-figure')) closeDialog(lightbox);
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

  /* ---------- FAQ: one open at a time ---------- */
  const faqItems = $$('.faq-item');
  faqItems.forEach((item) => {
    item.addEventListener('toggle', () => {
      if (!item.open) return;
      faqItems.forEach((other) => { if (other !== item && other.open) other.open = false; });
    });
  });

  /* ---------- Reveal on scroll ---------- */
  const reveals = $$('.reveal, .map-card');
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    const revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach((el) => revealObserver.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- Copy address ---------- */
  const copyBtn = $('#copyAddress');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const address = copyBtn.dataset.address;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(address);
        } else {
          const area = document.createElement('textarea');
          area.value = address;
          area.setAttribute('readonly', '');
          area.style.position = 'fixed';
          area.style.opacity = '0';
          document.body.appendChild(area);
          area.select();
          document.execCommand('copy');
          area.remove();
        }
        toast('주소가 복사되었습니다.');
      } catch (err) {
        toast('주소를 복사하지 못했습니다. 길게 눌러 직접 복사해 주세요.');
      }
    });
  }

  /* ---------- Consult form ---------- */
  const form = $('#consultForm');
  if (form) {
    const nameInput = $('#cName');
    const phoneInput = $('#cPhone');
    const agreeInput = $('#cAgree');
    const messageField = $('#cMessage');
    const countEl = $('#cCount');
    const done = $('#formDone');
    const doneName = $('#doneName');

    const formatPhone = (value) => {
      const d = value.replace(/\D/g, '').slice(0, 11);
      if (d.startsWith('02')) {
        if (d.length <= 2) return d;
        if (d.length <= 5) return `${d.slice(0, 2)}-${d.slice(2)}`;
        if (d.length <= 9) return `${d.slice(0, 2)}-${d.slice(2, 5)}-${d.slice(5)}`;
        return `${d.slice(0, 2)}-${d.slice(2, 6)}-${d.slice(6, 10)}`;
      }
      if (d.length <= 3) return d;
      if (d.length <= 6) return `${d.slice(0, 3)}-${d.slice(3)}`;
      if (d.length <= 10) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
      return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
    };

    const validators = {
      name: () => {
        const v = nameInput.value.trim();
        if (!v) return '성함을 입력해 주세요.';
        if (!/^[가-힣a-zA-Z\s]{2,20}$/.test(v)) return '성함은 한글 또는 영문 2자 이상으로 입력해 주세요.';
        return '';
      },
      phone: () => {
        const d = phoneInput.value.replace(/\D/g, '');
        if (!d) return '연락처를 입력해 주세요.';
        if (!/^(01[016789]\d{7,8}|0[2-6]\d{7,9})$/.test(d)) return '연락처 형식을 확인해 주세요.';
        return '';
      },
      agree: () => (agreeInput.checked ? '' : '개인정보 수집·이용에 동의해 주세요.')
    };

    const setError = (input, message) => {
      const field = input.closest('.field');
      const errEl = document.getElementById(input.getAttribute('aria-describedby'));
      if (field) field.classList.toggle('has-error', Boolean(message));
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
      if (errEl) errEl.textContent = message;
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
    if (messageField && countEl) {
      messageField.addEventListener('input', () => { countEl.textContent = String(messageField.value.length); });
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const checks = [
        [nameInput, validators.name()],
        [phoneInput, validators.phone()],
        [agreeInput, validators.agree()]
      ];
      checks.forEach(([input, message]) => setError(input, message));
      const firstInvalid = checks.find(([, message]) => message);
      if (firstInvalid) {
        firstInvalid[0].focus();
        return;
      }
      doneName.textContent = nameInput.value.trim();
      done.hidden = false;
      done.focus();
    });

    $('#consultReset').addEventListener('click', () => {
      form.reset();
      if (countEl) countEl.textContent = '0';
      [nameInput, phoneInput, agreeInput].forEach((input) => setError(input, ''));
      done.hidden = true;
      nameInput.focus();
    });
  }
})();
