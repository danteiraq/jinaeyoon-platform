(() => {
  const key = 'jinaeyoon-admin-draft-v1';
  const base = window.COURSES || [];
  let courses;
  try { courses = JSON.parse(localStorage.getItem(key)) || structuredClone(base); }
  catch (_) { courses = JSON.parse(JSON.stringify(base)); }
  const select = document.querySelector('#courseSelect');
  const rows = document.querySelector('#lessonRows');
  const status = document.querySelector('#adminStatus');
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const persist = message => { try { localStorage.setItem(key, JSON.stringify(courses)); } catch (_) {} render(); status.textContent = message || 'تم حفظ التعديلات بهذا المتصفح.'; };
  function render() {
    select.innerHTML = courses.map(c => `<option value="${esc(c.id)}">${esc(c.title)}</option>`).join('');
    const lessons = courses.flatMap(course => (course.lectures || []).map((lesson, index) => ({course, lesson, index})));
    document.querySelector('#totalLessons').textContent = `(${lessons.length})`;
    rows.innerHTML = lessons.length ? lessons.map(({course, lesson, index}) => `<article class="admin-row"><div><strong>${esc(course.title)} — ${esc(lesson.title || `محاضرة ${index + 1}`)}</strong><small>${esc(lesson.video)}${lesson.duration ? ` · ${esc(lesson.duration)}` : ''}</small></div><button type="button" class="remove-lesson" data-course="${esc(course.id)}" data-index="${index}">حذف</button></article>`).join('') : '<p class="admin-intro">ماكو محاضرات مضافة حالياً.</p>';
    rows.querySelectorAll('.remove-lesson').forEach(button => button.addEventListener('click', () => {
      const course = courses.find(item => item.id === button.dataset.course);
      course.lectures.splice(Number(button.dataset.index), 1); persist('انحذفت المحاضرة من المسودة المحلية.');
    }));
  }
  document.querySelector('#lessonForm').addEventListener('submit', event => {
    event.preventDefault(); const course = courses.find(item => item.id === select.value); if (!course) return;
    course.lectures ||= []; course.lectures.push({title: document.querySelector('#lessonTitle').value.trim(), video: document.querySelector('#lessonVideo').value.trim(), duration: document.querySelector('#lessonDuration').value.trim()});
    event.target.reset(); persist('انضافت المحاضرة للمسودة المحلية. نزّل ملف البيانات حتى تنشرها للطلاب.');
  });
  document.querySelector('#downloadData').addEventListener('click', () => {
    const blob = new Blob([`// بيانات مواد ومحاضرات منصة جنائيون.\nwindow.COURSES = ${JSON.stringify(courses, null, 2)};\n`], {type:'text/javascript;charset=utf-8'});
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'courses.js'; a.click(); URL.revokeObjectURL(url); status.textContent = 'تنزّل ملف courses.js؛ استبدل به data/courses.js في GitHub.';
  });
  document.querySelector('#resetDraft').addEventListener('click', () => { try { localStorage.removeItem(key); } catch (_) {} courses = JSON.parse(JSON.stringify(base)); render(); status.textContent = 'رجعنا لبيانات الموقع الأصلية بهذا المتصفح.'; });
  render();
})();
