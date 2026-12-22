/* 한결비뇨의학과의원 — 인터랙션 스크립트 */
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
    $$('main > section').forEach(function (sec) { spy.observe(sec); });
  }

  /* ---------------- 히어로 영상 (없으면 포스터 + 줌) ---------------- */
  var video = $('#heroVideo');
  var vToggle = $('#heroVideoToggle');
  var heroMedia = $('.hero-media');
  function setVideoState(paused) {
    if (!vToggle) return;
    vToggle.setAttribute('data-paused', String(paused));
    vToggle.setAttribute('aria-label', paused ? '배경 영상 재생' : '배경 영상 일시정지');
    $('.toggle-text', vToggle).textContent = paused ? '재생' : '일시정지';
  }
  function fallbackToStill() {
    if (heroMedia) heroMedia.classList.add('is-still');
    if (vToggle) vToggle.hidden = true;
  }
  if (video) {
    var source = $('source', video);
    if (source) source.addEventListener('error', fallbackToStill);
    video.addEventListener('error', fallbackToStill);
    if (video.networkState === 3) fallbackToStill();
    if (reduceMotion) { video.removeAttribute('autoplay'); video.pause(); setVideoState(true); }
  }
  if (video && vToggle) {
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
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    reveals.forEach(function (el, i) {
      el.style.transitionDelay = ((i % 3) * 70) + 'ms';
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------------- 탭 (진료 · 자가체크 공통) ---------------- */
  function initTabs(wrap, tabSel) {
    var tabs = $$(tabSel, wrap);
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        var panel = doc.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
      wrap.dispatchEvent(new CustomEvent('tabchange', { detail: tab }));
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
  }
  $$('[data-tabs]').forEach(function (wrap) { initTabs(wrap, '.tablist [role="tab"]'); });

  /* ---------------- 익명 자가체크 (기기 안에서만 계산) ---------------- */
  var SCALES = {
    ipss: {
      name: 'IPSS', max: 35,
      levels: [
        { upTo: 7, label: '경증 범위 (0–7점)', advice: '생활 불편이 크지 않다면 수분·카페인 조절로 지켜볼 수 있습니다. 증상이 늘면 요속검사로 확인해 보세요.' },
        { upTo: 19, label: '중등도 범위 (8–19점)', advice: '전립선 크기와 잔뇨량을 확인해 볼 시점입니다. 약물로 조절되는 경우가 많으니 진료를 권합니다.' },
        { upTo: 35, label: '중증 범위 (20–35점)', advice: '배뇨 불편이 일상에 영향을 주고 있습니다. 요속·잔뇨 검사와 초음파로 원인을 확인하시길 권합니다.' }
      ]
    },
    oab: {
      name: 'OABSS', max: 15,
      levels: [
        { upTo: 2, label: '과민성방광 가능성 낮음 (0–2점)', advice: '현재 응답으로는 과민성방광 기준에 해당하지 않습니다. 불편이 계속되면 배뇨일지를 기록해 보세요.' },
        { upTo: 5, label: '경증 범위 (3–5점)', advice: '방광 훈련과 생활 습관 조정으로 나아지는 경우가 많습니다. 배뇨일지와 함께 상담을 권합니다.' },
        { upTo: 11, label: '중등도 범위 (6–11점)', advice: '약물 치료로 도움을 받을 수 있는 범위입니다. 요속·잔뇨 검사로 다른 원인이 없는지 확인해 보세요.' },
        { upTo: 15, label: '중증 범위 (12–15점)', advice: '일상에 영향이 큰 상태입니다. 진료를 통해 원인과 치료 방법을 함께 정하시길 권합니다.' }
      ]
    }
  };

  var sc = $('[data-selfcheck]');
  if (sc) {
    var forms = $$('.sc-form', sc);
    var out = {
      name: $('[data-sc-name]', sc), score: $('[data-sc-score]', sc), max: $('[data-sc-max]', sc),
      bar: $('[data-sc-bar]', sc), progress: $('[data-sc-progress]', sc),
      level: $('[data-sc-level]', sc), advice: $('[data-sc-advice]', sc)
    };

    forms.forEach(function (form) {
      var scale = form.getAttribute('data-scale');
      $$('.sc-q', form).forEach(function (fs, qi) {
        var max = Number(fs.getAttribute('data-max'));
        var labels = (fs.getAttribute('data-labels') || '').split(',').filter(Boolean);
        var wrap = doc.createElement('div');
        wrap.className = 'sc-opts';
        for (var v = 0; v <= max; v++) {
          var lab = doc.createElement('label');
          lab.className = 'sc-opt';
          var inp = doc.createElement('input');
          inp.type = 'radio';
          inp.name = scale + '-q' + (qi + 1);
          inp.value = String(v);
          var span = doc.createElement('span');
          span.textContent = labels[v] || String(v);
          lab.appendChild(inp);
          lab.appendChild(span);
          wrap.appendChild(lab);
        }
        fs.appendChild(wrap);
      });
      form.addEventListener('change', function () { render(form); });
      form.addEventListener('submit', function (e) { e.preventDefault(); });
    });

    var activeForm = function () { return forms.filter(function (f) { return !f.hidden; })[0]; };

    var render = function (form) {
      var cfg = SCALES[form.getAttribute('data-scale')];
      var qs = $$('.sc-q', form);
      var total = 0;
      var answered = 0;
      var urgency = 0;
      qs.forEach(function (fs) {
        var checked = $('input:checked', fs);
        if (!checked) return;
        answered++;
        total += Number(checked.value);
        if (fs.getAttribute('data-key') === 'urgency') urgency = Number(checked.value);
      });
      out.name.textContent = cfg.name;
      out.max.textContent = cfg.max;
      out.score.textContent = total;
      out.bar.style.width = (total / cfg.max * 100) + '%';
      out.progress.textContent = answered + ' / ' + qs.length + ' 답변';
      if (answered < qs.length) {
        out.level.textContent = '모든 문항에 답하면 결과가 표시됩니다.';
        out.advice.textContent = '';
        return;
      }
      var lv = cfg.levels.filter(function (l) { return total <= l.upTo; })[0];
      if (cfg.name === 'OABSS' && total >= 3 && urgency < 2) {
        out.level.textContent = '요절박(Q3) 점수가 낮은 응답입니다';
        out.advice.textContent = '과민성방광 기준(총점 3점 이상, Q3 2점 이상)에는 해당하지 않지만, 빈뇨·야간뇨가 불편하다면 다른 원인을 확인해 볼 수 있습니다.';
        return;
      }
      out.level.textContent = lv.label;
      out.advice.textContent = lv.advice + ' 이 결과는 진단이 아닌 참고용입니다.';
    };

    sc.addEventListener('tabchange', function () { render(activeForm()); });
    $('[data-sc-reset]', sc).addEventListener('click', function () {
      forms.forEach(function (f) { f.reset(); });
      render(activeForm());
    });
    initTabs(sc, '.sc-switch [role="tab"]');
    render(activeForm());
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
    var cap = $('.g-cap', btn).cloneNode(true);
    var no = $('.mono', cap);
    if (no) no.remove();
    return { src: img.getAttribute('src'), alt: img.getAttribute('alt'), cap: cap.textContent.trim(), btn: btn };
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
  if (lightbox) {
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
  }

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
  var WEEKDAY = { open: 540, close: 1140, lunchStart: 780, lunchEnd: 840, last: 1110 };
  var WEDNESDAY = { open: 540, close: 1230, lunchStart: 780, lunchEnd: 840, last: 1200 };
  var SATURDAY = { open: 540, close: 840, lunchStart: null, lunchEnd: null, last: 810 };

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
    if (dow === 6) return SATURDAY;
    return dow === 3 ? WEDNESDAY : WEEKDAY;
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
    var make = function (state, label, note) { return { state: state, label: label, note: note, now: now, s: s }; };
    if (!s) return make('closed', now.dow !== 0 ? '공휴일 휴진' : '오늘 휴진', '다음 진료: ' + nextOpenLabel(now.date));
    if (m < s.open) return make('closed', '진료 전', '오늘 ' + fmt(s.open) + '부터 진료합니다.');
    if (m >= s.close) return make('closed', '진료 종료', '다음 진료: ' + nextOpenLabel(now.date));
    if (s.lunchStart !== null && m >= s.lunchStart && m < s.lunchEnd) return make('lunch', '점심시간', fmt(s.lunchEnd) + '부터 오후 진료가 시작됩니다.');
    if (m >= s.last) return make('soon', '접수 마감', '오늘 접수가 마감되었습니다. 다음 진료: ' + nextOpenLabel(now.date));
    if (m >= s.last - 30) return make('soon', '접수 마감 임박', fmt(s.last) + '에 접수가 마감됩니다.');
    return make('open', '진료 중', '접수 마감 ' + fmt(s.last) + (s === WEDNESDAY ? ' · 오늘은 야간 진료일입니다.' : ' · 수요일은 20:30까지 진료합니다.'));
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

  var year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
