/* =====================================================================
   패키지형: 상담 신청 모달  (js/build/package.js — html/build/package.html #pk-ask)
   - [data-pk-ask] 버튼을 누르면 모달을 띄운다. 스크립트가 없으면 버튼의 원래 링크(구축 상담 신청)로 간다.
   - 모달은 body 끝으로 옮겨서 띄운다(.sub-page 가 컨테이너라 그 안에서는 화면 고정이 되지 않는다).
   - 접수: 구축 상담 신청과 같은 /user/module/inquiry/process.php 로, 숨은 iframe(pkAskFrame)에 보낸다.
     코어의 cryptSubmit 이 있으면 그 절차(암호화 키 발급)를 거친다. 없으면(로컬·미리보기) 보내지 않는다.
   - 연락처는 한 칸으로 받고 phone1~3 으로 나눠 보낸다.
   - IIFE 하나, 전역 이름을 만들지 않는다.
   ===================================================================== */
(function () {
	'use strict';

	var SEND_TIMEOUT_MS = 10000;
	var MSG_PHONE = '연락처를 정확히 입력하세요. 예) 010-1234-5678';
	var MSG_EMAIL = '이메일 주소를 정확히 입력하세요';
	var MSG_AGREE = '개인정보 수집·이용에 동의해 주세요';
	var MSG_FAIL = '접수하지 못했습니다. 잠시 뒤 다시 시도해 주세요.';
	var PHONE_RE = /^(0\d{1,2})(\d{3,4})(\d{4})$/;
	var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
	var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"])';

	var layer = document.getElementById('pk-ask');
	if (!layer) return;
	var box = layer.querySelector('.pk-modal-box');
	var form = layer.querySelector('form');
	var done = layer.querySelector('.pk-done');
	var frame = layer.querySelector('iframe');
	var errEl = layer.querySelector('.pk-form-err');
	var submitBtn = form ? form.querySelector('[type="submit"]') : null;
	if (!box || !form || !done || !frame || !errEl || !submitBtn) return;

	var lastFocus = null;
	var waiting = false;
	var timer = null;

	document.body.appendChild(layer);

	function formatPhone(value) {
		var d = value.replace(/[^0-9]/g, '');
		var head = d.indexOf('02') === 0 ? 2 : 3;
		d = d.slice(0, head + 8);
		var rest = d.slice(head);
		if (!rest) return d;
		if (rest.length <= 3) return d.slice(0, head) + '-' + rest;
		var mid = rest.length === 8 ? 4 : 3;
		return d.slice(0, head) + '-' + rest.slice(0, mid) + '-' + rest.slice(mid);
	}

	function splitPhone(value) {
		var d = value.replace(/[^0-9]/g, '');
		var m = d.indexOf('02') === 0 ? /^(02)(\d{3,4})(\d{4})$/.exec(d) : PHONE_RE.exec(d);
		return m && m[1].length + m[2].length + m[3].length === d.length ? [m[1], m[2], m[3]] : null;
	}

	function showError(message, field) {
		errEl.textContent = message;
		if (field) field.focus();
	}

	function setBusy(busy) {
		waiting = busy;
		submitBtn.disabled = busy;
		submitBtn.textContent = busy ? '접수 중입니다' : '신청하기';
	}

	function showDone() {
		window.clearTimeout(timer);
		setBusy(false);
		form.hidden = true;
		done.hidden = false;
		done.querySelector('.pk-done-title').focus();
	}

	function onSendTimeout() {
		if (!waiting) return;
		setBusy(false);
		showError(MSG_FAIL);
	}

	/* 빈 값·형식 검사. 문제가 있으면 안내를 띄우고 false */
	function validate() {
		var required = form.querySelectorAll('[data-pk-msg]');
		for (var i = 0; i < required.length; i++) {
			if (required[i].value.replace(/\s/g, '') === '') { showError(required[i].getAttribute('data-pk-msg'), required[i]); return false; }
		}
		var parts = splitPhone(form.pkPhone.value);
		if (!parts) { showError(MSG_PHONE, form.pkPhone); return false; }
		if (!EMAIL_RE.test(form.email.value.replace(/\s/g, ''))) { showError(MSG_EMAIL, form.email); return false; }
		if (!form.agree.checked) { showError(MSG_AGREE, form.agree); return false; }
		form.phone1.value = parts[0];
		form.phone2.value = parts[1];
		form.phone3.value = parts[2];
		return true;
	}

	function onSubmit(e) {
		e.preventDefault();
		if (waiting) return;
		errEl.textContent = '';
		if (!validate()) return;
		if (typeof window.cryptSubmit !== 'function') { showDone(); return; }   // 코어가 없는 곳(로컬·미리보기): 화면만 바꾼다
		setBusy(true);
		timer = window.setTimeout(onSendTimeout, SEND_TIMEOUT_MS);
		try {
			new window.cryptSubmit(form, form.cryptKey);
		} catch (err) {
			window.clearTimeout(timer);
			setBusy(false);
			showError(MSG_FAIL);
		}
	}

	function onKeydown(e) {
		if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); close(); return; }
		if (e.key !== 'Tab') return;
		var list = box.querySelectorAll(FOCUSABLE);
		var items = [];
		for (var i = 0; i < list.length; i++) { if (list[i].getClientRects().length) items.push(list[i]); }
		if (!items.length) { e.preventDefault(); return; }
		var first = items[0];
		var last = items[items.length - 1];
		var active = document.activeElement;
		if (e.shiftKey && (active === first || !box.contains(active))) { e.preventDefault(); last.focus(); }
		else if (!e.shiftKey && (active === last || !box.contains(active))) { e.preventDefault(); first.focus(); }
	}

	function open(e) {
		e.preventDefault();
		lastFocus = document.activeElement;
		form.reset();
		errEl.textContent = '';
		form.hidden = false;
		done.hidden = true;
		layer.hidden = false;
		document.documentElement.classList.add('pk-modal-open');
		document.addEventListener('keydown', onKeydown);
		form.groupName.focus();
	}

	function close() {
		window.clearTimeout(timer);
		setBusy(false);
		layer.hidden = true;
		document.documentElement.classList.remove('pk-modal-open');
		document.removeEventListener('keydown', onKeydown);
		if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
	}

	var openers = document.querySelectorAll('[data-pk-ask]');
	for (var i = 0; i < openers.length; i++) openers[i].addEventListener('click', open);
	var closers = layer.querySelectorAll('[data-pk-close]');
	for (var j = 0; j < closers.length; j++) closers[j].addEventListener('click', close);
	layer.addEventListener('mousedown', function (e) { if (e.target === layer && !waiting) close(); });
	form.addEventListener('submit', onSubmit);
	form.pkPhone.addEventListener('input', function () { form.pkPhone.value = formatPhone(form.pkPhone.value); });
	frame.addEventListener('load', function () { if (waiting) showDone(); });
})();
