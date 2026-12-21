/* 다움통증의학과의원 — interactions */
(function () {
  'use strict';

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------
     Header: scroll state · mobile menu · nav weight effect · scrollspy
     ------------------------------------------------------------------ */
  var header = $('#siteHeader');
  var menuToggle = $('#menuToggle');
  var quick = $('.quick');

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    header.classList.toggle('scrolled', y > 40);
    if (quick) quick.classList.toggle('is-hidden', y < window.innerHeight * 0.45);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function setMenu(open) {
    header.classList.toggle('menu-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    document.body.classList.toggle('lock', open);
  }
  menuToggle.addEventListener('click', function () {
    setMenu(!header.classList.contains('menu-open'));
  });
  $$('#gnb a, #gnb button').forEach(function (el) {
    el.addEventListener('click', function () { setMenu(false); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && header.classList.contains('menu-open')) { setMenu(false); menuToggle.focus(); }
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 1024 && header.classList.contains('menu-open')) setMenu(false);
  });

  var navLinks = $$('.gnb ul a');
  navLinks.forEach(function (a) { a.setAttribute('data-text', a.textContent.trim()); });

  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.id;
        navLinks.forEach(function (a) { a.classList.toggle('is-current', a.getAttribute('href') === '#' + id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach(function (a) {
      var target = document.getElementById(a.getAttribute('href').slice(1));
      if (target) spy.observe(target);
    });
  }

  /* ------------------------------------------------------------------
     Hero video play / pause
     ------------------------------------------------------------------ */
  var video = $('#heroVideo');
  var heroToggle = $('#heroToggle');
  if (video && heroToggle) {
    var label = $('.hero-toggle-text', heroToggle);
    var syncToggle = function (paused) {
      heroToggle.setAttribute('aria-pressed', String(paused));
      heroToggle.setAttribute('aria-label', paused ? '배경 영상 재생' : '배경 영상 일시정지');
      label.textContent = paused ? '재생' : '일시정지';
    };
    if (reduceMotion) { video.removeAttribute('autoplay'); video.pause(); syncToggle(true); }
    heroToggle.addEventListener('click', function () {
      if (video.paused) {
        var p = video.play();
        if (p && p.catch) p.catch(function () { syncToggle(true); });
        syncToggle(false);
      } else {
        video.pause();
        syncToggle(true);
      }
    });
    video.addEventListener('pause', function () { syncToggle(true); });
    video.addEventListener('play', function () { syncToggle(false); });
  }

  /* ------------------------------------------------------------------
     Live clinic status (Asia/Seoul)
     ------------------------------------------------------------------ */
  var SCHEDULE = {
    0: null,
    1: { open: 540, close: 1140, lunch: [780, 840] },
    2: { open: 540, close: 1230, lunch: [780, 840] },
    3: null,
    4: { open: 540, close: 1230, lunch: [780, 840] },
    5: { open: 540, close: 1140, lunch: [780, 840] },
    6: { open: 540, close: 840, lunch: null }
  };
  var RECEPTION_CUTOFF = 30;
  var HOLIDAYS = [
    '2026-01-01', '2026-02-16', '2026-02-17', '2026-02-18', '2026-03-01', '2026-03-02', '2026-05-05',
    '2026-05-24', '2026-05-25', '2026-06-03', '2026-06-06', '2026-08-15', '2026-08-17', '2026-09-24',
    '2026-09-25', '2026-09-26', '2026-10-03', '2026-10-05', '2026-10-09', '2026-12-25',
    '2027-01-01', '2027-02-06', '2027-02-07', '2027-02-08', '2027-02-09', '2027-03-01', '2027-05-05',
    '2027-05-13', '2027-06-06', '2027-08-15', '2027-08-16', '2027-09-14', '2027-09-15', '2027-09-16',
    '2027-10-03', '2027-10-04', '2027-10-09', '2027-10-11', '2027-12-25', '2027-12-27'
  ];
  var DOW_KO = ['일', '월', '화', '수', '목', '금', '토'];
  var DOW_EN = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hm(min) { return pad(Math.floor(min / 60)) + ':' + pad(min % 60); }
  function ymd(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }

  function seoulNow() {
    var parts = {};
    try {
      new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short'
      }).formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
    } catch (err) {
      var t = new Date(Date.now() + (9 * 60 + new Date().getTimezoneOffset()) * 60000);
      return { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate(), dow: t.getDay(), min: t.getHours() * 60 + t.getMinutes() };
    }
    var hour = parseInt(parts.hour, 10) % 24;
    return {
      y: parseInt(parts.year, 10), m: parseInt(parts.month, 10), d: parseInt(parts.day, 10),
      dow: DOW_EN[parts.weekday], min: hour * 60 + parseInt(parts.minute, 10)
    };
  }

  function dayInfo(y, m, d, offset) {
    var t = new Date(Date.UTC(y, m - 1, d + offset));
    var key = ymd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
    var dow = t.getUTCDay();
    var holiday = HOLIDAYS.indexOf(key) > -1;
    return { m: t.getUTCMonth() + 1, d: t.getUTCDate(), dow: dow, holiday: holiday, sched: holiday ? null : SCHEDULE[dow] };
  }

  function nextOpenText(now) {
    for (var i = 1; i <= 10; i++) {
      var info = dayInfo(now.y, now.m, now.d, i);
      if (!info.sched) continue;
      var when = i === 1 ? '내일(' + DOW_KO[info.dow] + ')' : info.m + '월 ' + info.d + '일(' + DOW_KO[info.dow] + ')';
      return '다음 진료: ' + when + ' ' + hm(info.sched.open) + ' 시작';
    }
    return '';
  }

  function clinicStatus(now) {
    var today = dayInfo(now.y, now.m, now.d, 0);
    var s = today.sched;
    var t = now.min;
    if (!s) {
      return { state: 'closed', text: today.holiday ? '오늘은 공휴일 휴진입니다' : '오늘은 휴진일입니다', next: nextOpenText(now) };
    }
    if (t < s.open) return { state: 'before', text: '진료 시작 전입니다', next: '오늘 ' + hm(s.open) + '부터 진료합니다' };
    if (t >= s.close) return { state: 'closed', text: '오늘 진료가 종료되었습니다', next: nextOpenText(now) };
    if (s.lunch && t >= s.lunch[0] && t < s.lunch[1]) {
      return { state: 'lunch', text: '점심시간입니다', next: hm(s.lunch[1]) + '부터 오후 진료를 시작합니다' };
    }
    var cutoff = s.close - RECEPTION_CUTOFF;
    if (t >= cutoff) return { state: 'closing', text: '오늘 접수가 마감되었습니다', next: hm(s.close) + '까지 진료 · ' + nextOpenText(now) };
    var night = s.close > 1140 ? ' · 야간진료일' : '';
    return { state: 'open', text: '지금 진료 중입니다', next: hm(s.close) + '까지 진료 · 접수 마감 ' + hm(cutoff) + night };
  }

  function renderStatus() {
    var now = seoulNow();
    var st = clinicStatus(now);
    $$('[data-seoul-clock]').forEach(function (el) { el.textContent = hm(now.min); });
    $$('[data-clinic-status]').forEach(function (el) {
      el.setAttribute('data-state', st.state);
      $('.status-text', el).textContent = st.text;
    });
    $$('[data-clinic-next]').forEach(function (el) { el.textContent = st.next; });
    var isHoliday = dayInfo(now.y, now.m, now.d, 0).holiday;
    $$('.hours-table tr').forEach(function (tr) {
      var day = parseInt(tr.getAttribute('data-day'), 10);
      tr.classList.toggle('is-today', isHoliday ? day === 0 : day === now.dow);
    });
  }
  renderStatus();
  setInterval(renderStatus, 30000);

  /* ------------------------------------------------------------------
     Symptom tabs (WAI-ARIA tabs pattern)
     ------------------------------------------------------------------ */
  var tabs = $$('.symptom-tab');
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectTab(tab, false); });
    tab.addEventListener('keydown', function (e) {
      var idx = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') idx = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') idx = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') idx = 0;
      else if (e.key === 'End') idx = tabs.length - 1;
      if (idx === null) return;
      e.preventDefault();
      selectTab(tabs[idx], true);
    });
  });

  /* ------------------------------------------------------------------
     Treatment carousel
     ------------------------------------------------------------------ */
  var track = $('[data-carousel-track]');
  if (track) {
    var prev = $('[data-carousel-prev]');
    var next = $('[data-carousel-next]');
    var bar = $('[data-carousel-bar]');
    var step = function () {
      var card = track.querySelector('.treat-card');
      var gap = parseFloat(getComputedStyle(track).columnGap) || 24;
      return card ? card.getBoundingClientRect().width + gap : track.clientWidth;
    };
    var update = function () {
      var max = track.scrollWidth - track.clientWidth;
      var ratio = track.clientWidth / track.scrollWidth;
      var pos = max > 0 ? track.scrollLeft / max : 0;
      bar.style.width = (ratio * 100) + '%';
      bar.style.transform = 'translateX(' + (pos * (1 / ratio - 1) * 100) + '%)';
      prev.disabled = track.scrollLeft <= 4;
      next.disabled = track.scrollLeft >= max - 4;
    };
    prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: reduceMotion ? 'auto' : 'smooth' }); });
    next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: reduceMotion ? 'auto' : 'smooth' }); });
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ------------------------------------------------------------------
     Dialogs (detail · fee · privacy · lightbox)
     ------------------------------------------------------------------ */
  var lastFocus = null;
  function openDialog(dlg) {
    if (!dlg) return;
    lastFocus = document.activeElement;
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
    document.body.classList.add('lock');
  }
  function onDialogClosed() {
    if (!$('dialog[open]')) document.body.classList.remove('lock');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
  }
  function closeDialog(dlg) {
    if (!dlg || !dlg.hasAttribute('open')) return;
    if (typeof dlg.close === 'function') dlg.close();
    else { dlg.removeAttribute('open'); onDialogClosed(); }
  }

  $$('dialog').forEach(function (dlg) {
    dlg.addEventListener('close', onDialogClosed);
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) closeDialog(dlg);
    });
    $$('[data-close-dialog]', dlg).forEach(function (btn) {
      btn.addEventListener('click', function () { closeDialog(dlg); });
    });
  });

  $$('[data-open-dialog]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openDialog(document.getElementById(btn.getAttribute('data-open-dialog')));
    });
  });

  var detailDlg = $('#detailDialog');
  var detailBody = $('#detailBody');
  var detailImg = $('#detailImg');
  $$('[data-detail]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var src = btn.parentNode.querySelector('.detail-src');
      var img = btn.querySelector('img');
      if (!src) return;
      var nodes = Array.prototype.map.call(src.children, function (child) { return child.cloneNode(true); });
      detailBody.replaceChildren.apply(detailBody, nodes);
      var title = $('.d-title', detailBody);
      if (title) title.id = 'detailTitle';
      if (img) {
        detailImg.src = img.getAttribute('src');
        detailImg.alt = img.getAttribute('alt') || '';
      }
      openDialog(detailDlg);
      detailDlg.querySelector('.modal-box').scrollTop = 0;
    });
  });

  /* Lightbox */
  var lb = $('#lightbox');
  var lbImg = $('#lbImg');
  var lbCap = $('#lbCap');
  var lbCount = $('#lbCount');
  var shots = $$('[data-lightbox]').map(function (btn) {
    var img = btn.querySelector('img');
    var cap = btn.querySelector('.bento-cap');
    return { src: img.getAttribute('src'), alt: img.getAttribute('alt'), cap: cap ? cap.textContent.trim() : '' };
  });
  var lbIndex = 0;
  function showShot(i) {
    lbIndex = (i + shots.length) % shots.length;
    var s = shots[lbIndex];
    lbImg.src = s.src;
    lbImg.alt = s.alt;
    lbCap.textContent = s.cap;
    lbCount.textContent = (lbIndex + 1) + ' / ' + shots.length;
  }
  $$('[data-lightbox]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      showShot(parseInt(btn.getAttribute('data-lightbox'), 10));
      openDialog(lb);
    });
  });
  if (lb) {
    $('[data-lb-prev]', lb).addEventListener('click', function () { showShot(lbIndex - 1); });
    $('[data-lb-next]', lb).addEventListener('click', function () { showShot(lbIndex + 1); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); showShot(lbIndex - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); showShot(lbIndex + 1); }
    });
    var touchX = null;
    lb.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 50) showShot(lbIndex + (dx < 0 ? 1 : -1));
      touchX = null;
    });
  }

  /* ------------------------------------------------------------------
     Reveal on scroll
     ------------------------------------------------------------------ */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ------------------------------------------------------------------
     Quick consultation form (client-side confirmation)
     ------------------------------------------------------------------ */
  var form = $('#reserveForm');
  if (form) {
    var phone = $('#fPhone');
    var done = $('#formDone');

    phone.addEventListener('input', function () {
      var v = phone.value.replace(/\D/g, '').slice(0, 11);
      if (v.indexOf('02') === 0) {
        v = v.slice(0, 10);
        if (v.length > 9) v = v.slice(0, 2) + '-' + v.slice(2, 6) + '-' + v.slice(6);
        else if (v.length > 5) v = v.slice(0, 2) + '-' + v.slice(2, 5) + '-' + v.slice(5);
        else if (v.length > 2) v = v.slice(0, 2) + '-' + v.slice(2);
      } else if (v.length > 7) {
        v = v.slice(0, 3) + '-' + v.slice(3, v.length - 4) + '-' + v.slice(v.length - 4);
      } else if (v.length > 3) {
        v = v.slice(0, 3) + '-' + v.slice(3);
      }
      phone.value = v;
    });

    var setError = function (el, errId, msg) {
      var field = el.closest('.field');
      var err = document.getElementById(errId);
      err.textContent = msg;
      if (field) field.classList.toggle('has-error', !!msg);
      if (el.tagName !== 'FIELDSET') el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      return !msg;
    };

    var validate = function () {
      var nameEl = form.elements.name;
      var agreeEl = form.elements.agree;
      var area = form.querySelector('input[name="area"]:checked');
      var firstInvalid = null;

      if (!setError(nameEl, 'fNameErr', nameEl.value.trim().length < 2 ? '성함을 2자 이상 입력해 주세요.' : '')) {
        firstInvalid = firstInvalid || nameEl;
      }
      var telOk = /^(01[016789]-\d{3,4}-\d{4}|0\d{1,2}-\d{3,4}-\d{4})$/.test(phone.value.trim());
      if (!setError(phone, 'fPhoneErr', telOk ? '' : '연락 가능한 전화번호를 정확히 입력해 주세요.')) {
        firstInvalid = firstInvalid || phone;
      }
      if (!setError(form.querySelector('.field-chips'), 'fAreaErr', area ? '' : '불편한 부위를 선택해 주세요.')) {
        firstInvalid = firstInvalid || form.querySelector('input[name="area"]');
      }
      if (!setError(agreeEl, 'fAgreeErr', agreeEl.checked ? '' : '개인정보 수집·이용에 동의해 주세요.')) {
        firstInvalid = firstInvalid || agreeEl;
      }
      return firstInvalid;
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var invalid = validate();
      if (invalid) { invalid.focus(); return; }

      var now = seoulNow();
      var no = 'DA-' + String(now.y).slice(2) + pad(now.m) + pad(now.d) + '-' +
        pad(Math.floor(now.min / 60)) + pad(now.min % 60) + String(Math.floor(Math.random() * 90) + 10);
      $('[data-done-name]', done).textContent = form.elements.name.value.trim();
      $('[data-done-no]', done).textContent = no;
      form.reset();
      $$('.has-error', form).forEach(function (f) { f.classList.remove('has-error'); });
      $$('[aria-invalid]', form).forEach(function (f) { f.setAttribute('aria-invalid', 'false'); });
      done.hidden = false;
      done.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
    });

    form.addEventListener('input', function () { if (!done.hidden) done.hidden = true; });
  }

  /* ------------------------------------------------------------------
     Back to top
     ------------------------------------------------------------------ */
  var toTop = $('#toTop');
  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      var brand = $('.brand');
      if (brand) brand.focus({ preventScroll: true });
    });
  }
})();
