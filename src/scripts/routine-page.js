/**
 * Client-side interactivity for routine pages.
 * Reads routine data from <script id="routine-data" type="application/json">.
 * Handles: countdown, dept switching, search/filter, pin, copy link, URL sync.
 */
(function () {
  'use strict';

  const dataEl = document.getElementById('routine-data');
  if (!dataEl) return;

  let payload;
  try {
    payload = JSON.parse(dataEl.textContent || '{}');
  } catch (e) {
    console.error('Failed to parse routine data', e);
    return;
  }

  const routine = payload.routine;
  const routinePath = payload.routinePath; // e.g. /routine/honours/4th-year/2025/
  const siteUrl = (payload.siteUrl || '').replace(/\/$/, '');
  const ROUTINE = routine.departments;
  const EXAM_TIME = (routine.examTime || '13:00') + ':00' + (routine.timezoneOffset || '+06:00'); // "13:00:00+06:00"
  const EXAM_DURATION_HOURS = Number(routine.examDurationHours || 4);
  const STORAGE_KEY = 'nu_pinned_' + routine.id;
  const LEGACY_STORAGE_KEY = 'nu_exam_pinned_dept_v1';
  const DEFAULT_DEPT = payload.selectedDeptId || (ROUTINE[0] && ROUTINE[0].id) || '';

  const $ = (id) => document.getElementById(id);
  const deptSelect = $('deptSelect');
  const deptSearch = $('deptSearch');
  const pinBtn = $('pinBtn');
  const pinBtnText = $('pinBtnText');
  const pinStateText = $('pinStateText');
  const examList = $('examList');
  const toastEl = $('toast');

  if (!deptSelect || !examList) return;

  let selectedDeptId = DEFAULT_DEPT;
  let activeGroup = 'all';
  let searchQuery = '';
  let toastTimer = null;
  let lastRenderedDeptId = '';
  let lastStatusSignature = '';

  function getDeptById(id) {
    return ROUTINE.find(d => d.id === id) || ROUTINE.find(d => d.id === DEFAULT_DEPT) || ROUTINE[0];
  }

  function examStartDate(exam) {
    return new Date(exam.date + 'T' + EXAM_TIME);
  }

  function examEndDate(exam) {
    return new Date(examStartDate(exam).getTime() + EXAM_DURATION_HOURS * 60 * 60 * 1000);
  }

  function getBDDateString(date) {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: routine.timezone || 'Asia/Dhaka',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(date);
  }

  function getBDTimeString(date) {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: routine.timezone || 'Asia/Dhaka',
      hour: 'numeric',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    }).format(date);
  }

  function formatDateLong(isoDate) {
    const d = new Date(isoDate + 'T00:00:00' + (routine.timezoneOffset || '+06:00'));
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: routine.timezone || 'Asia/Dhaka',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(d);
  }

  function formatDateShort(isoDate) {
    const d = new Date(isoDate + 'T00:00:00' + (routine.timezoneOffset || '+06:00'));
    const day = new Intl.DateTimeFormat('en-GB', { timeZone: routine.timezone || 'Asia/Dhaka', day: 'numeric' }).format(d);
    const month = new Intl.DateTimeFormat('en-GB', { timeZone: routine.timezone || 'Asia/Dhaka', month: 'short' }).format(d);
    const year = new Intl.DateTimeFormat('en-GB', { timeZone: routine.timezone || 'Asia/Dhaka', year: 'numeric' }).format(d);
    return { day, month, year };
  }

  function getWeekday(isoDate) {
    const d = new Date(isoDate + 'T00:00:00' + (routine.timezoneOffset || '+06:00'));
    return new Intl.DateTimeFormat('en-GB', { timeZone: routine.timezone || 'Asia/Dhaka', weekday: 'long' }).format(d);
  }

  function pad2(n) { return String(n).padStart(2, '0'); }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }

  function getExamStatus(exam, now) {
    const start = examStartDate(exam);
    const end = examEndDate(exam);
    const bdToday = getBDDateString(now);
    const bdExamDay = exam.date;
    if (now >= end) return 'done';
    if (now >= start && now < end) return 'ongoing';
    if (bdToday === bdExamDay) return 'today';
    return 'upcoming';
  }

  function getCountdownParts(targetMs, nowMs) {
    let diff = Math.max(0, targetMs - nowMs);
    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return { diff, totalSeconds, days, hours, minutes, seconds };
  }

  function formatCountdownCompact(parts) {
    if (parts.totalSeconds <= 0) return '0s';
    const { days, hours, minutes, seconds } = parts;
    if (days > 0) return days + 'd ' + hours + 'h ' + minutes + 'm';
    if (hours > 0) return hours + 'h ' + minutes + 'm ' + seconds + 's';
    if (minutes > 0) return minutes + 'm ' + seconds + 's';
    return seconds + 's';
  }

  function getNextExam(dept, now) {
    const exams = dept.exams;
    for (let i = 0; i < exams.length; i++) {
      const status = getExamStatus(exams[i], now);
      if (status === 'upcoming' || status === 'today' || status === 'ongoing') {
        return { exam: exams[i], index: i, status };
      }
    }
    return null;
  }

  function getPinnedDeptId() {
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      if (v) return v;
      if (routine.id === 'honours-4th-year-2025') {
        return localStorage.getItem(LEGACY_STORAGE_KEY) || '';
      }
      return '';
    } catch (e) {
      return '';
    }
  }

  function setPinnedDeptId(id) {
    try {
      if (id) localStorage.setItem(STORAGE_KEY, id);
      else localStorage.removeItem(STORAGE_KEY);
      if (routine.id === 'honours-4th-year-2025') {
        if (id) localStorage.setItem(LEGACY_STORAGE_KEY, id);
        else localStorage.removeItem(LEGACY_STORAGE_KEY);
      }
    } catch (e) { /* ignore */ }
  }

  function updatePinUI() {
    const pinned = getPinnedDeptId();
    const pinnedDept = pinned ? getDeptById(pinned) : null;
    const isPinnedCurrent = pinned && pinned === selectedDeptId;
    if (pinBtn) {
      pinBtn.classList.toggle('pinned', isPinnedCurrent);
      pinBtn.setAttribute('aria-pressed', isPinnedCurrent ? 'true' : 'false');
    }
    if (pinBtnText) pinBtnText.textContent = isPinnedCurrent ? 'Pinned (tap to unpin)' : 'Pin this department';
    if (pinStateText) {
      if (pinnedDept && pinned) {
        pinStateText.innerHTML = '<strong>' + escapeHtml(pinnedDept.name) + '</strong> is pinned on this device.';
      } else {
        pinStateText.textContent = 'No department pinned yet.';
      }
    }
  }

  function examTitle(exam, dept) { return exam.title || dept.name; }
  function examMetaLabel(exam, dept, index) {
    if (exam.title) return dept.name;
    return (dept.group || '') + ' · Paper ' + (index + 1);
  }

  function buildExamCardHTML(exam, dept, index, nextIndex, now) {
    const status = getExamStatus(exam, now);
    const isNext = index === nextIndex;
    const isToday = status === 'today' || status === 'ongoing';
    const isDone = status === 'done';

    let cardClass = 'exam-card';
    if (isDone) cardClass += ' is-done';
    else if (isToday) cardClass += ' is-today';
    if (isNext && !isDone) cardClass += ' is-next';

    const dateParts = formatDateShort(exam.date);
    const weekday = getWeekday(exam.date);
    const title = examTitle(exam, dept);
    const metaLabel = examMetaLabel(exam, dept, index);

    let badge = '';
    if (isDone) badge = '<span class="exam-badge done">Done</span>';
    else if (status === 'ongoing') badge = '<span class="exam-badge today">Ongoing</span>';
    else if (isToday) badge = '<span class="exam-badge today">Today</span>';
    else if (isNext) badge = '<span class="exam-badge next">Next exam</span>';

    return '' +
      '<article class="' + cardClass + '" data-exam-index="' + index + '" data-date="' + escapeHtml(exam.date) + '" data-code="' + escapeHtml(exam.code) + '">' +
        '<div class="exam-date">' +
          '<div class="exam-date-box" aria-hidden="true">' +
            '<span class="exam-month">' + escapeHtml(dateParts.month) + '</span>' +
            '<span class="exam-day">' + escapeHtml(String(parseInt(dateParts.day, 10))) + '</span>' +
          '</div>' +
          '<div class="exam-date-meta">' +
            '<span class="exam-weekday">' + escapeHtml(weekday) + '</span>' +
            '<span class="exam-year">' + escapeHtml(dateParts.year) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="exam-main">' +
          '<div class="exam-title-row">' +
            '<h3 class="exam-title">' + escapeHtml(title) + '</h3>' +
            badge +
          '</div>' +
          '<div class="exam-meta">' +
            '<span class="exam-code">Code: ' + escapeHtml(exam.code) + '</span>' +
            '<span class="exam-meta-sep" aria-hidden="true"></span>' +
            '<span>' + escapeHtml(routine.examTimeLabel || '1:00 PM') + ' (Asia/Dhaka)</span>' +
            '<span class="exam-meta-sep" aria-hidden="true"></span>' +
            '<span>' + escapeHtml(metaLabel) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="exam-countdown">' +
          '<span class="exam-countdown-label">' + (isDone ? 'Status' : 'Time remaining') + '</span>' +
          '<span class="exam-countdown-value" data-countdown-value="' + index + '">--</span>' +
          '<span class="exam-countdown-sub" data-countdown-sub="' + index + '">' + escapeHtml(formatDateLong(exam.date)) + '</span>' +
        '</div>' +
      '</article>';
  }

  function currentShareUrl() {
    // Always share the clean per-department URL.
    const base = siteUrl || window.location.origin;
    return base + routinePath + encodeURIComponent(selectedDeptId) + '/';
  }

  function isOnRoutinePath() {
    try {
      const path = window.location.pathname.replace(/\/+$/, '/');
      const prefix = routinePath.replace(/\/+$/, '/');
      return path.startsWith(prefix);
    } catch (e) {
      return false;
    }
  }

  function syncUrl(deptId, mode) {
    // mode: 'replace' (default) or 'push'
    try {
      const url = new URL(window.location.href);
      if (isOnRoutinePath()) {
        // On a routine/department page: use clean per-department path
        url.searchParams.delete('dept');
        url.pathname = routinePath + encodeURIComponent(deptId) + '/';
      } else {
        // On other pages (e.g. home): keep the current path, use ?dept=
        url.searchParams.set('dept', deptId);
      }
      const next = url.toString();
      if (mode === 'push') window.history.pushState({}, '', next);
      else window.history.replaceState({}, '', next);
    } catch (e) {
      // ignore
    }
  }

  function renderDepartment(deptId) {
    const dept = getDeptById(deptId);
    selectedDeptId = dept.id;
    const now = new Date();
    const next = getNextExam(dept, now);
    const nextIndex = next ? next.index : -1;

    const heroDeptName = $('heroDeptName');
    const heroDeptSub = $('heroDeptSub');
    const routineTitle = $('routineTitle');
    const routineSub = $('routineSub');

    if (heroDeptName) heroDeptName.textContent = dept.name;
    if (heroDeptSub) heroDeptSub.textContent = dept.group + ' · ' + routine.programLabel + ' ' + routine.yearLabel + ' · ' + routine.session;
    if (routineTitle) routineTitle.innerHTML = escapeHtml(dept.name) + ' routine <span class="count-badge">' + dept.exams.length + ' exams</span>';
    if (routineSub) routineSub.textContent = routine.programLabel + ' ' + routine.yearLabel + ' (' + routine.session + ') · ' + dept.group + ' · National University Bangladesh. All times shown in Bangladesh time (UTC+6).';

    let html = '';
    for (let i = 0; i < dept.exams.length; i++) {
      html += buildExamCardHTML(dept.exams[i], dept, i, nextIndex, now);
    }
    examList.innerHTML = html;

    if (deptSelect.value !== dept.id) {
      deptSelect.value = dept.id;
    }

    syncUrl(dept.id, 'replace');
    document.title = dept.name + ' - ' + routine.programLabel + ' ' + routine.yearLabel + ' Exam Routine ' + routine.session + ' | NU Exam Routine';

    let sig = dept.id + '|';
    for (let i = 0; i < dept.exams.length; i++) {
      sig += getExamStatus(dept.exams[i], now)[0];
    }
    sig += '|' + nextIndex;
    lastStatusSignature = sig;
    lastRenderedDeptId = dept.id;

    // Update active state on department link cards
    document.querySelectorAll('.dept-link-card[data-dept-id]').forEach(a => {
      a.classList.toggle('active', a.getAttribute('data-dept-id') === dept.id);
    });

    updatePinUI();
    tick();
  }

  function tick() {
    const now = new Date();
    const dept = getDeptById(selectedDeptId);
    const exams = dept.exams;
    const next = getNextExam(dept, now);
    const nextIndex = next ? next.index : -1;

    let sig = dept.id + '|';
    for (let i = 0; i < exams.length; i++) {
      sig += getExamStatus(exams[i], now)[0];
    }
    sig += '|' + nextIndex;

    if (sig !== lastStatusSignature || lastRenderedDeptId !== dept.id) {
      if (lastRenderedDeptId === dept.id && lastStatusSignature !== '' && sig !== lastStatusSignature) {
        let html = '';
        for (let i = 0; i < exams.length; i++) {
          html += buildExamCardHTML(exams[i], dept, i, nextIndex, now);
        }
        examList.innerHTML = html;
      }
      lastStatusSignature = sig;
      lastRenderedDeptId = dept.id;
    }

    const topClock = $('topClock');
    if (topClock) topClock.textContent = 'BD Time: ' + getBDTimeString(now);

    if (next) {
      const target = examStartDate(next.exam);
      const parts = getCountdownParts(target.getTime(), now.getTime());
      const status = next.status;

      if (status === 'ongoing') {
        setText('cdDays', '00'); setText('cdHours', '00'); setText('cdMins', '00'); setText('cdSecs', '00');
        setText('nextLabel', 'Happening now');
        setText('statTimeLeft', 'NOW');
        setText('statTimeLeftNote', 'Exam is ongoing');
      } else {
        setText('cdDays', pad2(parts.days));
        setText('cdHours', pad2(parts.hours));
        setText('cdMins', pad2(parts.minutes));
        setText('cdSecs', pad2(parts.seconds));
        setText('nextLabel', (status === 'today') ? 'Today' : 'Up next');
        setText('statTimeLeft', formatCountdownCompact(parts));
        setText('statTimeLeftNote', (status === 'today') ? 'Exam is today at ' + (routine.examTimeLabel || '1:00 PM') : 'Until next exam starts');
      }

      setText('nextExamTitle', examTitle(next.exam, dept));
      setText('nextExamMeta', 'Code: ' + next.exam.code + ' · ' + (routine.examTimeLabel || '1:00 PM') + ' (BD)');
      const dp = formatDateShort(next.exam.date);
      const pill = $('nextExamDatePill');
      if (pill) pill.innerHTML = parseInt(dp.day, 10) + ' ' + dp.month + ' ' + dp.year + '<br>' + getWeekday(next.exam.date);

      setText('statNextDate', formatDateLong(next.exam.date));
      setText('statNextName', examTitle(next.exam, dept));
    } else {
      setText('cdDays', '00'); setText('cdHours', '00'); setText('cdMins', '00'); setText('cdSecs', '00');
      setText('nextLabel', 'All exams completed');
      setText('nextExamTitle', 'No upcoming exams');
      setText('nextExamMeta', 'This department has no remaining exams in this routine.');
      const pill = $('nextExamDatePill');
      if (pill) pill.innerHTML = 'All done';
      setText('statNextDate', '--');
      setText('statNextName', 'All exams completed');
      setText('statTimeLeft', 'Done');
      setText('statTimeLeftNote', 'No remaining exams');
    }

    let completed = 0;
    for (let i = 0; i < exams.length; i++) {
      if (getExamStatus(exams[i], now) === 'done') completed++;
    }
    const remaining = exams.length - completed;
    setText('statCompleted', completed + ' / ' + exams.length);
    setText('statRemaining', String(remaining));

    const pct = exams.length > 0 ? Math.round((completed / exams.length) * 100) : 0;
    setText('progressText', pct + '% complete (' + completed + ' of ' + exams.length + ')');
    const bar = $('progressBar');
    if (bar) {
      bar.style.width = pct + '%';
      bar.classList.toggle('empty', pct === 0);
    }
    const track = $('progressTrack');
    if (track) track.setAttribute('aria-valuenow', String(pct));

    for (let i = 0; i < exams.length; i++) {
      const exam = exams[i];
      const status = getExamStatus(exam, now);
      const valueEl = examList.querySelector('[data-countdown-value="' + i + '"]');
      const subEl = examList.querySelector('[data-countdown-sub="' + i + '"]');
      if (!valueEl) continue;

      const start = examStartDate(exam);
      const parts = getCountdownParts(start.getTime(), now.getTime());

      if (status === 'done') {
        valueEl.textContent = 'Completed';
        if (subEl) subEl.textContent = 'Exam time has passed';
      } else if (status === 'ongoing') {
        valueEl.textContent = 'Ongoing now';
        if (subEl) subEl.textContent = 'Started at ' + (routine.examTimeLabel || '1:00 PM');
      } else if (status === 'today') {
        valueEl.textContent = formatCountdownCompact(parts);
        if (subEl) subEl.textContent = 'Today · starts at ' + (routine.examTimeLabel || '1:00 PM');
      } else {
        valueEl.textContent = formatCountdownCompact(parts);
        const days = parts.days;
        let note;
        if (days === 0) note = 'Less than a day left';
        else if (days === 1) note = '1 day left';
        else note = days + ' days left';
        if (subEl) subEl.textContent = note;
      }
    }
  }

  function setText(id, value) {
    const el = $(id);
    if (el) el.textContent = value;
  }

  function filterDeptOptions() {
    const q = searchQuery.trim().toLowerCase();
    const groups = deptSelect.querySelectorAll('optgroup');
    let firstVisibleValue = '';
    let visibleCount = 0;

    groups.forEach(group => {
      let groupHasVisible = false;
      const options = group.querySelectorAll('option');
      options.forEach(opt => {
        const dept = getDeptById(opt.value);
        const hay = (opt.textContent + ' ' + (dept ? dept.nameBn : '') + ' ' + (dept ? dept.group : '')).toLowerCase();
        const matchesSearch = !q || hay.indexOf(q) !== -1;
        const matchesGroup = activeGroup === 'all' || (dept && dept.group === activeGroup);
        const visible = matchesSearch && matchesGroup;
        opt.hidden = !visible;
        opt.disabled = !visible;
        if (visible) {
          groupHasVisible = true;
          visibleCount++;
          if (!firstVisibleValue) firstVisibleValue = opt.value;
        }
      });
      group.hidden = !groupHasVisible;
      group.style.display = groupHasVisible ? '' : 'none';
    });

    const currentOpt = deptSelect.options[deptSelect.selectedIndex];
    if (currentOpt && (currentOpt.hidden || currentOpt.disabled)) {
      if (firstVisibleValue) {
        deptSelect.value = firstVisibleValue;
        renderDepartment(firstVisibleValue);
      }
    }

    if (visibleCount === 0) {
      examList.innerHTML = '<div class="empty-state"><strong>No department found</strong>Try a different search or clear the group filter.</div>';
      const routineTitle = $('routineTitle');
      if (routineTitle) routineTitle.innerHTML = 'No results <span class="count-badge">0</span>';
      const routineSub = $('routineSub');
      if (routineSub) routineSub.textContent = 'No department matches your search/filter.';
    } else {
      const sel = getDeptById(deptSelect.value);
      if (sel && examList.querySelector('.empty-state')) {
        renderDepartment(sel.id);
      }
    }
  }

  function setupControls() {
    deptSelect.addEventListener('change', function () {
      const val = deptSelect.value;
      if (val) renderDepartment(val);
    });

    if (deptSearch) {
      deptSearch.addEventListener('input', function (e) {
        searchQuery = e.target.value || '';
        filterDeptOptions();
      });
    }

    const chips = document.querySelectorAll('.filter-chip[data-group]');
    chips.forEach(chip => {
      chip.addEventListener('click', function () {
        chips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        activeGroup = chip.getAttribute('data-group') || 'all';
        filterDeptOptions();
      });
    });

    if (pinBtn) {
      pinBtn.addEventListener('click', function () {
        const currentPinned = getPinnedDeptId();
        if (currentPinned === selectedDeptId) {
          setPinnedDeptId('');
          updatePinUI();
          showToast('Department unpinned.');
        } else {
          setPinnedDeptId(selectedDeptId);
          updatePinUI();
          const dept = getDeptById(selectedDeptId);
          showToast(dept.name + ' pinned. It will open by default next time.');
        }
      });
    }

    const shareBtn = $('shareBtn');
    if (shareBtn) {
      shareBtn.addEventListener('click', async function () {
        const dept = getDeptById(selectedDeptId);
        const url = currentShareUrl();
        try {
          await navigator.clipboard.writeText(url);
          showToast('Link copied for ' + dept.name + '.');
        } catch (e) {
          const ta = document.createElement('textarea');
          ta.value = url;
          ta.style.position = 'fixed';
          ta.style.left = '-9999px';
          document.body.appendChild(ta);
          ta.select();
          try {
            document.execCommand('copy');
            showToast('Link copied for ' + dept.name + '.');
          } catch (e2) {
            showToast('Could not copy link. You can copy it from the address bar.');
          }
          document.body.removeChild(ta);
        }
      });
    }
  }

  function getInitialDeptId() {
    // 1) If the URL path is already a per-department page, use that
    try {
      const path = window.location.pathname.replace(/\/+$/, '/');
      const prefix = routinePath.replace(/\/+$/, '/');
      if (path.startsWith(prefix) && path.length > prefix.length) {
        const rest = path.slice(prefix.length).replace(/\/$/, '');
        if (rest && !rest.includes('/')) {
          const match = getDeptById(rest);
          if (match && match.id === rest) return match.id;
        }
      }
    } catch (e) { /* ignore */ }

    // 2) URL query param ?dept= (backward compat / share links)
    try {
      const url = new URL(window.location.href);
      const fromQuery = url.searchParams.get('dept');
      if (fromQuery) {
        const match = getDeptById(fromQuery);
        if (match && match.id === fromQuery) return match.id;
      }
    } catch (e) { /* ignore */ }

    // 3) localStorage
    const pinned = getPinnedDeptId();
    if (pinned) {
      const match = getDeptById(pinned);
      if (match && match.id === pinned) return match.id;
    }

    // 4) server-rendered default
    return DEFAULT_DEPT;
  }

  function init() {
    setupControls();

    const initialDept = getInitialDeptId();
    selectedDeptId = initialDept;

    // If URL had ?dept=, normalize it
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('dept')) {
        if (isOnRoutinePath()) {
          url.searchParams.delete('dept');
          url.pathname = routinePath + encodeURIComponent(initialDept) + '/';
          window.history.replaceState({}, '', url.toString());
        } else {
          // On home (or other pages): keep ?dept= (it's the right mechanism here)
          url.searchParams.set('dept', initialDept);
          window.history.replaceState({}, '', url.toString());
        }
      }
    } catch (e) { /* ignore */ }

    renderDepartment(initialDept);
    updatePinUI();

    setInterval(tick, 1000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) tick();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
