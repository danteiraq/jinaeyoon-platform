// ضيف المحاضرات هنا. كل فيديو يضاف إلى مجلد videos الخاص بالمادة.
// مثال: { title: 'المحاضرة الأولى', video: 'videos/bio-practical/lecture-01.mp4', duration: '18 دقيقة' }
window.COURSES = [
  { id:'bio-practical', title:'بايو عملي', kind:'practical', icon:'🧬', description:'محاضرات وتطبيقات البايو العملي', lectures:[{ no:2, title:'علم الأحياء العملي — المحاضرة 2', video:'videos/bio-practical/lecture-02.mp4?v=2', duration:'14:33' }] },
  { id:'bio-theory', title:'بايو نظري', kind:'theory', icon:'🧬', description:'محاضرات البايو النظري', lectures:[{ no:1, title:'بايو نظري — المحاضرة 1', video:'videos/bio-theory/lecture-01.mp4?v=3', duration:'8:19' }, { no:2, title:'بايو نظري — المحاضرة 2 (مع تأشير الدكتور)', video:'videos/bio-theory/lecture-02.mp4?v=3', duration:'6:31' }] },
  { id:'computer-practical', title:'حاسوب عملي', kind:'practical', icon:'⌨️', description:'تطبيقات ومهارات الحاسوب العملية', lectures:[] },
  { id:'computer-theory', title:'حاسوب نظري + الكتاب', kind:'theory', icon:'📘', description:'المحاضرات النظرية ومواد الكتاب', lectures:[{ no:1, title:'حاسوب نظري — المحاضرة 1', video:'videos/computer-theory/lecture-01.mp4?v=3', duration:'8:45' }] },
  { id:'forensics-practical', title:'أدلة جنائية عملي', kind:'practical', icon:'🔬', description:'تطبيقات ومفاهيم الأدلة الجنائية', lectures:[{ no:1, title:'أدلة جنائية عملي — المحاضرة 1 (شرح أكاديمي)', video:'videos/forensics-practical/lecture-01.mp4?v=3', duration:'6:20' }] },
  { id:'forensics-theory', title:'أدلة جنائية نظري', kind:'theory', icon:'⚖️', description:'محاضرات الأدلة الجنائية النظرية', lectures:[{ no:1, title:'ادلة جنائي نضري محاضرة الاولة', video:'videos/forensics-theory/lecture-01.mp4?v=2', duration:'8:05' }, { no:2, title:'أدلة جنائية نظري — المحاضرة 2', video:'videos/forensics-theory/lecture-02.mp4?v=3', duration:'3:59' }] },
  { id:'chemistry-practical', title:'كيمياء عملي', kind:'practical', icon:'⚗️', description:'تجارب ومحاضرات الكيمياء العملية', lectures:[] },
  { id:'chemistry-theory', title:'كيمياء نظري', kind:'theory', icon:'🧪', description:'محاضرات الكيمياء النظرية', lectures:[{ no:1, title:'كيمياء نظري — المحاضرة 1', video:'videos/chemistry-theory/lecture-01.mp4?v=4', duration:'8:12' }] },
  { id:'arabic', title:'اللغة العربية', kind:'general', icon:'أ', description:'محاضرات اللغة العربية', lectures:[] },
  { id:'math', title:'رياضيات', kind:'general', icon:'∑', description:'محاضرات الرياضيات', lectures:[{ no:1, title:'المحاضرة_1__ الرياضيات_الأعداد_الحقيقية', video:'videos/math/lecture-01.mp4?v=2', duration:'10:44' }] }
];
