// بيانات المواد والمحاضرات.
// كل محاضرة: { no, title, video, duration, pdf?: "files/...pdf", comingSoon?: true }
// المادة: book/bookLabel لملف الكتاب، comingSoon: true للمادة غير الجاهزة
window.COURSES = [
  {
    id: 'bio-practical',
    title: 'بايو عملي',
    kind: 'practical',
    icon: '🧬',
    description: 'تطبيقات ومختبرات البايو العملي',
    lectures: [
      { no: 1, title: 'بايو عملي — المحاضرة 1', comingSoon: true },
      { no: 2, title: 'علم الأحياء العملي — المحاضرة 2', video: 'videos/bio-practical/lecture-02.mp4?v=2', duration: '14:33' }
    ]
  },
  {
    id: 'bio-theory',
    title: 'بايو نظري',
    kind: 'theory',
    icon: '🧬',
    description: 'أساسيات علم الأحياء النظرية',
    lectures: [
      { no: 1, title: 'بايو نظري — المحاضرة 1', video: 'videos/bio-theory/lecture-01.mp4?v=3', duration: '8:19' },
      { no: 2, title: 'بايو نظري — المحاضرة 2 (مع تأشير الدكتور)', video: 'videos/bio-theory/lecture-02.mp4?v=3', duration: '6:31' }
    ]
  },
  {
    id: 'computer-practical',
    title: 'حاسوب عملي',
    kind: 'practical',
    icon: '💻',
    description: 'تطبيقات ومهارات الحاسوب العملية',
    comingSoon: true,
    lectures: []
  },
  {
    id: 'computer-theory',
    title: 'حاسوب نظري + الكتاب',
    kind: 'theory',
    icon: '📘',
    description: 'المحاضرات النظرية مع ملف الكتاب',
    book: '',
    bookLabel: 'كتاب المادة (PDF)',
    lectures: [
      { no: 1, title: 'حاسوب نظري — المحاضرة 1', video: 'videos/computer-theory/lecture-01.mp4?v=3', duration: '8:45' },
      { no: 2, title: 'حاسوب نظري — المحاضرة 2 (أساسيات الحاسوب)', video: 'videos/computer-theory/lecture-02.mp4?v=1', duration: '9:00' },
      { no: 3, title: 'حاسوب نظري — المحاضرة 3', video: 'videos/computer-theory/lecture-03.mp4?v=1', duration: '7:38' }
    ]
  },
  {
    id: 'forensics-practical',
    title: 'أدلة جنائية عملي',
    kind: 'practical',
    icon: '🔬',
    description: 'تطبيقات عملية في الأدلة الجنائية',
    lectures: [
      { no: 1, title: 'أدلة جنائية عملي — المحاضرة 1 (شرح أكاديمي)', video: 'videos/forensics-practical/lecture-01.mp4?v=3', duration: '6:20' }
    ]
  },
  {
    id: 'forensics-theory',
    title: 'أدلة جنائية نظري',
    kind: 'theory',
    icon: '⚖️',
    description: 'مبادئ وتحليل الأدلة الجنائية',
    lectures: [
      { no: 1, title: 'أدلة جنائية نظري — المحاضرة الأولى', video: 'videos/forensics-theory/lecture-01.mp4?v=2', duration: '8:05' },
      { no: 2, title: 'أدلة جنائية نظري — المحاضرة 2', video: 'videos/forensics-theory/lecture-02.mp4?v=3', duration: '3:59' }
    ]
  },
  {
    id: 'chemistry-practical',
    title: 'كيمياء عملي',
    kind: 'practical',
    icon: '⚗️',
    description: 'تجارب الكيمياء العملية والمختبرية',
    comingSoon: true,
    lectures: []
  },
  {
    id: 'chemistry-theory',
    title: 'كيمياء نظري',
    kind: 'theory',
    icon: '🧪',
    description: 'أساسيات ومفاهيم الكيمياء النظرية',
    lectures: [
      { no: 1, title: 'كيمياء نظري — المحاضرة 1', video: 'videos/chemistry-theory/lecture-01.mp4?v=4', duration: '8:12' }
    ]
  },
  {
    id: 'arabic',
    title: 'اللغة العربية',
    kind: 'general',
    icon: '✦',
    description: 'محاضرات ومهارات اللغة العربية',
    comingSoon: true,
    lectures: []
  },
  {
    id: 'math',
    title: 'رياضيات',
    kind: 'general',
    icon: '∑',
    description: 'أساسيات الرياضيات والتحليل',
    lectures: [
      { no: 1, title: 'رياضيات — المحاضرة 1 (الأعداد الحقيقية)', video: 'videos/math/lecture-01.mp4?v=2', duration: '10:44' },
      { no: 2, title: 'رياضيات — المحاضرة 2 (الدوال)', video: 'videos/math/lecture-02.mp4?v=1', duration: '7:15' }
    ]
  }
];
