(() => {
  const config = window.SITE_CONFIG || {};
  const courses = window.COURSES || [];

  const STORAGE = {
    watched: 'jinaeyoon_watched'
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const welcome = $('#welcome');
  const site = $('#site');
  const welcomeVideo = $('#welcomeVideo');
  const soundPrompt = $('#soundPrompt');
  const videoError = $('#videoError');
  const countdown = $('#countdown');
  const countdownNumber = $('#countdownNumber');
  const topbar = $('#topbar');

  /* -------------------- Progress (window.localStorage) -------------------- */
  function loadWatched() {
    try {
      const raw = window.localStorage.getItem(STORAGE.watched);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch { return new Set(); }
  }
  function saveWatched(set) {
    window.localStorage.setItem(STORAGE.watched, JSON.stringify(Array.from(set)));
  }
  let watched = loadWatched();
  function watchKey(courseId, lectureIndex) { return `${courseId}::${lectureIndex}`; }
  function isWatched(courseId, lectureIndex) { return watched.has(watchKey(courseId, lectureIndex)); }
  function setWatched(courseId, lectureIndex, val) {
    const k = watchKey(courseId, lectureIndex);
    if (val) watched.add(k); else watched.delete(k);
    saveWatched(watched);
  }
  function courseProgress(course) {
    const lectures = getLectures(course);
    const available = lectures.filter(l => !l.comingSoon && l.video);
    const done = available.filter((l) => isWatched(course.id, l._index)).length;
    return { total: available.length, done };
  }
  function totalWatchedCount() {
    let n = 0;
    courses.forEach(c => { n += courseProgress(c).done; });
    return n;
  }

  /* -------------------- Helpers -------------------- */
  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
  }
  function getLectures(course) {
    const list = Array.isArray(course.lectures) ? course.lectures : [];
    return list
      .map((lesson, index) => ({ ...lesson, _index: index, _order: Number.isFinite(Number(lesson.no)) ? Number(lesson.no) : index + 1 }))
      .sort((a, b) => a._order - b._order);
  }
  function availableLectureCount(course) {
    return getLectures(course).filter(l => !l.comingSoon && l.video).length;
  }
  function isCourseEmpty(course) {
    return availableLectureCount(course) === 0;
  }
  function kindLabel(kind) {
    return kind === 'practical' ? 'عملي' : kind === 'theory' ? 'نظري' : 'مواد عامة';
  }
  function kindClass(kind) {
    return kind === 'practical' ? 'is-practical' : kind === 'theory' ? 'is-theory' : 'is-general';
  }

  /* -------------------- Welcome -------------------- */
  const WELCOME_SECONDS = 12;
  let welcomeDone = false;
  let countdownTimer = null;
  let countdownStarted = false;
  let welcomeSafetyTimer = null;
  let welcomeSoundOn = false;
  let unlockingSound = false;

  function enterPlatform(opts) {
    if (welcomeDone) return;
    welcomeDone = true;
    clearInterval(countdownTimer);
    window.clearTimeout(welcomeSafetyTimer);
    try { welcomeVideo.pause(); } catch {}
    welcome.hidden = true;
    site.hidden = false;
    document.body.classList.remove('welcome-active');
    if (!opts || !opts.noHash) handleRoute();
    if (!opts || !opts.preserveScroll) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function welcomeSeconds() {
    const d = welcomeVideo.duration;
    if (!isFinite(d) || d <= 0) return WELCOME_SECONDS;
    return Math.max(8, Math.min(45, Math.round(d)));
  }

  function startCountdown() {
    if (countdownStarted || welcomeDone) return;
    countdownStarted = true;
    const total = welcomeSeconds();
    const endAt = Date.now() + total * 1000;
    countdownNumber.textContent = String(total);
    countdown.hidden = false;
    clearInterval(countdownTimer);
    window.clearTimeout(welcomeSafetyTimer);
    welcomeSafetyTimer = window.setTimeout(() => enterPlatform(), (total + 10) * 1000);
    countdownTimer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      countdownNumber.textContent = String(remaining);
      if (remaining === 0) enterPlatform();
    }, 200);
  }

  function restartCountdown() {
    clearInterval(countdownTimer);
    window.clearTimeout(welcomeSafetyTimer);
    countdownStarted = false;
    startCountdown();
  }

  function markWelcomeSound() {
    welcomeSoundOn = true;
    welcome.classList.add('sound-on');
    soundPrompt.hidden = true;
    document.removeEventListener('keydown', unlockWelcomeOnKey, true);
  }

  function showSoundGate() {
    if (welcomeSoundOn || welcomeDone) return;
    soundPrompt.hidden = false;
  }

  function welcomeSoundFailed() {
    showSoundGate();
    const label = soundPrompt.querySelector('.sound-text');
    if (label) label.textContent = 'المتصفح منع الصوت — دوس مرة ثانية.';
  }

  // 1) Always start MUTED: allowed on every phone (iOS + Android + in-app browsers).
  async function tryWelcomePlayback() {
    welcomeVideo.volume = 1;
    welcomeVideo.muted = true;
    try {
      await welcomeVideo.play();
    } catch {
      // Autoplay fully blocked (low-power mode / in-app browser): one tap starts it.
      showSoundGate();
      startCountdown();
      return false;
    }
    // 2) Then try to switch sound on without a gesture.
    tryUnmuteAuto();
    return true;
  }

  // Sound without a tap: works on desktop and on Android after first visit.
  async function tryUnmuteAuto() {
    if (welcomeDone || welcomeSoundOn || welcome.hidden) return;
    welcomeVideo.volume = 1;
    welcomeVideo.muted = false;
    try {
      await welcomeVideo.play();
      markWelcomeSound();
    } catch {
      welcomeVideo.muted = true;
      if (welcomeVideo.paused) welcomeVideo.play().catch(() => {});
      showSoundGate();
    }
  }

  // 3) First tap / click / key anywhere: play from the start WITH sound.
  async function unlockWelcomeSound() {
    if (welcome.hidden || welcomeSoundOn || unlockingSound) return;
    unlockingSound = true;
    try {
      welcomeVideo.muted = false;
      welcomeVideo.volume = 1;
      try { welcomeVideo.currentTime = 0; } catch {}
      await welcomeVideo.play();
      markWelcomeSound();
      soundPrompt.hidden = true;
      restartCountdown();
    } catch {
      welcomeSoundFailed();
    } finally {
      unlockingSound = false;
    }
  }

  function unlockWelcomeOnKey() { unlockWelcomeSound(); }

  function initWelcome() {
    document.body.classList.add('welcome-active');

    welcomeVideo.addEventListener('playing', startCountdown, { once: true });
    welcomeVideo.addEventListener('loadeddata', startCountdown, { once: true });
    welcomeVideo.addEventListener('ended', () => enterPlatform());
    welcomeVideo.addEventListener('error', () => { startCountdown(); });
    setTimeout(startCountdown, 2500);

    $('#retryWelcome').addEventListener('click', () => {
      videoError.hidden = true;
      tryWelcomePlayback();
    });
    welcome.addEventListener('contextmenu', e => e.preventDefault());

    welcome.addEventListener('pointerdown', unlockWelcomeSound);
    welcome.addEventListener('touchend', unlockWelcomeSound, { passive: true });
    welcome.addEventListener('click', unlockWelcomeSound);
    document.addEventListener('keydown', unlockWelcomeOnKey, true);
    soundPrompt.addEventListener('click', unlockWelcomeSound);
    // Returning from background / refocus: resume playback and try to unmute again.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden || welcome.hidden) return;
      if (!welcomeSoundOn) tryUnmuteAuto();
      if (welcomeVideo.paused && !welcomeDone) welcomeVideo.play().catch(() => {});
    });
    window.addEventListener('focus', () => { if (!welcome.hidden) tryUnmuteAuto(); });
    window.addEventListener('pageshow', () => { if (!welcome.hidden) tryUnmuteAuto(); });

    tryWelcomePlayback();
    [600, 1500, 3000].forEach(delay => window.setTimeout(tryUnmuteAuto, delay));
    // If the browser silently blocked playback, nudge again and show the tap gate.
    [900, 2200].forEach(delay => window.setTimeout(() => {
      if (welcomeDone || welcome.hidden) return;
      if (welcomeVideo.paused) {
        showSoundGate();
        welcomeVideo.play().catch(() => {});
      }
    }, delay));
  }

  /* -------------------- Video loading UI -------------------- */
  const lessonPlayer = $('#lessonVideo');
  const playerLoading = $('#playerLoading');
  const playerError = $('#playerError');
  const playerProgress = $('#playerProgress');
  const playerProgressBar = $('#playerProgressBar');
  const playerRemaining = $('#playerRemaining');
  const playerStatus = $('#playerStatus');
  const playerWrap = $('#playerWrap');
  const placeholder = $('#playerPlaceholder');

  const MIN_LOAD_MS = 700;
  let loadShown = 0;
  let loadTarget = 0;
  let loadReady = false;
  let loadFrame = null;
  let loadLast = 0;

  function bufferedPercent(video) {
    if (!Number.isFinite(video.duration) || video.duration <= 0 || !video.buffered.length) return 0;
    let end = 0;
    for (let i = 0; i < video.buffered.length; i++) end = Math.max(end, video.buffered.end(i));
    return Math.min(99, Math.round((end / video.duration) * 100));
  }
  function renderLoad(pct) {
    loadShown = pct;
    playerProgress.textContent = pct + '%';
    playerRemaining.textContent = 'المتبقي ' + (100 - pct) + '%';
    playerStatus.textContent = pct <= 0 ? 'جاري الاتصال بالخادم…' : pct >= 100 ? 'جاهز، يبدأ الشرح…' : 'جاري تحميل المحاضرة…';
    playerProgressBar.style.width = pct + '%';
  }
  function tickLoad() {
    const now = Date.now();
    const step = Math.min(100, ((now - loadLast) / MIN_LOAD_MS) * 100);
    loadLast = now;
    const next = Math.min(loadTarget, loadShown + step);
    renderLoad(Math.round(next));
    if (next >= 100 && loadReady) { playerLoading.hidden = true; loadFrame = null; return; }
    loadFrame = requestAnimationFrame(tickLoad);
  }
  function startLoad(reset) {
    if (reset) loadShown = 0;
    loadReady = false;
    loadTarget = Math.max(loadShown, bufferedPercent(lessonPlayer));
    loadLast = Date.now();
    renderLoad(loadShown);
    playerLoading.hidden = false;
    if (loadFrame) cancelAnimationFrame(loadFrame);
    loadFrame = requestAnimationFrame(tickLoad);
  }
  function markLoadReady() { loadReady = true; loadTarget = 100; }
  function updateVideoProgress(video) { if (video === lessonPlayer) loadTarget = Math.max(loadTarget, bufferedPercent(video)); }
  ['progress', 'loadedmetadata', 'loadeddata', 'durationchange', 'timeupdate'].forEach(evt => {
    lessonPlayer.addEventListener(evt, () => updateVideoProgress(lessonPlayer));
  });
  lessonPlayer.addEventListener('canplay', markLoadReady);
  lessonPlayer.addEventListener('playing', () => { markLoadReady(); setTimeout(() => { if (!lessonPlayer.paused) playerLoading.hidden = true; }, 4000); });
  lessonPlayer.addEventListener('waiting', () => {
    if (playerLoading.hidden) {
      loadReady = false; loadTarget = Math.max(loadShown, bufferedPercent(lessonPlayer)); loadLast = Date.now();
      renderLoad(loadShown); playerLoading.hidden = false; if (!loadFrame) loadFrame = requestAnimationFrame(tickLoad);
    }
  });
  lessonPlayer.addEventListener('error', () => {
    if (loadFrame) cancelAnimationFrame(loadFrame);
    loadFrame = null; playerLoading.hidden = true; playerError.hidden = false;
  });
  $('#retryLesson').addEventListener('click', () => {
    playerError.hidden = true; lessonPlayer.load(); startLoad(true); lessonPlayer.play().catch(() => {});
  });

  /* -------------------- Courses / Viewer -------------------- */
  const grid = $('#courseGrid');
  const noResults = $('#noResults');
  const search = $('#courseSearch');
  const viewer = $('#courseViewer');
  const lessonListEl = $('#lessonList');
  const lessonCountEl = $('#lessonCount');
  const viewerTitle = $('#viewerTitle');
  const viewerDescription = $('#viewerDescription');
  const nowPlayingTitle = $('#nowPlayingTitle');
  const prevBtn = $('#prevLesson');
  const nextBtn = $('#nextLesson');
  const markBtn = $('#markWatched');
  const pdfLink = $('#lessonPdfLink');
  const bookLink = $('#courseBookLink');
  const bookLabel = $('#courseBookLabel');

  let activeFilter = 'all';
  let currentCourseId = null;
  let currentLectureIndex = -1; // index in sorted lectures array

  function getCourse(id) { return courses.find(c => c.id === id) || null; }

  function updateStats() {
    const totalCourses = courses.length;
    const totalLectures = courses.reduce((n, c) => n + availableLectureCount(c), 0);
    $('#statCourses').textContent = String(totalCourses);
    $('#statLectures').textContent = String(totalLectures);
    $('#statWatched').textContent = String(totalWatchedCount());
  }

  function courseCardHTML(course) {
    const lectures = getLectures(course);
    const available = lectures.filter(l => !l.comingSoon && l.video).length;
    const prog = courseProgress(course);
    const empty = available === 0;
    const pct = prog.total ? Math.round((prog.done / prog.total) * 100) : 0;
    const countLabel = empty ? 'قريباً' : (available + ' محاضرة');
    const statusBadge = empty
      ? '<span class="badge badge-soon">قريباً</span>'
      : '<span class="badge badge-available">متاح</span>';
    const progressText = prog.total ? `شاهدت ${prog.done} من ${prog.total}` : 'لا توجد محاضرات بعد';
    return `
      <button class="course-card ${empty ? 'is-empty' : ''} ${kindClass(course.kind)}" type="button" data-course="${escapeHTML(course.id)}" data-kind="${escapeHTML(course.kind)}" aria-label="فتح مادة ${escapeHTML(course.title)}">
        <span class="card-top">
          <span class="card-icon-box" aria-hidden="true"><span class="course-icon">${escapeHTML(course.icon || '📘')}</span></span>
          <span class="card-badges">
            <span class="badge ${kindClass(course.kind)}">${kindLabel(course.kind)}</span>
            ${statusBadge}
          </span>
        </span>
        <h3 class="card-title">${escapeHTML(course.title)}</h3>
        <p class="card-desc">${escapeHTML(course.description || '')}</p>
        <div class="card-progress">
          <div class="card-progress-row"><span>${progressText}</span><span class="card-count">${escapeHTML(countLabel)}</span></div>
          <div class="progress-track" aria-hidden="true"><div class="progress-bar" style="width:${pct}%"></div></div>
        </div>
        <span class="card-foot">
          <span class="card-cta">دخول للمادة <span aria-hidden="true">←</span></span>
          <span class="card-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 17 17 7M7 7h10v10"/></svg></span>
        </span>
      </button>`;
  }

  function renderCourses() {
    const q = search.value.trim().toLocaleLowerCase('ar');
    const filtered = courses.filter(course => {
      const kindMatch = activeFilter === 'all' || course.kind === activeFilter;
      const hay = (course.title + ' ' + (course.description || '')).toLocaleLowerCase('ar');
      const textMatch = !q || hay.includes(q);
      return kindMatch && textMatch;
    });
    // sort: courses with available lectures first, then coming soon/empty
    const sorted = filtered.slice().sort((a, b) => {
      const ae = isCourseEmpty(a) ? 1 : 0;
      const be = isCourseEmpty(b) ? 1 : 0;
      if (ae !== be) return ae - be;
      return 0;
    });
    grid.innerHTML = sorted.map(courseCardHTML).join('');
    noResults.hidden = sorted.length > 0;
    $$('[data-course]', grid).forEach(btn => btn.addEventListener('click', () => openCourse(btn.dataset.course, { pushHash: true })));
    updateStats();
  }

  function renderLatest() {
    const box = $('#latestList');
    const items = [];
    courses.forEach(course => {
      getLectures(course).forEach(l => {
        if (!l.comingSoon && l.video) items.push({ course, lesson: l });
      });
    });
    // show last 3 (by appearance in data, reversed) as "recent"
    const latest = items.slice(-3).reverse();
    if (!latest.length) { box.innerHTML = '<p class="latest-empty">سيتم إضافة المحاضرات قريباً.</p>'; return; }
    box.innerHTML = latest.map(({ course, lesson }) => `
      <button class="latest-item" type="button" data-open-course="${escapeHTML(course.id)}" data-open-lesson="${lesson._index}">
        <span class="latest-icon" aria-hidden="true">${escapeHTML(course.icon || '📘')}</span>
        <span class="latest-text">
          <strong>${escapeHTML(course.title)}</strong>
          <small>${escapeHTML(lesson.title)}</small>
        </span>
        <span class="latest-play" aria-hidden="true">←</span>
      </button>`).join('');
    $$('[data-open-course]', box).forEach(btn => btn.addEventListener('click', () => {
      openCourse(btn.dataset.openCourse, { pushHash: true, lessonIndex: Number(btn.dataset.openLesson) });
    }));
  }

  function updateViewerProgress(course) {
    const prog = courseProgress(course);
    $('#courseProgressLabel').textContent = `${prog.done} / ${prog.total}`;
    const pct = prog.total ? Math.round((prog.done / prog.total) * 100) : 0;
    $('#courseProgressBar').style.width = pct + '%';
  }

  function setNowPlaying(course, lesson) {
    nowPlayingTitle.textContent = lesson ? lesson.title : 'لم يتم اختيار محاضرة';
    // pdf
    if (lesson && lesson.pdf) { pdfLink.href = lesson.pdf; pdfLink.hidden = false; }
    else { pdfLink.hidden = true; pdfLink.removeAttribute('href'); }
    // nav
    const lectures = getLectures(course);
    const playable = lectures.map((l, i) => ({ l, i })).filter(x => !x.l.comingSoon && x.l.video);
    const pos = playable.findIndex(x => x.i === currentLectureIndex);
    prevBtn.disabled = pos <= 0;
    nextBtn.disabled = pos === -1 || pos >= playable.length - 1;
    prevBtn.onclick = () => { if (pos > 0) selectLecture(playable[pos - 1].i, true); };
    nextBtn.onclick = () => { if (pos >= 0 && pos < playable.length - 1) selectLecture(playable[pos + 1].i, true); };
    const canWatch = !!(lesson && !lesson.comingSoon && lesson.video);
    markBtn.disabled = !canWatch;
    const done = canWatch && isWatched(course.id, lesson._index);
    markBtn.classList.toggle('is-done', !!done);
    markBtn.innerHTML = done
      ? '<span aria-hidden="true">✓</span> تمت المشاهدة'
      : '<span aria-hidden="true">○</span> علّم كمشاهدة';
  }

  function selectLecture(lectureIndex, autoplay) {
    const course = getCourse(currentCourseId);
    if (!course) return;
    const lectures = getLectures(course);
    const lesson = lectures[lectureIndex];
    if (!lesson) return;
    if (lesson.comingSoon || !lesson.video) {
      // just highlight
      currentLectureIndex = lectureIndex;
      $$('.lesson-button', lessonListEl).forEach((b, i) => b.classList.toggle('active', i === lectureIndex));
      setNowPlaying(course, lesson);
      placeholder.hidden = false;
      playerWrap.classList.remove('playing');
      $('#playerPlaceholderTitle').textContent = 'هذه المحاضرة قيد التجهيز';
      $('#playerPlaceholderText').textContent = 'ستتوفر قريباً إن شاء الله.';
      return;
    }
    currentLectureIndex = lectureIndex;
    $$('.lesson-button', lessonListEl).forEach((b, i) => b.classList.toggle('active', i === lectureIndex));
    // load video
    playerError.hidden = true;
    lessonPlayer.pause();
    lessonPlayer.src = lesson.video;
    lessonPlayer.load();
    playerWrap.classList.add('playing');
    placeholder.hidden = true;
    startLoad(true);
    setNowPlaying(course, lesson);
    if (autoplay) lessonPlayer.play().catch(() => {});
    // update hash (keep course, add lesson)
    setCourseHash(course.id, lesson._index, true);
  }

  function markCurrentWatched() {
    const course = getCourse(currentCourseId);
    if (!course || currentLectureIndex < 0) return;
    const lectures = getLectures(course);
    const lesson = lectures[currentLectureIndex];
    if (!lesson || lesson.comingSoon || !lesson.video) return;
    const now = !isWatched(course.id, lesson._index);
    setWatched(course.id, lesson._index, now);
    // update UI
    const btn = $(`.lesson-button[data-lecture-index="${currentLectureIndex}"]`, lessonListEl);
    if (btn) btn.classList.toggle('is-watched', now);
    setNowPlaying(course, lesson);
    updateViewerProgress(course);
    renderCourses(); // refresh progress bars on cards
    // keep viewer header stats
    updateStats();
  }

  function openCourse(id, opts) {
    const course = getCourse(id);
    if (!course) return;
    currentCourseId = id;
    viewer.hidden = false;
    viewerTitle.textContent = course.title;
    viewerDescription.textContent = course.description || '';
    // book link
    if (course.book) { bookLink.href = course.book; bookLabel.textContent = course.bookLabel || 'كتاب المادة (PDF)'; bookLink.hidden = false; }
    else { bookLink.hidden = true; bookLink.removeAttribute('href'); }

    const lectures = getLectures(course);
    lessonCountEl.textContent = String(lectures.filter(l => !l.comingSoon && l.video).length || lectures.length);

    // reset player
    lessonPlayer.pause();
    lessonPlayer.removeAttribute('src');
    lessonPlayer.load();
    playerWrap.classList.remove('playing');
    placeholder.hidden = false;
    $('#playerPlaceholderTitle').textContent = 'اختر محاضرة من القائمة';
    $('#playerPlaceholderText').textContent = lectures.some(l => !l.comingSoon && l.video) ? 'المحاضرة راح تشتغل هنا مباشرة.' : 'لا توجد محاضرات متاحة حالياً لهذه المادة.';
    playerError.hidden = true;
    if (loadFrame) cancelAnimationFrame(loadFrame);
    loadFrame = null;
    playerLoading.hidden = true;
    currentLectureIndex = -1;
    pdfLink.hidden = true;

    if (!lectures.length) {
      lessonListEl.innerHTML = '<div class="empty-lessons">ماكو محاضرات بهالمادة حالياً. <span class="empty-soon">قريباً إن شاء الله.</span></div>';
    } else {
      lessonListEl.innerHTML = lectures.map((lesson, i) => {
        const playable = !lesson.comingSoon && lesson.video;
        const watchedCls = isWatched(course.id, lesson._index) ? ' is-watched' : '';
        const soonCls = !playable ? ' is-soon' : '';
        const meta = lesson.comingSoon ? '<span class="badge badge-soon">قريباً</span>' : (lesson.duration ? `<span class="duration-pill">${escapeHTML(lesson.duration)}</span>` : '<span class="duration-pill">فيديو</span>');
        const num = lesson.no != null ? `<span class="lesson-no">${escapeHTML(String(lesson.no))}</span>` : '';
        const icon = playable ? '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5L8 5.5Z"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="7"/><path d="M12 9v4l2.5 1.5"/></svg>';
        return `
          <button class="lesson-button${watchedCls}${soonCls}" type="button" data-lecture-index="${i}" aria-label="${escapeHTML(lesson.title || 'محاضرة')}">
            <span class="lesson-play" aria-hidden="true">${icon}</span>
            <span class="lesson-main">
              <span class="lesson-name">${num}${escapeHTML(lesson.title || `محاضرة ${i + 1}`)}</span>
              <span class="lesson-meta">${meta}${isWatched(course.id, lesson._index) ? '<span class="watched-mark" aria-label="تمت المشاهدة">✓ شوهدت</span>' : ''}</span>
            </span>
          </button>`;
      }).join('');
      $$('.lesson-button', lessonListEl).forEach(btn => btn.addEventListener('click', () => {
        selectLecture(Number(btn.dataset.lectureIndex), true);
      }));
    }

    updateViewerProgress(course);
    setNowPlaying(course, null);
    renderCourses();
    updateStats();

    // open specific lesson if requested, otherwise show list and let user choose
    if (opts && opts.lessonIndex != null) {
      const idx = lectures.findIndex(l => l._index === Number(opts.lessonIndex));
      if (idx >= 0) selectLecture(idx, !!opts.autoplay);
    } else {
      $$('.lesson-button', lessonListEl).forEach(b => b.classList.remove('active'));
      currentLectureIndex = -1;
      setNowPlaying(course, null);
      lessonPlayer.pause();
      lessonPlayer.removeAttribute('src');
      lessonPlayer.load();
      playerWrap.classList.remove('playing');
      placeholder.hidden = false;
      $('#playerPlaceholderTitle').textContent = 'اختر محاضرة من القائمة';
      $('#playerPlaceholderText').textContent = lectures.some(l => !l.comingSoon && l.video) ? 'اضغط على المحاضرة من القائمة حتى تشتغل هنا.' : 'لا توجد محاضرات متاحة حالياً لهذه المادة.';
      pdfLink.hidden = true;
      markBtn.disabled = true;
      prevBtn.disabled = true;
      nextBtn.disabled = true;
    }

    if (opts && opts.pushHash) setCourseHash(course.id, null, true);
    // scroll to lesson list (especially on mobile) so user can pick
    requestAnimationFrame(() => {
      const isMobile = window.matchMedia('(max-width: 980px)').matches;
      const target = isMobile ? (document.querySelector('.lesson-list-wrap') || viewer) : viewer;
      const top = target.getBoundingClientRect().top + window.scrollY - (topbar.offsetHeight + 16);
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    });
  }

  function closeViewer(pushHash) {
    lessonPlayer.pause();
    if (loadFrame) cancelAnimationFrame(loadFrame);
    loadFrame = null;
    playerLoading.hidden = true;
    playerError.hidden = true;
    viewer.hidden = true;
    currentCourseId = null;
    currentLectureIndex = -1;
    if (pushHash) {
      window.history.pushState(null, '', '#courses');
    }
  }

  /* -------------------- Hash routing (#course=id) -------------------- */
  function setCourseHash(courseId, lessonIndex, replace) {
    const hash = '#course=' + encodeURIComponent(courseId);
    const url = window.location.pathname + window.location.search + hash;
    if (replace) window.history.replaceState(null, '', url);
    else window.history.pushState(null, '', url);
  }
  function parseCourseHash() {
    const m = window.location.hash.match(/^#course=([^&]+)/);
    return m ? decodeURIComponent(m[1]) : null;
  }
  function handleRoute() {
    const id = parseCourseHash();
    if (id && getCourse(id)) {
      if (currentCourseId !== id) openCourse(id, { pushHash: false });
    } else {
      if (currentCourseId) closeViewer(false);
    }
  }
  window.addEventListener('hashchange', () => { if (!welcomeDone) return; handleRoute(); });

  /* -------------------- Filters / search -------------------- */
  function initFilters() {
    $$('.filter').forEach(btn => btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter || 'all';
      $$('.filter').forEach(b => {
        const sel = b === btn;
        b.classList.toggle('active', sel);
        b.setAttribute('aria-pressed', String(sel));
      });
      renderCourses();
    }));
    search.addEventListener('input', renderCourses);
  }

  /* -------------------- Contact / footer -------------------- */
  function bindContact() {
    const raw = String(config.developerTelegram || '').trim();
    const name = String(config.developerName || 'مطور المنصة').trim();
    const credit = $('#developerCredit');
    if (credit) credit.textContent = name || 'مطور المنصة';
    const links = ['#developerContact', '#footerContact', '#footerReport'];
    links.forEach(sel => {
      const link = $(sel);
      if (!link) return;
      if (raw) {
        link.href = raw.startsWith('http') ? raw : `https://t.me/${raw.replace(/^@/, '')}`;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.classList.remove('is-disabled');
        link.removeAttribute('aria-disabled');
      } else {
        link.href = '#contact';
        link.classList.add('is-disabled');
        link.setAttribute('aria-disabled', 'true');
        link.title = 'أضف رابط التواصل في config.js';
        link.addEventListener('click', e => {
          e.preventDefault();
          window.alert('رابط تليگرام المطور ينضاف من ملف config.js قبل النشر.');
        });
      }
    });
  }

  /* -------------------- Topbar / misc -------------------- */
  function initTopbar() {
    const update = () => topbar.classList.toggle('scrolled', window.scrollY > 20);
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  function initViewerControls() {
    $('#closeViewer').addEventListener('click', () => closeViewer(true));
    markBtn.addEventListener('click', markCurrentWatched);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !viewer.hidden) closeViewer(true);
    });
  }

  /* -------------------- Init -------------------- */
  function init() {
    $('#year').textContent = String(new Date().getFullYear());
    initTopbar();
    bindContact();
    initFilters();
    initViewerControls();
    renderLatest();
    renderCourses();
    updateStats();
    initWelcome();
    // if welcome was already seen, handle route now (initWelcome calls enterPlatform which calls handleRoute)
    // but also handle case where site was shown immediately
    if (welcomeDone) handleRoute();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
