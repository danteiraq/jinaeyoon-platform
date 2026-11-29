(() => {
  const config = window.SITE_CONFIG || {};
  const courses = window.COURSES || [];
  const welcome = document.querySelector('#welcome');
  const site = document.querySelector('#site');
  const welcomeVideo = document.querySelector('#welcomeVideo');
  const soundPrompt = document.querySelector('#soundPrompt');
  const videoError = document.querySelector('#videoError');
  const countdown = document.querySelector('#countdown');

  const WELCOME_SECONDS = 12;
  let welcomeDone = false;
  let countdownTimer = null;
  let countdownStarted = false;

  function enterPlatform() {
    if (welcomeDone) return;
    welcomeDone = true;
    clearInterval(countdownTimer);
    welcomeVideo.pause();
    welcome.hidden = true;
    site.hidden = false;
    document.body.style.overflow = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    startVisitorCounter();
  }

  // العدّاد يبدأ مع أول إطار فعلي حتى ما ينقطع الفيديو قبل نهايته.
  function startCountdown() {
    if (countdownStarted || welcomeDone) return;
    countdownStarted = true;
    const endAt = Date.now() + WELCOME_SECONDS * 1000;
    const number = document.querySelector('#countdownNumber');
    number.textContent = String(WELCOME_SECONDS);
    countdown.hidden = false;
    countdownTimer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      number.textContent = String(remaining);
      if (remaining === 0) enterPlatform();
    }, 200);
  }
  welcomeVideo.addEventListener('playing', startCountdown, { once: true });
  welcomeVideo.addEventListener('loadeddata', startCountdown, { once: true });
  setTimeout(startCountdown, 2000);
  setTimeout(enterPlatform, (WELCOME_SECONDS + 5) * 1000);

  welcomeVideo.addEventListener('ended', enterPlatform);
  welcomeVideo.addEventListener('error', () => { videoError.hidden = false; });
  document.querySelector('#retryWelcome').addEventListener('click', () => {
    videoError.hidden = true;
    welcomeVideo.currentTime = 0;
    welcomeVideo.load();
    welcomeVideo.muted = true;
    welcomeVideo.volume = 1;
    welcomeVideo.play().then(() => { soundPrompt.hidden = false; }).catch(() => { videoError.hidden = false; });
  });
  welcome.addEventListener('contextmenu', event => event.preventDefault());
  document.addEventListener('keydown', event => {
    if (welcome.hidden || !['ArrowRight', 'End', 'PageDown', ' '].includes(event.key)) return;
    event.preventDefault();
    if (welcomeVideo.paused && !welcomeVideo.ended) welcomeVideo.play().catch(() => {});
  });
  document.querySelector('#playWelcome').addEventListener('click', async () => {
    welcomeVideo.muted = false;
    welcomeVideo.volume = 1;
    try {
      await welcomeVideo.play();
      soundPrompt.hidden = true;
    } catch (_) {
      soundPrompt.querySelector('span').textContent = 'ما تفعل الصوت؛ تحقق من صوت الجهاز والمتصفح.';
    }
  });
  // نبدأ صامتاً مباشرة حتى ما يوقف المتصفح التشغيل ثم يعيده (هذا كان يسبب القطع).
  (async () => {
    welcomeVideo.muted = true;
    welcomeVideo.volume = 1;
    try {
      await welcomeVideo.play();
      soundPrompt.hidden = false;
    } catch (_) {
      videoError.hidden = false;
    }
  })();

  const playerLoading = document.querySelector('#playerLoading');
  const playerError = document.querySelector('#playerError');
  const playerProgress = document.querySelector('#playerProgress');
  const playerProgressBar = document.querySelector('#playerProgressBar');
  const welcomeProgress = document.querySelector('#welcomeProgress');
  const lessonPlayer = document.querySelector('#lessonVideo');

  const playerRemaining = document.querySelector('#playerRemaining');
  const playerStatus = document.querySelector('#playerStatus');
  const MIN_LOAD_MS = 700;
  let loadShown = 0;
  let loadTarget = 0;
  let loadReady = false;
  let loadFrame = null;
  let loadLast = 0;

  function bufferedPercent(video) {
    if (!Number.isFinite(video.duration) || video.duration <= 0 || !video.buffered.length) return 0;
    return Math.min(99, Math.round(video.buffered.end(video.buffered.length - 1) / video.duration * 100));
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
    const step = Math.min(100, (now - loadLast) / MIN_LOAD_MS * 100);
    loadLast = now;
    const next = Math.min(loadTarget, loadShown + step);
    renderLoad(Math.round(next));
    if (next >= 100 && loadReady) {
      playerLoading.hidden = true;
      loadFrame = null;
      return;
    }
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

  function updateVideoProgress(video, percentEl, barEl) {
    if (!percentEl) return;
    if (video === lessonPlayer) {
      loadTarget = Math.max(loadTarget, bufferedPercent(video));
    } else {
      const pct = video.readyState >= 2 ? 100 : bufferedPercent(video);
      percentEl.textContent = pct + '%';
      if (barEl) barEl.style.width = pct + '%';
    }
  }
  ['progress', 'loadedmetadata', 'loadeddata', 'durationchange', 'timeupdate'].forEach(evt => {
    lessonPlayer.addEventListener(evt, () => updateVideoProgress(lessonPlayer, playerProgress, playerProgressBar));
    welcomeVideo.addEventListener(evt, () => updateVideoProgress(welcomeVideo, welcomeProgress));
  });

  const markLoadReady = () => { loadReady = true; loadTarget = 100; };
  lessonPlayer.addEventListener('canplay', markLoadReady);
  lessonPlayer.addEventListener('playing', () => {
    markLoadReady();
    setTimeout(() => { if (!lessonPlayer.paused) playerLoading.hidden = true; }, 4000);
  });
  lessonPlayer.addEventListener('waiting', () => {
    if (playerLoading.hidden) {
      loadReady = false;
      loadTarget = Math.max(loadShown, bufferedPercent(lessonPlayer));
      loadLast = Date.now();
      renderLoad(loadShown);
      playerLoading.hidden = false;
      if (!loadFrame) loadFrame = requestAnimationFrame(tickLoad);
    }
  });
  lessonPlayer.addEventListener('error', () => {
    if (loadFrame) cancelAnimationFrame(loadFrame);
    loadFrame = null;
    playerLoading.hidden = true;
    playerError.hidden = false;
  });
  document.querySelector('#retryLesson').addEventListener('click', () => {
    playerError.hidden = true;
    lessonPlayer.load();
    startLoad(true);
    lessonPlayer.play().catch(() => {});
  });

  const grid = document.querySelector('#courseGrid');
  const noResults = document.querySelector('#noResults');
  const search = document.querySelector('#courseSearch');
  let activeFilter = 'all';

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    }[char]));
  }

  function renderCourses() {
    const q = search.value.trim().toLocaleLowerCase('ar');
    const found = courses.filter(course => {
      const kindMatch = activeFilter === 'all' || course.kind === activeFilter;
      const textMatch = (course.title + ' ' + course.description).toLocaleLowerCase('ar').includes(q);
      return kindMatch && textMatch;
    });
    grid.innerHTML = found.map(course => {
      const total = Array.isArray(course.lectures) ? course.lectures.length : 0;
      const label = course.kind === 'practical' ? 'عملي' : course.kind === 'theory' ? 'نظري' : 'مادة عامة';
      return `
      <button class="course-card" type="button" data-course="${escapeHTML(course.id)}" data-kind="${escapeHTML(course.kind)}">
        <span class="card-top"><span class="card-icon-box"><span class="course-icon">${escapeHTML(course.icon)}</span></span><span class="course-type">${label}</span></span>
        <h3>${escapeHTML(course.title)}</h3><p>${escapeHTML(course.description)}</p>
        <span class="card-foot"><span class="card-count">${total ? `${total} محاضرة` : 'لا محاضرات'}</span><span class="card-arrow" aria-hidden="true">↙</span></span>
      </button>`;
    }).join('');
    noResults.hidden = found.length > 0;
    grid.querySelectorAll('[data-course]').forEach(button => button.addEventListener('click', () => openCourse(button.dataset.course)));
  }

  function openCourse(id) {
    const course = courses.find(item => item.id === id);
    if (!course) return;
    const viewer = document.querySelector('#courseViewer');
    document.querySelector('#viewerTitle').textContent = course.title;
    document.querySelector('#viewerDescription').textContent = course.description;
    const lessonList = document.querySelector('#lessonList');
    const lessonCount = document.querySelector('#lessonCount');
    const player = document.querySelector('#lessonVideo');
    const playerWrap = document.querySelector('#playerWrap');
    const placeholder = document.querySelector('#playerPlaceholder');
    const lectures = (Array.isArray(course.lectures) ? course.lectures : [])
      .map((lesson, index) => ({ ...lesson, _order: Number.isFinite(Number(lesson.no)) ? Number(lesson.no) : index + 1 }))
      .sort((a, b) => a._order - b._order);
    lessonCount.textContent = lectures.length;
    player.pause();
    player.removeAttribute('src');
    player.load();
    playerWrap.classList.remove('playing');
    placeholder.hidden = false;
    if (!lectures.length) {
      lessonList.innerHTML = '<div class="empty-lessons">ماكو محاضرات بهالمادة حالياً.</div>';
    } else {
      lessonList.innerHTML = lectures.map((lesson, index) => `
        <button class="lesson-button" type="button" data-lesson="${index}">
          <span class="lesson-play">▶</span><span><span class="lesson-name">${lesson.no != null ? `<span class="lesson-no">${escapeHTML(String(lesson.no))}</span> ` : ''}${escapeHTML(lesson.title || `محاضرة ${index + 1}`)}</span><span class="lesson-meta"><span class="duration-pill">${escapeHTML(lesson.duration || 'فيديو')}</span></span></span>
        </button>`).join('');
      lessonList.querySelectorAll('[data-lesson]').forEach(button => button.addEventListener('click', () => {
        const lesson = lectures[Number(button.dataset.lesson)];
        player.src = lesson.video;
        player.load();
        playerWrap.classList.add('playing');
        placeholder.hidden = true;
        playerError.hidden = true;
        startLoad(true);
        lessonList.querySelectorAll('.lesson-button').forEach(item => item.classList.toggle('active', item === button));
        player.play().catch(() => {});
      }));
    }
    viewer.hidden = false;
    viewer.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  document.querySelectorAll('.filter').forEach(button => button.addEventListener('click', () => {
    activeFilter = button.dataset.filter;
    document.querySelectorAll('.filter').forEach(item => {
      const selected = item === button;
      item.classList.toggle('active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    renderCourses();
  }));
  search.addEventListener('input', renderCourses);
  document.querySelector('#closeViewer').addEventListener('click', () => {
    document.querySelector('#lessonVideo').pause();
    if (loadFrame) cancelAnimationFrame(loadFrame);
    loadFrame = null;
    playerLoading.hidden = true;
    playerError.hidden = true;
    document.querySelector('#courseViewer').hidden = true;
  });

  function bindContact() {
    const raw = String(config.developerTelegram || '').trim();
    const name = String(config.developerName || 'مطور المنصة').trim();
    document.querySelector('#developerCredit').textContent = name || 'مطور المنصة';
    document.querySelectorAll('#developerContact,#footerContact').forEach(link => {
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
        link.title = 'أضف يوزر المطور في config.js قبل النشر';
        link.addEventListener('click', event => {
          event.preventDefault();
          alert('رابط تليگرام المطور ينضاف من ملف config.js قبل النشر.');
        });
      }
    });
  }

  function startVisitorCounter() {
    const code = String(config.goatCounterCode || '').trim();
    const display = document.querySelector('#visitorCount');
    if (!code) {
      display.textContent = '—';
      document.querySelector('#visitorLabel').textContent = 'العداد يتفعل بعد ربطه';
      return;
    }
    const script = document.createElement('script');
    script.async = true;
    script.dataset.goatcounter = `https://${code}.goatcounter.com/count`;
    script.src = 'https://gc.zgo.at/count.js';
    script.onload = () => {
      let attempts = 0;
      const timer = setInterval(() => {
        attempts++;
        if (window.goatcounter && window.goatcounter.visit_count) {
          clearInterval(timer);
          window.goatcounter.visit_count({ append: '#visitorCount', path: 'TOTAL', no_branding: true, attr: { class: 'visitor-widget' } });
          document.querySelector('#visitorLabel').textContent = 'إجمالي زيارات المنصة';
        } else if (attempts > 50) clearInterval(timer);
      }, 100);
    };
    script.onerror = () => { document.querySelector('#visitorLabel').textContent = 'تعذر تحميل العداد'; };
    document.head.appendChild(script);
  }

  const topbar = document.querySelector('.topbar');
  const updateTopbar = () => topbar.classList.toggle('scrolled', window.scrollY > 30);
  window.addEventListener('scroll', updateTopbar, { passive: true });
  updateTopbar();

  document.querySelector('#year').textContent = new Date().getFullYear();
  bindContact();
  renderCourses();
})();
