/* 성수바른내과의원 — 인터랙션 스크립트 */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  root.classList.remove('no-js');
  root.classList.add('js');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };

  /* ---------------- 헤더 · 모바일 메뉴 ---------------- */
  var header = $('#siteHeader');
  var hero = $('#top');
  var nav = $('#mainNav');
  var burger = $('#hamburger');
  var toTop = $('#toTop');

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    var limit = hero ? hero.offsetHeight - header.offsetHeight - 40 : 40;
    header.classList.toggle('is-top', y < limit);
    if (toTop) toTop.classList.toggle('is-visible', y > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  function setNav(open) {
    nav.classList.toggle('is-open', open);
    header.classList.toggle('nav-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    doc.body.classList.toggle('is-locked', open);
  }
  burger.addEventListener('click', function () { setNav(!nav.classList.contains('is-open')); });
  $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { if (nav.classList.contains('is-open')) setNav(false); }); });
  var desktopMq = window.matchMedia('(min-width: 1025px)');
  var onDesktop = function (e) { if (e.matches) setNav(false); };
  if (desktopMq.addEventListener) desktopMq.addEventListener('change', onDesktop);
  else if (desktopMq.addListener) desktopMq.addListener(onDesktop);

  if (toTop) toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); });

  /* ---------------- 현재 섹션 메뉴 표시 ---------------- */
  var navLinks = $$('.nav-list a');
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = '#' + entry.target.id;
        navLinks.forEach(function (a) { a.classList.toggle('is-current', a.getAttribute('href') === id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach(function (a) {
      var target = $(a.getAttribute('href'));
      if (target) spy.observe(target);
    });
    $$('main > section').forEach(function (sec) { spy.observe(sec); });
  }

  /* ---------------- 히어로 영상 ---------------- */
  var video = $('#heroVideo');
  var vToggle = $('#heroVideoToggle');
  function setVideoState(paused) {
    vToggle.setAttribute('data-paused', String(paused));
    vToggle.setAttribute('aria-label', paused ? '배경 영상 재생' : '배경 영상 일시정지');
    $('.toggle-text', vToggle).textContent = paused ? '재생' : '일시정지';
  }
  if (video && vToggle) {
    if (reduceMotion) { video.removeAttribute('autoplay'); video.pause(); setVideoState(true); }
    vToggle.addEventListener('click', function () {
      if (video.paused) {
        var p = video.play();
        if (p && p.catch) p.catch(function () { setVideoState(true); });
        setVideoState(false);
      } else {
        video.pause();
        setVideoState(true);
      }
    });
  }

  /* ---------------- 스크롤 등장 ---------------- */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el, i) {
      el.style.transitionDelay = ((i % 3) * 70) + 'ms';
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------------- 진료 탭 ---------------- */
  $$('[data-tabs]').forEach(function (wrap) {
    var tabs = $$('[role="tab"]', wrap);
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        var panel = doc.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = tabs[(i + 1) % tabs.length];
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') next = tabs[0];
        else if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); select(next, true); }
      });
    });
  });

  /* ---------------- 프로그램 캐러셀 ---------------- */
  var carousel = $('[data-carousel]');
  if (carousel) {
    var track = $('.carousel-track', carousel);
    var section = carousel.closest('section');
    var prev = $('[data-carousel-prev]', section);
    var next = $('[data-carousel-next]', section);
    var bar = $('[data-carousel-bar]', carousel);
    var step = function () {
      var card = track.firstElementChild;
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return card ? card.getBoundingClientRect().width + gap : track.clientWidth;
    };
    var update = function () {
      var max = track.scrollWidth - track.clientWidth;
      prev.disabled = track.scrollLeft <= 4;
      next.disabled = track.scrollLeft >= max - 4;
      var ratio = track.clientWidth / track.scrollWidth;
      bar.style.width = (ratio * 100) + '%';
      bar.style.transform = 'translateX(' + (track.scrollLeft / track.clientWidth * 100) + '%)';
    };
    prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: reduceMotion ? 'auto' : 'smooth' }); });
    next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: reduceMotion ? 'auto' : 'smooth' }); });
    track.addEventListener('scroll', function () { window.requestAnimationFrame(update); }, { passive: true });
    track.addEventListener('keydown', function (e) {
      if (e.target !== track) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); next.click(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); prev.click(); }
    });
    window.addEventListener('resize', update);
    update();
  }

  /* ---------------- 모달 공통 ---------------- */
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
  var activeModal = null;
  var lastFocus = null;

  function trapFocus(e, container) {
    if (e.key !== 'Tab') return;
    var items = $$(FOCUSABLE, container).filter(function (el) { return el.offsetParent !== null; });
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function openModal(modal, opener) {
    if (activeModal) closeModal(true);
    lastFocus = opener || doc.activeElement;
    activeModal = modal;
    modal.hidden = false;
    doc.body.classList.add('is-locked');
    var body = $('.modal-body', modal);
    if (body) body.scrollTop = 0;
    var closeBtn = $('.modal-close', modal);
    if (closeBtn) closeBtn.focus();
  }

  function closeModal(silent) {
    if (!activeModal) return;
    activeModal.hidden = true;
    activeModal = null;
    if (!nav.classList.contains('is-open')) doc.body.classList.remove('is-locked');
    if (!silent && lastFocus && lastFocus.focus) lastFocus.focus();
  }

  var detailModal = $('#detailModal');
  var detailBody = $('#detailModalBody');

  doc.addEventListener('click', function (e) {
    var opener = e.target.closest('[data-modal-open]');
    if (opener) {
      var tpl = doc.getElementById(opener.getAttribute('data-modal-open'));
      if (!tpl) return;
      detailBody.textContent = '';
      detailBody.appendChild(tpl.content.cloneNode(true));
      var title = $('.modal-title', detailBody);
      if (title) title.id = 'detailModalTitle';
      openModal(detailModal, opener);
      return;
    }
    var target = e.target.closest('[data-modal-target]');
    if (target) {
      var modal = doc.getElementById(target.getAttribute('data-modal-target'));
      if (modal) openModal(modal, target);
      return;
    }
    if (activeModal && e.target.closest('[data-modal-close]')) {
      var link = e.target.closest('a[href^="#"]');
      closeModal(Boolean(link));
    }
  });

  doc.addEventListener('keydown', function (e) {
    if (activeModal) {
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
      trapFocus(e, activeModal);
      return;
    }
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setNav(false); burger.focus(); }
  });

  /* ---------------- 공간 라이트박스 ---------------- */
  var lightbox = $('#lightbox');
  var lbImg = $('#lbImg');
  var lbCap = $('#lbCap');
  var lbCount = $('#lbCount');
  var shots = $$('#spaceGallery [data-lightbox]').map(function (btn) {
    var img = $('img', btn);
    return { src: img.getAttribute('src'), alt: img.getAttribute('alt'), cap: $('.bento-cap', btn).textContent, btn: btn };
  });
  var lbIndex = 0;
  var lbOpener = null;

  function showShot(i) {
    lbIndex = (i + shots.length) % shots.length;
    var s = shots[lbIndex];
    lbImg.src = s.src;
    lbImg.alt = s.alt;
    lbCap.textContent = s.cap;
    lbCount.textContent = (lbIndex + 1) + ' / ' + shots.length;
  }
  function openLightbox(i, opener) {
    lbOpener = opener;
    showShot(i);
    lightbox.hidden = false;
    doc.body.classList.add('is-locked');
    $('.lb-close', lightbox).focus();
  }
  function closeLightbox() {
    lightbox.hidden = true;
    doc.body.classList.remove('is-locked');
    if (lbOpener) lbOpener.focus();
  }
  shots.forEach(function (s, i) { s.btn.addEventListener('click', function () { openLightbox(i, s.btn); }); });
  $('[data-lb-close]', lightbox).addEventListener('click', closeLightbox);
  $('[data-lb-prev]', lightbox).addEventListener('click', function () { showShot(lbIndex - 1); });
  $('[data-lb-next]', lightbox).addEventListener('click', function () { showShot(lbIndex + 1); });
  lightbox.addEventListener('click', function (e) { if (e.target === lightbox) closeLightbox(); });
  lightbox.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') showShot(lbIndex - 1);
    else if (e.key === 'ArrowRight') showShot(lbIndex + 1);
    else trapFocus(e, lightbox);
  });
  var touchX = null;
  lightbox.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  lightbox.addEventListener('touchend', function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) showShot(lbIndex + (dx < 0 ? 1 : -1));
    touchX = null;
  });

  /* ---------------- FAQ 아코디언 ---------------- */
  $$('[data-accordion] .acc-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      doc.getElementById(btn.getAttribute('aria-controls')).hidden = open;
    });
  });

  /* ---------------- 실시간 진료 상태 (한국 시간 기준) ---------------- */
  var HOLIDAYS = [
    '2026-01-01', '2026-02-16', '2026-02-17', '2026-02-18', '2026-03-02', '2026-05-05', '2026-05-25',
    '2026-06-03', '2026-08-17', '2026-09-24', '2026-09-25', '2026-09-26', '2026-10-05', '2026-10-09', '2026-12-25',
    '2027-01-01', '2027-02-08', '2027-02-09', '2027-03-01', '2027-05-05', '2027-05-13', '2027-08-16',
    '2027-09-14', '2027-09-15', '2027-09-16', '2027-10-04', '2027-10-11', '2027-12-27'
  ];
  var DAY_KO = ['일', '월', '화', '수', '목', '금', '토'];
  var WEEKDAY = { open: 510, close: 1080, lunchStart: 780, lunchEnd: 840, last: 1050 };
  var SATURDAY = { open: 510, close: 780, lunchStart: null, lunchEnd: null, last: 750 };

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(min) { return pad(Math.floor(min / 60)) + ':' + pad(min % 60); }
  function ymd(d) { return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }

  function nowKST() {
    var kst = new Date(Date.now() + 9 * 3600 * 1000);
    return { date: kst, dow: kst.getUTCDay(), min: kst.getUTCHours() * 60 + kst.getUTCMinutes() };
  }
  function scheduleFor(date) {
    var dow = date.getUTCDay();
    if (dow === 0 || HOLIDAYS.indexOf(ymd(date)) !== -1) return null;
    return dow === 6 ? SATURDAY : WEEKDAY;
  }
  function nextOpenLabel(date) {
    for (var i = 1; i <= 10; i++) {
      var d = new Date(date.getTime() + i * 86400000);
      var s = scheduleFor(d);
      if (s) {
        var when = i === 1 ? '내일' : (d.getUTCMonth() + 1) + '/' + d.getUTCDate();
        return when + '(' + DAY_KO[d.getUTCDay()] + ') ' + fmt(s.open);
      }
    }
    return '';
  }

  function computeStatus() {
    var now = nowKST();
    var s = scheduleFor(now.date);
    var m = now.min;
    var base = { now: now, s: s };
    var make = function (state, label, note) { return { state: state, label: label, note: note, now: base.now, s: base.s }; };
    if (!s) return make('closed', now.dow !== 0 ? '공휴일 휴진' : '오늘 휴진', '다음 진료: ' + nextOpenLabel(now.date));
    if (m < s.open) return make('closed', '진료 전', '오늘 ' + fmt(s.open) + '부터 진료합니다.');
    if (m >= s.close) return make('closed', '진료 종료', '다음 진료: ' + nextOpenLabel(now.date));
    if (s.lunchStart !== null && m >= s.lunchStart && m < s.lunchEnd) return make('lunch', '점심시간', fmt(s.lunchEnd) + '부터 오후 진료가 시작됩니다.');
    if (m >= s.last) return make('soon', '접수 마감', '오늘 접수가 마감되었습니다. 다음 진료: ' + nextOpenLabel(now.date));
    if (m >= s.last - 30) return make('soon', '접수 마감 임박', fmt(s.last) + '에 접수가 마감됩니다.');
    return make('open', '진료 중', '접수 마감 ' + fmt(s.last) + ' · 수면내시경은 예약제입니다.');
  }

  function renderToday(st) {
    var d = st.now.date;
    var dateEl = $('[data-today-date]');
    if (dateEl) dateEl.textContent = pad(d.getUTCMonth() + 1) + '.' + pad(d.getUTCDate()) + ' (' + DAY_KO[st.now.dow] + ')';
    var hoursEl = $('[data-today-hours]');
    var lunchEl = $('[data-today-lunch]');
    var lastEl = $('[data-today-last]');
    if (!hoursEl) return;
    if (st.s) {
      hoursEl.textContent = fmt(st.s.open) + ' – ' + fmt(st.s.close);
      lunchEl.textContent = st.s.lunchStart !== null ? fmt(st.s.lunchStart) + ' – ' + fmt(st.s.lunchEnd) : '없음';
      lastEl.textContent = fmt(st.s.last);
    } else {
      hoursEl.textContent = '휴진';
      lunchEl.textContent = '–';
      lastEl.textContent = '–';
    }
  }

  function renderStatus() {
    var st = computeStatus();
    $$('[data-live-status]').forEach(function (el) {
      el.setAttribute('data-state', st.state);
      el.textContent = st.label;
    });
    var note = $('[data-live-note]');
    if (note) note.textContent = st.note;
    renderToday(st);

    var holiday = st.now.dow !== 0 && !st.s;
    $$('.hours-table tr[data-day]').forEach(function (tr) {
      var day = Number(tr.getAttribute('data-day'));
      tr.classList.toggle('is-today', holiday ? day === 0 : day === st.now.dow);
    });
  }
  renderStatus();
  window.setInterval(renderStatus, 60000);

  /* ---------------- 빠른 상담 폼 ---------------- */
  var form = $('#consultForm');
  if (form) {
    var done = $('#consultDone');
    var nameInput = $('#cfName');
    var phoneInput = $('#cfPhone');
    var agreeInput = $('#cfAgree');
    var msgInput = $('#cfMsg');
    var counter = $('[data-count]');

    var setError = function (input, errId, msg) {
      var field = input.closest('.field');
      var err = doc.getElementById(errId);
      err.textContent = msg || '';
      if (field) field.classList.toggle('has-error', Boolean(msg));
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      return !msg;
    };
    var formatPhone = function (v) {
      var d = v.replace(/\D/g, '').slice(0, 11);
      if (d.indexOf('02') === 0) {
        if (d.length > 9) return d.slice(0, 2) + '-' + d.slice(2, 6) + '-' + d.slice(6, 10);
        if (d.length > 5) return d.slice(0, 2) + '-' + d.slice(2, 5) + '-' + d.slice(5);
        if (d.length > 2) return d.slice(0, 2) + '-' + d.slice(2);
        return d;
      }
      if (d.length > 10) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
      if (d.length > 6) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
      if (d.length > 3) return d.slice(0, 3) + '-' + d.slice(3);
      return d;
    };
    var validName = function () {
      var v = nameInput.value.trim();
      if (!v) return setError(nameInput, 'cfNameErr', '이름을 입력해 주세요.');
      if (!/^[가-힣a-zA-Z\s]{2,20}$/.test(v)) return setError(nameInput, 'cfNameErr', '이름은 한글 또는 영문 2–20자로 입력해 주세요.');
      return setError(nameInput, 'cfNameErr', '');
    };
    var validPhone = function () {
      var d = phoneInput.value.replace(/\D/g, '');
      if (!d) return setError(phoneInput, 'cfPhoneErr', '연락받으실 번호를 입력해 주세요.');
      if (!/^0\d{8,10}$/.test(d)) return setError(phoneInput, 'cfPhoneErr', '전화번호 형식을 확인해 주세요.');
      return setError(phoneInput, 'cfPhoneErr', '');
    };
    var validAgree = function () {
      return setError(agreeInput, 'cfAgreeErr', agreeInput.checked ? '' : '개인정보 수집·이용에 동의해 주세요.');
    };

    phoneInput.addEventListener('input', function () { phoneInput.value = formatPhone(phoneInput.value); });
    nameInput.addEventListener('blur', validName);
    phoneInput.addEventListener('blur', validPhone);
    agreeInput.addEventListener('change', validAgree);
    msgInput.addEventListener('input', function () { counter.textContent = String(msgInput.value.length); });

    var renderSummary = function (rows) {
      var summary = $('#consultSummary');
      summary.textContent = '';
      rows.forEach(function (r) {
        var row = doc.createElement('div');
        var dt = doc.createElement('dt');
        var dd = doc.createElement('dd');
        dt.textContent = r[0];
        dd.textContent = r[1];
        row.appendChild(dt);
        row.appendChild(dd);
        summary.appendChild(row);
      });
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = [validName(), validPhone(), validAgree()];
      var firstBad = [nameInput, phoneInput, agreeInput][ok.indexOf(false)];
      if (firstBad) { firstBad.focus(); return; }

      var data = new FormData(form);
      var rows = [
        ['연락처', phoneInput.value],
        ['상담 분야', data.get('topic')],
        ['연락 희망', data.get('time')]
      ];
      var msg = String(data.get('message') || '').trim();
      if (msg) rows.push(['문의 내용', msg]);
      renderSummary(rows);

      $('#consultDoneName').textContent = nameInput.value.trim();
      form.hidden = true;
      done.hidden = false;
      done.focus();
    });

    $('#consultReset').addEventListener('click', function () {
      form.reset();
      counter.textContent = '0';
      [nameInput, phoneInput, agreeInput].forEach(function (el) { el.removeAttribute('aria-invalid'); });
      $$('.field.has-error', form).forEach(function (f) { f.classList.remove('has-error'); });
      $$('.field-error', form).forEach(function (p) { p.textContent = ''; });
      done.hidden = true;
      form.hidden = false;
      nameInput.focus();
    });
  }

  /* ---------------- 연도 ---------------- */
  var year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
