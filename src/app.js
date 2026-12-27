(function () {
  'use strict';

  var params = new URLSearchParams(location.search);
  if (params.get('static') === '1') {
    document.documentElement.classList.add('static');
  }

  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var total = slides.length;
  var idx = 0;

  var currEl = document.getElementById('curr');
  var totalEl = document.getElementById('total');
  var sbCurrEl = document.getElementById('sbCurr');
  var sbTotalEl = document.getElementById('sbTotal');
  var crumbEl = document.getElementById('hudCrumb');
  var whoEl = document.getElementById('hudWho');
  var stSecEl = document.getElementById('stSec');
  var prevBtn = document.getElementById('prevBtn');
  var nextBtn = document.getElementById('nextBtn');
  var ovBtn = document.getElementById('ovBtn');
  var notesBtn = document.getElementById('notesBtn');
  var fsBtn = document.getElementById('fsBtn');
  var helpBtn = document.getElementById('helpBtn');
  var progressEl = document.getElementById('progress');
  var secBtns = Array.prototype.slice.call(document.querySelectorAll('.sec-btn'));

  var veil = document.getElementById('veil');
  var overview = document.getElementById('overview');
  var ovGrid = document.getElementById('ovGrid');
  var notesDrawer = document.getElementById('notesDrawer');
  var ndTitle = document.getElementById('ndTitle');
  var ndWho = document.getElementById('ndWho');
  var ndBody = document.getElementById('ndBody');
  var helpModal = document.getElementById('helpModal');
  var blackout = document.getElementById('blackout');
  var toastEl = document.getElementById('toast');
  var gotoEl = document.getElementById('gotoBox');

  var pad = function (n) { return String(n).padStart(2, '0'); };
  totalEl.textContent = pad(total);
  sbTotalEl.textContent = '/' + pad(total);

  /* Build segmented progress bar */
  var segs = [];
  var prevSec = null;
  slides.forEach(function (s, i) {
    var seg = document.createElement('i');
    var sec = s.dataset.sec;
    if (prevSec !== null && sec !== prevSec) seg.classList.add('gap');
    prevSec = sec;
    seg.title = pad(i + 1) + ' · ' + (s.dataset.title || '');
    seg.addEventListener('click', function () { go(i); });
    progressEl.appendChild(seg);
    segs.push(seg);
  });

  /* Build Overview index items */
  var ovItems = [];
  prevSec = null;
  slides.forEach(function (s, i) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ov-item';
    if (prevSec !== null && s.dataset.sec !== prevSec) btn.classList.add('sec-start');
    prevSec = s.dataset.sec;
    btn.innerHTML =
      '<span class="n">' + pad(i + 1) + '</span>' +
      '<span class="t">' + (s.dataset.title || '') + '</span>' +
      '<span class="s">' + (s.dataset.who || '') + '</span>';
    btn.addEventListener('click', function () {
      go(i);
      closeAllOverlays();
    });
    ovGrid.appendChild(btn);
    ovItems.push(btn);
  });

  /* Section sidebar jump handlers */
  secBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var targetSec = b.dataset.sec;
      var targetIdx = slides.findIndex(function (s) { return s.dataset.sec === targetSec; });
      if (targetIdx >= 0) go(targetIdx);
    });
  });

  /* Delegated [data-goto] jump (1-indexed slide number) */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-goto]');
    if (!el) return;
    e.preventDefault();
    var n = parseInt(el.dataset.goto, 10);
    if (!isNaN(n) && n >= 1 && n <= total) go(n - 1);
  });

  /* Toast */
  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1800);
  }

  /* Render active slide state */
  function render(i, instant) {
    i = Math.max(0, Math.min(total - 1, i));
    var old = slides[idx];
    var next = slides[i];

    if (old !== next) {
      if (instant) {
        old.classList.remove('active', 'exiting');
      } else {
        old.classList.add('exiting');
        old.classList.remove('active');
        setTimeout(function () { old.classList.remove('exiting'); }, 520);
      }
      next.classList.add('active');
    } else {
      next.classList.add('active');
    }

    idx = i;

    currEl.textContent = pad(idx + 1);
    sbCurrEl.textContent = pad(idx + 1);
    crumbEl.innerHTML = '<span>&gt;</span> ' + (next.dataset.secname || '') + ' <span>&gt;</span> ' + (next.dataset.short || '');
    whoEl.textContent = next.dataset.who || 'Team';
    stSecEl.textContent = next.dataset.secname || '';

    prevBtn.disabled = idx === 0;
    nextBtn.disabled = idx === total - 1;

    segs.forEach(function (g, k) {
      g.classList.toggle('done', k < idx);
      g.classList.toggle('cur', k === idx);
    });
    ovItems.forEach(function (el, k) { el.classList.toggle('cur', k === idx); });
    secBtns.forEach(function (b) { b.classList.toggle('active', b.dataset.sec === next.dataset.sec); });

    /* Speaker notes sync */
    var noteEl = next.querySelector('.notes');
    ndTitle.textContent = 'Slide ' + pad(idx + 1) + ' (' + (next.dataset.code || '') + ') · ' + (next.dataset.title || '');
    ndWho.textContent = 'Speaker: ' + (next.dataset.who || '—');
    ndBody.innerHTML = noteEl ? noteEl.innerHTML : '<p>No speaker notes for this slide.</p>';
    ndBody.scrollTop = 0;

    if (!params.get('static')) {
      try { history.replaceState(null, '', '#s' + (idx + 1)); } catch (_) {}
    }
  }

  function go(i, instant) {
    if (i < 0) i = 0;
    if (i >= total) i = total - 1;
    if (i === idx && slides[i].classList.contains('active')) return;
    render(i, !!instant);
  }

  /* Overlay controls */
  var ovOpen = false, notesOpen = false, helpOpen = false, blackOn = false;

  function syncVeil() {
    veil.classList.toggle('open', ovOpen || helpOpen);
  }
  function closeAllOverlays() {
    ovOpen = false; helpOpen = false;
    overview.classList.remove('open');
    helpModal.classList.remove('open');
    ovBtn.classList.remove('on');
    helpBtn.classList.remove('on');
    syncVeil();
  }
  function toggleOverview() {
    var next = !ovOpen;
    closeAllOverlays();
    ovOpen = next;
    overview.classList.toggle('open', ovOpen);
    ovBtn.classList.toggle('on', ovOpen);
    syncVeil();
  }
  function toggleHelp() {
    var next = !helpOpen;
    closeAllOverlays();
    helpOpen = next;
    helpModal.classList.toggle('open', helpOpen);
    helpBtn.classList.toggle('on', helpOpen);
    syncVeil();
  }
  function toggleNotes() {
    notesOpen = !notesOpen;
    notesDrawer.classList.toggle('open', notesOpen);
    notesBtn.classList.toggle('on', notesOpen);
    toast(notesOpen ? 'Speaker Notes On [N]' : 'Speaker Notes Hidden');
  }
  function toggleBlackout() {
    blackOn = !blackOn;
    blackout.classList.toggle('on', blackOn);
  }
  function toggleFullscreen() {
    var doc = document;
    var el = doc.documentElement;
    var active = doc.fullscreenElement || doc.webkitFullscreenElement;
    if (!active) {
      var req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) {
        Promise.resolve(req.call(el)).then(function () {
          fsBtn.classList.add('on');
          toast('Fullscreen · Press Esc or F to exit');
        }).catch(function () { toast('Fullscreen blocked by browser'); });
      } else {
        toast('Fullscreen unavailable');
      }
    } else {
      var exit = doc.exitFullscreen || doc.webkitExitFullscreen;
      if (exit) Promise.resolve(exit.call(doc)).catch(function () {});
    }
  }
  document.addEventListener('fullscreenchange', function () {
    var on = !!document.fullscreenElement;
    fsBtn.classList.toggle('on', on);
    if (!on) document.body.classList.remove('idle');
  });

  /* Buttons */
  prevBtn.addEventListener('click', function () { go(idx - 1); });
  nextBtn.addEventListener('click', function () { go(idx + 1); });
  ovBtn.addEventListener('click', toggleOverview);
  notesBtn.addEventListener('click', toggleNotes);
  fsBtn.addEventListener('click', toggleFullscreen);
  helpBtn.addEventListener('click', toggleHelp);
  veil.addEventListener('click', closeAllOverlays);

  var ovClose = document.getElementById('ovClose');
  var ndClose = document.getElementById('ndClose');
  var helpClose = document.getElementById('helpClose');
  var brandHome = document.getElementById('brandHome');
  if (ovClose) ovClose.addEventListener('click', closeAllOverlays);
  if (ndClose) ndClose.addEventListener('click', toggleNotes);
  if (helpClose) helpClose.addEventListener('click', closeAllOverlays);
  if (brandHome) brandHome.addEventListener('click', function () { go(0); });

  /* Typed digit go-to buffer */
  var digitBuf = '';
  var digitTimer = null;
  function clearDigits() {
    digitBuf = '';
    gotoEl.classList.remove('show');
    clearTimeout(digitTimer);
  }

  /* Keyboard shortcuts */
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = (e.target && e.target.tagName) || '';
    var k = e.key;

    if (k === 'Escape') {
      if (blackOn) { toggleBlackout(); return; }
      if (ovOpen || helpOpen) { closeAllOverlays(); return; }
      if (notesOpen) { toggleNotes(); return; }
      if (digitBuf) { clearDigits(); return; }
      return;
    }
    if (k === 'b' || k === 'B') { e.preventDefault(); toggleBlackout(); return; }
    if (blackOn) return;

    if (/^[0-9]$/.test(k)) {
      if (digitBuf.length < 2) digitBuf += k;
      gotoEl.textContent = '→ ' + digitBuf;
      gotoEl.classList.add('show');
      clearTimeout(digitTimer);
      digitTimer = setTimeout(clearDigits, 1800);
      return;
    }
    if (k === 'Enter' && digitBuf) {
      e.preventDefault();
      var target = parseInt(digitBuf, 10);
      clearDigits();
      if (target >= 1 && target <= total) {
        go(target - 1);
        closeAllOverlays();
      } else {
        toast('Slide 01–' + pad(total) + ' only');
      }
      return;
    }

    if (k === 'n' || k === 'N') { e.preventDefault(); toggleNotes(); return; }
    if (k === 'o' || k === 'O' || k === 'm' || k === 'M' || k === 'g' || k === 'G') { e.preventDefault(); toggleOverview(); return; }
    if (k === 'f' || k === 'F') { e.preventDefault(); toggleFullscreen(); return; }
    if (k === '?' || k === 'h' || k === 'H') { e.preventDefault(); toggleHelp(); return; }

    if (ovOpen || helpOpen) return;

    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown') { e.preventDefault(); go(idx + 1); return; }
    if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp') { e.preventDefault(); go(idx - 1); return; }
    if (k === ' ') {
      if (tag === 'BUTTON' || tag === 'A') return;
      e.preventDefault();
      go(e.shiftKey ? idx - 1 : idx + 1);
      return;
    }
    if (k === 'Home') { e.preventDefault(); go(0); return; }
    if (k === 'End') { e.preventDefault(); go(total - 1); return; }
  });

  /* Touch swipe navigation */
  var tx = 0, ty = 0;
  document.addEventListener('touchstart', function (e) {
    tx = e.touches[0].clientX;
    ty = e.touches[0].clientY;
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (ovOpen || helpOpen || notesOpen || blackOn) return;
    var dx = e.changedTouches[0].clientX - tx;
    var dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 55 && Math.abs(dy) < 50) {
      dx < 0 ? go(idx + 1) : go(idx - 1);
    }
  }, { passive: true });

  /* Idle cursor hide in fullscreen */
  var idleTimer = null;
  document.addEventListener('mousemove', function () {
    document.body.classList.remove('idle');
    clearTimeout(idleTimer);
    if (document.fullscreenElement) {
      idleTimer = setTimeout(function () { document.body.classList.add('idle'); }, 2800);
    }
  }, { passive: true });

  /* Interactive 30-Second Class Poll Timer (Slide 09) */
  var pollVal = document.getElementById('pollVal');
  var pollArc = document.getElementById('pollArc');
  var pollBtn = document.getElementById('pollBtn');
  var pollReset = document.getElementById('pollReset');
  var pollStatus = document.getElementById('pollStatus');
  var CIRC = 276.46;
  var pollSec = 30;
  var pollIv = null;

  function drawPoll() {
    if (!pollVal || !pollArc) return;
    pollVal.textContent = pad(pollSec);
    var offset = CIRC * (1 - pollSec / 30);
    pollArc.setAttribute('stroke-dashoffset', String(offset));
    pollArc.setAttribute('stroke', pollSec <= 5 ? '#FF3B4E' : (pollSec <= 12 ? '#FFB300' : '#00F0FF'));
  }
  function stopPoll() {
    if (pollIv) { clearInterval(pollIv); pollIv = null; }
  }
  if (pollBtn && pollReset) {
    pollBtn.addEventListener('click', function () {
      if (pollIv) {
        stopPoll();
        pollBtn.textContent = 'Resume Poll';
        pollStatus.textContent = 'Paused — tap resume to continue.';
        return;
      }
      if (pollSec <= 0) pollSec = 30;
      pollBtn.textContent = 'Pause';
      pollStatus.textContent = 'Hands up! Polling in progress…';
      pollIv = setInterval(function () {
        pollSec -= 1;
        drawPoll();
        if (pollSec <= 0) {
          stopPoll();
          pollBtn.textContent = 'Start 30s Poll';
          pollStatus.textContent = 'Time’s up! Let’s see what real companies did.';
        }
      }, 1000);
    });
    pollReset.addEventListener('click', function () {
      stopPoll();
      pollSec = 30;
      drawPoll();
      pollBtn.textContent = 'Start 30s Poll';
      pollStatus.textContent = 'Press start for a 30-second hands-up poll.';
    });
    drawPoll();
  }

  /* Initial slide selection from ?s=N or #sN */
  var startIdx = 0;
  var qSlide = parseInt(params.get('s') || '', 10);
  var hMatch = (location.hash || '').match(/^#s(\d+)$/);
  if (!isNaN(qSlide) && qSlide >= 1 && qSlide <= total) {
    startIdx = qSlide - 1;
  } else if (hMatch) {
    var hn = parseInt(hMatch[1], 10);
    if (hn >= 1 && hn <= total) startIdx = hn - 1;
  }
  render(startIdx, true);

  /* Expose tiny API for automated multi-resolution audit */
  window.__DECK__ = {
    go: function (n) { go(n, true); },
    index: function () { return idx; },
    total: total,
    toggleNotes: toggleNotes,
    toggleOverview: toggleOverview,
    closeAll: closeAllOverlays
  };
})();
