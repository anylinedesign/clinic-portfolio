/* 뉴로온신경과의원 — 인터랙션 스크립트 */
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
    vToggle.setAttribute('aria-label', paused ? '배경 움직임 재생' : '배경 움직임 일시정지');
    $('.toggle-text', vToggle).textContent = paused ? '재생' : '일시정지';
    if (hero) hero.classList.toggle('is-paused', paused);
  }
  if (video && vToggle) {
    /* 영상 파일이 없으면 포스터 + 줌 효과로 대체 */
    var source = $('source', video);
    if (source) source.addEventListener('error', function () { video.removeAttribute('autoplay'); });
    if (reduceMotion) { video.removeAttribute('autoplay'); video.pause(); setVideoState(true); }
    var hasSource = Boolean($('source', video));
    vToggle.addEventListener('click', function () {
      /* 영상이 없으면 포스터 줌 효과만 멈추거나 재생 */
      if (!hasSource) { setVideoState(!hero.classList.contains('is-paused')); return; }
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

  /* ---------------- 시그니처: 증상별 검사 동선 ---------------- */
  var ROUTES = {
    headache: {
      title: '두통 · 편두통', time: '약 40–60분', result: '진찰·초음파 당일',
      note: '갑자기 시작된 극심한 두통, 마비·말 어눌함이 함께 있으면 응급실을 먼저 이용해 주세요.',
      steps: [
        ['문진 · 두통 일지', '빈도, 유발 요인, 진통제 복용 횟수 확인'],
        ['신경학적 진찰', '뇌신경·근력·감각·반사로 위험 신호 확인'],
        ['뇌혈류 초음파 (TCD)', '뇌혈류 속도와 혈관 반응 확인', '필요 시'],
        ['결과 상담 · 치료 계획', '급성기·예방 치료와 두통 일지 작성법 안내']
      ]
    },
    dizzy: {
      title: '어지럼증', time: '약 60–90분', result: '검사 직후 설명',
      note: '말이 어눌하거나 한쪽 팔다리에 힘이 빠지는 어지럼은 즉시 119에 연락해 주세요.',
      steps: [
        ['문진', '도는 느낌·뜬 느낌·기립 시 어지럼 구분'],
        ['안진 · 평형 진찰', '눈 떨림, 걷기, 균형 반응 확인'],
        ['비디오 안진검사 (VNG)', '머리 위치별 안진 기록, 이석증 위치 확인'],
        ['자율신경검사', '일어설 때 혈압·심박 변화 확인', '필요 시'],
        ['결과 상담 · 치료', '이석 정복술 또는 전정 재활 운동 안내']
      ]
    },
    numb: {
      title: '손발 저림', time: '약 60–90분', result: '검사 직후 설명',
      note: '검사 당일 손발에 로션·오일을 바르지 말고, 팔다리를 걷기 쉬운 옷을 입고 오세요.',
      steps: [
        ['문진', '저린 부위, 시간대, 자세와의 관계 확인'],
        ['감각 · 반사 진찰', '신경 분포에 따라 눌린 부위 추정'],
        ['신경전도검사 (NCS)', '신호 전달 속도와 크기 측정'],
        ['근전도 (EMG)', '근육의 전기 활동 기록', '필요 시'],
        ['혈액검사', '당뇨·갑상선·비타민 B12 확인'],
        ['결과 상담 · 치료', '파형을 보며 원인과 치료 방향 설명']
      ]
    },
    memory: {
      title: '기억력 저하', time: '1차 약 40분', result: '정밀검사 3–7일',
      note: '평소 모습을 잘 아는 보호자와 함께 오시면 정확한 평가에 도움이 됩니다.',
      steps: [
        ['보호자 동반 문진', '기억력 변화 시점과 일상생활 변화 확인'],
        ['선별 인지검사', '약 20분, 기억·지남력·주의력 확인'],
        ['혈액검사', '갑상선·비타민 등 다른 원인 확인'],
        ['정밀 인지기능검사', '영역별 평가, 약 2시간', '예약'],
        ['결과 상담', '영역별 결과를 그래프로 설명, MRI 필요 시 협력 병원 의뢰']
      ]
    },
    sleep: {
      title: '수면 문제', time: '약 30–40분', result: '당일 상담',
      note: '코골이와 수면 중 호흡 멈춤이 있으면 수면다원검사 기관으로 의뢰해 드립니다.',
      steps: [
        ['수면 설문', '불면 심각도(ISI)·주간 졸림(ESS) 평가'],
        ['진찰 · 복용 약 확인', '하지불안·통증 등 수면 방해 요인 확인'],
        ['2주 수면 일지', '잠든 시각·깬 횟수·낮잠 기록'],
        ['뇌파검사 (EEG)', '수면 중 이상 행동이 있을 때', '필요 시'],
        ['상담 · 단계별 치료', '수면 위생, 인지행동 요법, 약물 조정']
      ]
    },
    stroke: {
      title: '뇌졸중 예방', time: '약 50–70분', result: '초음파 당일',
      note: '얼굴 마비, 팔다리 힘 빠짐, 말 어눌함이 생기면 시간과 관계없이 즉시 119에 연락해 주세요.',
      steps: [
        ['위험요인 문진', '혈압·당뇨·지질·흡연·가족력 확인'],
        ['혈압 · 혈액검사', '혈당·콜레스테롤·신장기능 확인'],
        ['경동맥 초음파', '혈관 벽 두께, 죽상반, 협착 확인'],
        ['뇌혈류 초음파 (TCD)', '머릿속 주요 혈관 혈류 속도 측정'],
        ['상담 · 추적 계획', '약물·생활 관리와 6–12개월 추적 일정']
      ]
    }
  };

  function el(tag, cls, text) {
    var node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }

  var routeWrap = $('[data-route]');
  if (routeWrap) {
    var rTabs = $$('[role="tab"]', routeWrap);
    var rPanel = $('#route-panel');
    var rLine = $('[data-route-steps]', routeWrap);
    var litTimers = [];

    var renderRoute = function (key) {
      var r = ROUTES[key];
      if (!r) return;
      $('[data-route-title]', routeWrap).textContent = r.title;
      $('[data-route-time]', routeWrap).textContent = r.time;
      $('[data-route-count]', routeWrap).textContent = r.steps.length + '단계';
      $('[data-route-result]', routeWrap).textContent = r.result;
      $('[data-route-note]', routeWrap).textContent = r.note;
      rLine.style.setProperty('--n', r.steps.length);
      rLine.textContent = '';
      r.steps.forEach(function (s, i) {
        var li = el('li', 'route-node');
        li.appendChild(el('span', 'node-dot'));
        li.appendChild(el('span', 'node-k', 'STEP ' + (i < 9 ? '0' : '') + (i + 1)));
        li.appendChild(el('strong', '', s[0]));
        li.appendChild(el('span', 'node-d', s[1]));
        if (s[2]) li.appendChild(el('span', 'node-tag', s[2]));
        rLine.appendChild(li);
      });
      /* 신호가 축삭을 따라 흐르듯 노드를 순서대로 점등 */
      litTimers.forEach(clearTimeout);
      litTimers = [];
      var nodes = $$('.route-node', rLine);
      rLine.classList.remove('is-run');
      if (reduceMotion) { nodes.forEach(function (n) { n.classList.add('is-lit'); }); return; }
      void rLine.offsetWidth;
      rLine.classList.add('is-run');
      var gap = 1500 / Math.max(nodes.length - 1, 1);
      nodes.forEach(function (n, i) { litTimers.push(setTimeout(function () { n.classList.add('is-lit'); }, 60 + i * gap)); });
    };

    var selectRoute = function (tab, focus) {
      rTabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      rPanel.setAttribute('aria-labelledby', tab.id);
      renderRoute(tab.getAttribute('data-route-key'));
      if (focus) tab.focus();
      var strip = tab.parentNode;
      if (strip.scrollWidth > strip.clientWidth) {
        strip.scrollTo({ left: tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    };

    rTabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { selectRoute(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = rTabs[(i + 1) % rTabs.length];
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = rTabs[(i - 1 + rTabs.length) % rTabs.length];
        else if (e.key === 'Home') next = rTabs[0];
        else if (e.key === 'End') next = rTabs[rTabs.length - 1];
        if (next) { e.preventDefault(); selectRoute(next, true); }
      });
    });

    /* 화면에 처음 들어올 때 첫 동선을 점등 */
    var started = false;
    var startRoute = function () { if (!started) { started = true; renderRoute('headache'); } };
    if ('IntersectionObserver' in window) {
      var rio = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { startRoute(); rio.disconnect(); }
      }, { threshold: 0.3 });
      rio.observe(routeWrap);
    } else { startRoute(); }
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
  var REGULAR = { open: 540, close: 1110, lunchStart: 780, lunchEnd: 840, last: 1080 };
  var NIGHT = { open: 540, close: 1200, lunchStart: 780, lunchEnd: 840, last: 1170 };
  var SATURDAY = { open: 540, close: 840, lunchStart: null, lunchEnd: null, last: 810 };
  var WEEK = [null, REGULAR, NIGHT, REGULAR, NIGHT, REGULAR, SATURDAY];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(min) { return pad(Math.floor(min / 60)) + ':' + pad(min % 60); }
  function ymd(d) { return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function nowKST() {
    var kst = new Date(Date.now() + 9 * 3600 * 1000);
    return { date: kst, dow: kst.getUTCDay(), min: kst.getUTCHours() * 60 + kst.getUTCMinutes() };
  }
  function scheduleFor(date) {
    if (HOLIDAYS.indexOf(ymd(date)) !== -1) return null;
    return WEEK[date.getUTCDay()];
  }
  function nextOpenLabel(date) {
    for (var i = 1; i <= 10; i++) {
      var d = new Date(date.getTime() + i * 86400000);
      var s = scheduleFor(d);
      if (s) return (i === 1 ? '내일' : (d.getUTCMonth() + 1) + '/' + d.getUTCDate()) + '(' + DAY_KO[d.getUTCDay()] + ') ' + fmt(s.open);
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
    return make('open', '진료 중', '접수 마감 ' + fmt(s.last) + ' · 신경생리검사는 예약제입니다.');
  }
  function renderStatus() {
    var st = computeStatus();
    $$('[data-live-status]').forEach(function (node) { node.setAttribute('data-state', st.state); node.textContent = st.label; });
    var note = $('[data-live-note]');
    if (note) note.textContent = st.note;
    var d = st.now.date;
    var dateEl = $('[data-today-date]');
    if (dateEl) dateEl.textContent = pad(d.getUTCMonth() + 1) + '.' + pad(d.getUTCDate()) + ' (' + DAY_KO[st.now.dow] + ')';
    var hoursEl = $('[data-today-hours]');
    if (hoursEl) {
      hoursEl.textContent = st.s ? fmt(st.s.open) + ' – ' + fmt(st.s.close) : '휴진';
      $('[data-today-lunch]').textContent = st.s ? (st.s.lunchStart !== null ? fmt(st.s.lunchStart) + ' – ' + fmt(st.s.lunchEnd) : '없음') : '–';
      $('[data-today-last]').textContent = st.s ? fmt(st.s.last) : '–';
    }
    var holiday = st.now.dow !== 0 && !st.s;
    $$('.hours-table tr[data-day]').forEach(function (tr) {
      var day = Number(tr.getAttribute('data-day'));
      tr.classList.toggle('is-today', holiday ? day === 0 : day === st.now.dow);
    });
  }
  renderStatus();
  window.setInterval(renderStatus, 60000);

  /* ---------------- 연도 ---------------- */
  var year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
