import type {
  DoubtQuestion,
  GradeBand,
  GradeSyllabus,
  HomeworkItem,
  LiveClassSession,
  PracticeProblem,
  QuizDefinition,
  SubjectFilter,
  SubjectName,
  SubjectUnitPlan,
} from '../types/school';

export const SCHOOL_IMAGES = {
  logo: '/assets/aistudio/generate_image_01_6f6bf76c.png',
  hero: '/src/assets/images/hero_swasti_classroom_1796799972311.jpg',
  primary: '/src/assets/images/track_primary_basics_1796799972444.jpg',
  middle: '/src/assets/images/track_middle_coding_1796799972816.jpg',
  senior: '/src/assets/images/track_senior_systems_1796799975132.jpg',
} as const;

export const ALL_SUBJECTS: SubjectName[] = [
  'Mathematics',
  'Science',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'Hindi',
  'Social Science',
  'Computer Science',
  'Commerce & Economics',
];

export function getSubjectsForGrade(grade: number): SubjectName[] {
  if (grade <= 4) {
    return [
      'English',
      'Hindi',
      'Mathematics',
      'Science',
      'Social Science',
      'Computer Science',
    ];
  }
  if (grade <= 8) {
    return [
      'Mathematics',
      'Science',
      'Social Science',
      'English',
      'Hindi',
      'Computer Science',
    ];
  }
  if (grade <= 10) {
    return [
      'Mathematics',
      'Physics',
      'Chemistry',
      'Biology',
      'Social Science',
      'English',
      'Hindi',
      'Computer Science',
    ];
  }
  return [
    'Mathematics',
    'Physics',
    'Chemistry',
    'Biology',
    'Computer Science',
    'Social Science',
    'Commerce & Economics',
    'English',
    'Hindi',
  ];
}

export function matchesSubjectFilter(
  selectedSubject: SubjectFilter,
  explicitSubject?: SubjectName,
  topicText?: string
): boolean {
  if (selectedSubject === 'all') return true;
  if (explicitSubject) return explicitSubject === selectedSubject;
  const hay = (topicText || '').toLowerCase();
  return hay.includes(selectedSubject.toLowerCase());
}

function buildSubjectUnits(grade: number): SubjectUnitPlan[] {
  if (grade <= 4) {
    return [
      {
        subject: 'Mathematics',
        chapters: [
          `Class ${grade} Numbers, Place Value & Counting`,
          'Addition, Subtraction & Mental Arithmetic',
          'Shapes, Patterns & Measurement',
        ],
      },
      {
        subject: 'English',
        chapters: [
          'Phonics, Vocabulary & Reading Comprehension',
          'Sentence Formation & Basic Grammar',
          'Picture Composition & Storytelling',
        ],
      },
      {
        subject: 'Hindi',
        chapters: [
          'वर्णमाला, मात्राएँ और शब्द निर्माण',
          'सरल वाक्य, कविता और पठन अभ्यास',
          'व्याकरण: संज्ञा, सर्वनाम और विलोम शब्द',
        ],
      },
      {
        subject: 'Science',
        chapters: [
          'Living Things, Plants & Animals Around Us',
          'Food, Water, Air & Healthy Habits',
          'Weather, Seasons & Day-Night Sky',
        ],
      },
      {
        subject: 'Social Science',
        chapters: [
          'My Family, School & Neighborhood Helpers',
          'Festivals, Maps & Clean Environment',
          'Transport, Safety & Civic Rules',
        ],
      },
      {
        subject: 'Computer Science',
        chapters: [
          'Parts of a Computer, Keyboard & Mouse Skills',
          'Digital Paint, Shapes & Saving Files',
          'Step-by-Step Thinking & Safe Internet',
        ],
      },
    ];
  }

  if (grade <= 8) {
    return [
      {
        subject: 'Mathematics',
        chapters: [
          `Class ${grade} Integers, Fractions & Rational Numbers`,
          'Algebraic Expressions & Linear Equations',
          'Geometry, Mensuration & Data Handling',
        ],
      },
      {
        subject: 'Science',
        chapters: [
          'Matter, Physical & Chemical Changes',
          'Cell Structure, Nutrition & Human Physiology',
          'Force, Motion, Light & Electricity Basics',
        ],
      },
      {
        subject: 'Social Science',
        chapters: [
          'Ancient to Modern History & Heritage',
          'Earth, Climate, Resources & Map Work',
          'Indian Constitution, Democracy & Civics',
        ],
      },
      {
        subject: 'English',
        chapters: [
          'Literature Prose, Poetry & Comprehension',
          'Tenses, Active-Passive Voice & Clauses',
          'Formal Letters, Essays & Notice Writing',
        ],
      },
      {
        subject: 'Hindi',
        chapters: [
          'गद्य, पद्य एवं भावार्थ लेखन',
          'व्याकरण: संधि, समास, उपसर्ग एवं प्रत्यय',
          'पत्र, अनुच्छेद एवं संवाद लेखन',
        ],
      },
      {
        subject: 'Computer Science',
        chapters: [
          'Flowcharts, Spreadsheets & Binary Numbers',
          'HTML & CSS Web Page Foundations',
          'Python Basics, Loops & Cyber Safety',
        ],
      },
    ];
  }

  if (grade <= 10) {
    return [
      {
        subject: 'Mathematics',
        chapters: [
          'Real Numbers, Polynomials & Quadratic Equations',
          'Triangles, Coordinate Geometry & Trigonometry',
          'Surface Areas, Volumes & Statistics',
        ],
      },
      {
        subject: 'Physics',
        chapters: [
          'Motion, Laws of Motion & Gravitation',
          'Light: Reflection, Refraction & Lenses',
          'Electricity, Circuits & Magnetic Effects',
        ],
      },
      {
        subject: 'Chemistry',
        chapters: [
          'Atoms, Molecules & Chemical Reactions',
          'Acids, Bases, Salts & Periodic Trends',
          'Metals, Non-Metals & Carbon Compounds',
        ],
      },
      {
        subject: 'Biology',
        chapters: [
          'Life Processes: Respiration & Circulation',
          'Control, Coordination & Reproduction',
          'Heredity, Evolution & Our Environment',
        ],
      },
      {
        subject: 'Social Science',
        chapters: [
          'Nationalism, Industrialization & World History',
          'Resources, Agriculture & Manufacturing',
          'Power Sharing, Federalism & Development',
        ],
      },
      {
        subject: 'English',
        chapters: [
          'Unseen Passages & Analytical Writing',
          'Modals, Determiners & Reported Speech',
          'First Flight & Literature Analysis',
        ],
      },
      {
        subject: 'Hindi',
        chapters: [
          'अपठित गद्यांश और काव्यांश अभ्यास',
          'रचना के आधार पर वाक्य भेद, वाच्य एवं अलंकार',
          'औपचारिक पत्र और निबंध लेखन',
        ],
      },
      {
        subject: 'Computer Science',
        chapters: [
          'Python Functions, Dictionaries & DOM Events',
          'SQL Queries: SELECT, WHERE & Aggregates',
          'Networking, HTTPS & Cyber Ethics',
        ],
      },
    ];
  }

  return [
    {
      subject: 'Mathematics',
      chapters: [
        'Sets, Relations, Functions & Matrices',
        'Differential & Integral Calculus',
        'Vectors, 3D Geometry & Probability',
      ],
    },
    {
      subject: 'Physics',
      chapters: [
        'Electrostatics, Current & Magnetism',
        'Electromagnetic Induction, Optics & Waves',
        'Dual Nature of Matter, Atoms & Semiconductors',
      ],
    },
    {
      subject: 'Chemistry',
      chapters: [
        'Solutions, Electrochemistry & Chemical Kinetics',
        'Coordination Compounds & d/f-Block Elements',
        'Haloalkanes, Aldehydes, Amines & Biomolecules',
      ],
    },
    {
      subject: 'Biology',
      chapters: [
        'Genetics, Molecular Inheritance & Biotechnology',
        'Human Health, Immunology & Reproduction',
        'Ecology, Biodiversity & Conservation',
      ],
    },
    {
      subject: 'Computer Science',
      chapters: [
        'Boolean Logic, Stacks, Queues & File Handling',
        'SQL Joins, GROUP BY & Database Connectivity',
        'TCP/IP Stack, DNS, Firewalls & Security',
      ],
    },
    {
      subject: 'English',
      chapters: [
        'Advanced Reading Comprehension & Precis',
        'Report Writing, Editorials & Debate Drafting',
        'Core Literature & Critical Interpretation',
      ],
    },
    {
      subject: 'Hindi',
      chapters: [
        'साहित्यिक गद्य-पद्य एवं व्याख्या',
        'अभिव्यक्ति और माध्यम, फीचर एवं आलेख लेखन',
        'औपचारिक पत्राचार एवं काव्य सौंदर्य',
      ],
    },
    {
      subject: 'Commerce & Economics',
      chapters: [
        'Micro & Macroeconomics, National Income',
        'Partnership & Company Financial Statements',
        'Business Management, Finance & Marketing',
      ],
    },
    {
      subject: 'Social Science',
      chapters: [
        'Themes in Indian & World History',
        'Indian Constitution at Work & Political Theory',
        'Physical Geography & India People & Economy',
      ],
    },
  ];
}

export const K12_SYLLABUS: GradeSyllabus[] = Array.from(
  { length: 12 },
  (_, idx) => {
    const grade = idx + 1;
    const band: Exclude<GradeBand, 'all'> =
      grade <= 4 ? 'primary' : grade <= 8 ? 'middle' : 'senior';
    const levelTitle =
      grade <= 4
        ? `Primary Foundation · Class ${grade}`
        : grade <= 8
        ? `Middle School Core · Class ${grade}`
        : `Board & Senior Track · Class ${grade}`;
    const focusSummary =
      grade <= 4
        ? 'Building strong reading, arithmetic, Hindi/English fluency, environmental curiosity, and early computer skills.'
        : grade <= 8
        ? 'Connecting mathematics, experimental science, history/geography, languages, and structured coding.'
        : 'Deep conceptual mastery and board exam preparation across Science, Mathematics, Humanities, Commerce, Languages, and Computer Science.';

    return {
      grade,
      band,
      levelTitle,
      focusSummary,
      subjects: getSubjectsForGrade(grade),
      subjectUnits: buildSubjectUnits(grade),
    };
  }
);

export const STARTER_LIVE_CLASSES: LiveClassSession[] = [
  {
    id: 'demo-live-primary-3-math',
    title: 'Fractions, Multiplication Tables & Mental Math',
    topic: 'Mathematics · Numbers & Fractions',
    subject: 'Mathematics',
    grade: 3,
    teacherId: 'faculty-ananya',
    teacherName: 'Ananya Sharma',
    status: 'live',
    scheduledAt: 'Today · 10:00 AM IST',
    durationMinutes: 40,
    whiteboardLanguage: 'notes',
    whiteboardContent: [
      'Class 3 Mathematics — Understanding Fractions',
      '--------------------------------------------',
      '1/2  = One Half   (1 part out of 2 equal parts)',
      '1/4  = One Quarter (1 part out of 4 equal parts)',
      '3/4  = Three Quarters',
      '',
      'Practice Question:',
      'If a pizza has 8 equal slices and Riya eats 3 slices,',
      'what fraction of the pizza is left?  ->  5/8',
    ].join('\n'),
    meetNotes: 'Keep your math notebook and pencil ready for live exercises.',
    isDemo: true,
  },
  {
    id: 'demo-live-middle-7-science',
    title: 'Acids, Bases, Indicators & Neutralization Lab',
    topic: 'Science · Chemistry in Daily Life',
    subject: 'Science',
    grade: 7,
    teacherId: 'faculty-kavita',
    teacherName: 'Kavita Nair',
    status: 'live',
    scheduledAt: 'Today · 11:15 AM IST',
    durationMinutes: 45,
    whiteboardLanguage: 'notes',
    whiteboardContent: [
      'Class 7 Science — Acids, Bases & Indicators',
      '-------------------------------------------',
      'Acid  + Litmus Paper -> Turns Blue Litmus RED',
      'Base  + Litmus Paper -> Turns Red Litmus BLUE',
      'Turmeric Indicator   -> Turns Reddish-Brown in Base',
      '',
      'Neutralization Reaction:',
      'Acid + Base  --->  Salt + Water (+ Heat)',
      'Example: HCl + NaOH -> NaCl + H2O',
    ].join('\n'),
    meetNotes: 'Students can ask questions in the chat or raise hand anytime.',
    isDemo: true,
  },
  {
    id: 'demo-live-middle-8-cs',
    title: 'Mastering Python Loops & Pattern Logic',
    topic: 'Computer Science · for loops & range()',
    subject: 'Computer Science',
    grade: 8,
    teacherId: 'faculty-rohit',
    teacherName: 'Rohit Verma',
    status: 'live',
    scheduledAt: 'Today · 12:30 PM IST',
    durationMinutes: 50,
    whiteboardLanguage: 'python',
    whiteboardContent: [
      '# Class 8 Computer Science — Multiplication Table Loop',
      'num = 7',
      'for i in range(1, 6):',
      '    print(f"{num} x {i} = {num * i}")',
      '',
      '# Output: 7 x 1 = 7 ... 7 x 5 = 35',
    ].join('\n'),
    meetNotes: 'Raise your hand if any loop iteration step is unclear.',
    isDemo: true,
  },
  {
    id: 'demo-live-senior-10-math',
    title: 'Trigonometry Ratios & Quadratic Equations Revision',
    topic: 'Mathematics · Board Exam Mastery',
    subject: 'Mathematics',
    grade: 10,
    teacherId: 'faculty-sanjay',
    teacherName: 'Sanjay Kulkarni',
    status: 'scheduled',
    scheduledAt: 'Today · 04:00 PM IST',
    durationMinutes: 55,
    whiteboardLanguage: 'notes',
    whiteboardContent: [
      'Class 10 Mathematics — Core Trigonometric Identities',
      '--------------------------------------------------',
      '1. sin²θ + cos²θ = 1',
      '2. 1 + tan²θ     = sec²θ',
      '3. 1 + cot²θ     = cosec²θ',
      '',
      'Quadratic Formula for ax² + bx + c = 0:',
      'x = (-b ± √(b² - 4ac)) / 2a',
    ].join('\n'),
    meetNotes: 'Bring your NCERT Chapter 8 exercise problems to solve together.',
    isDemo: true,
  },
  {
    id: 'demo-live-senior-12-physics',
    title: 'Electromagnetic Induction & Alternating Current',
    topic: 'Physics · Faraday & Lenz Laws',
    subject: 'Physics',
    grade: 12,
    teacherId: 'faculty-meera',
    teacherName: 'Meera Iyer',
    status: 'scheduled',
    scheduledAt: 'Tomorrow · 05:00 PM IST',
    durationMinutes: 60,
    whiteboardLanguage: 'notes',
    whiteboardContent: [
      'Class 12 Physics — Electromagnetic Induction',
      '--------------------------------------------',
      'Magnetic Flux:  Φ = B · A · cos(θ)',
      'Faraday Law:    e = - dΦ / dt',
      'Lenz Law:       Induced current opposes the change in flux',
      'RMS Current:    I_rms = I_0 / √2',
    ].join('\n'),
    meetNotes: 'We will solve 4 numerical problems from previous board papers.',
    isDemo: true,
  },
];

export const STARTER_HOMEWORKS: HomeworkItem[] = [
  {
    id: 'demo-hw-class-2-english',
    title: 'Write 5 Sentences Using Naming Words (Nouns)',
    description:
      'Write 5 short sentences about things in your home or school. Underline or list the noun in each sentence, or upload a photo of your notebook page.',
    grade: 2,
    subjectTopic: 'English · Nouns & Sentences',
    subject: 'English',
    dueDate: '2026-12-13',
    maxMarks: 10,
    teacherId: 'faculty-ananya',
    teacherName: 'Ananya Sharma',
    status: 'active',
    isDemo: true,
  },
  {
    id: 'demo-hw-class-5-hindi',
    title: 'संधि विच्छेद और 5 मुहावरों का वाक्य प्रयोग',
    description:
      'निम्न शब्दों का संधि विच्छेद करें (विद्यालय, हिमालय, सूर्योदय) तथा किन्हीं 5 मुहावरों का अर्थ लिखकर वाक्य में प्रयोग करें। आप कॉपी की फोटो या PDF अपलोड कर सकते हैं।',
    grade: 5,
    subjectTopic: 'Hindi · व्याकरण अभ्यास',
    subject: 'Hindi',
    dueDate: '2026-12-14',
    maxMarks: 15,
    teacherId: 'faculty-sunita',
    teacherName: 'Sunita Joshi',
    status: 'active',
    isDemo: true,
  },
  {
    id: 'demo-hw-class-7-science',
    title: 'Explain Photosynthesis with Balanced Word Equation',
    description:
      'Draw or upload a neat labeled diagram of a leaf showing sunlight, water, and carbon dioxide intake, and explain the steps of photosynthesis.',
    grade: 7,
    subjectTopic: 'Science · Plant Nutrition',
    subject: 'Science',
    dueDate: '2026-12-15',
    maxMarks: 20,
    teacherId: 'faculty-kavita',
    teacherName: 'Kavita Nair',
    status: 'active',
    isDemo: true,
  },
  {
    id: 'demo-hw-class-8-cs',
    title: 'Python Even-Number Sum Program',
    description:
      'Write a Python program using a for loop to calculate and print the sum of all even numbers from 2 to 20. Upload your .py file or paste your code below.',
    grade: 8,
    subjectTopic: 'Computer Science · Python Loops',
    subject: 'Computer Science',
    dueDate: '2026-12-15',
    maxMarks: 20,
    teacherId: 'faculty-rohit',
    teacherName: 'Rohit Verma',
    status: 'active',
    isDemo: true,
  },
  {
    id: 'demo-hw-class-10-math',
    title: 'Solve 4 Quadratic Equation Word Problems',
    description:
      'Solve the given consecutive-integer and train-speed word problems using factorization or quadratic formula. Upload your step-by-step PDF or image.',
    grade: 10,
    subjectTopic: 'Mathematics · Quadratic Equations',
    subject: 'Mathematics',
    dueDate: '2026-12-16',
    maxMarks: 25,
    teacherId: 'faculty-sanjay',
    teacherName: 'Sanjay Kulkarni',
    status: 'active',
    isDemo: true,
  },
  {
    id: 'demo-hw-class-11-chemistry',
    title: 'Balance Redox Reactions & Oxidation Numbers',
    description:
      'Determine oxidation states of Mn in KMnO4 and Cr in K2Cr2O7, then balance the acidic medium redox equations cleanly.',
    grade: 11,
    subjectTopic: 'Chemistry · Redox Reactions',
    subject: 'Chemistry',
    dueDate: '2026-12-17',
    maxMarks: 25,
    teacherId: 'faculty-meera',
    teacherName: 'Meera Iyer',
    status: 'active',
    isDemo: true,
  },
  {
    id: 'demo-hw-class-12-econ',
    title: 'Calculate GDP at Market Price & National Income',
    description:
      'Using the Expenditure Method table from class notes, compute GDP_MP, GNP_FC, and Net National Product at Factor Cost.',
    grade: 12,
    subjectTopic: 'Commerce & Economics · National Income',
    subject: 'Commerce & Economics',
    dueDate: '2026-12-18',
    maxMarks: 30,
    teacherId: 'faculty-rajesh',
    teacherName: 'Rajesh Malhotra',
    status: 'active',
    isDemo: true,
  },
];

export const STARTER_QUIZZES: QuizDefinition[] = [
  {
    id: 'demo-quiz-primary-all',
    title: 'Classes 1–4: Math, English, Science & Computer Quiz',
    grade: 3,
    topic: 'Mathematics · All Primary Subjects',
    subject: 'Mathematics',
    durationMinutes: 8,
    createdBy: 'faculty-ananya',
    creatorName: 'Ananya Sharma',
    status: 'published',
    isDemo: true,
    questions: [
      {
        id: 'p-q1',
        prompt: 'Mathematics: What is 245 + 135?',
        options: ['370', '380', '390', '360'],
        correctIndex: 1,
        explanation: '245 + 135 = 380 (5+5=10, 4+3+1=8, 2+1=3).',
      },
      {
        id: 'p-q2',
        prompt: 'Science: Which gas do plants release during photosynthesis?',
        options: ['Carbon Dioxide', 'Oxygen', 'Nitrogen', 'Argon'],
        correctIndex: 1,
        explanation: 'Green plants absorb carbon dioxide and release oxygen.',
      },
      {
        id: 'p-q3',
        prompt: 'English: Choose the correct plural of "Child".',
        options: ['Childs', 'Childes', 'Children', 'Childrens'],
        correctIndex: 2,
        explanation: '"Children" is the irregular plural form of "Child".',
      },
      {
        id: 'p-q4',
        prompt: 'Computer Science: Which part is the brain of the computer?',
        options: ['Monitor', 'CPU', 'Mouse', 'Printer'],
        correctIndex: 1,
        explanation: 'The CPU processes all instructions and calculations.',
      },
    ],
  },
  {
    id: 'demo-quiz-middle-science',
    title: 'Classes 5–8: Science, Math & Social Studies Quiz',
    grade: 7,
    topic: 'Science · Middle School Core',
    subject: 'Science',
    durationMinutes: 10,
    createdBy: 'faculty-kavita',
    creatorName: 'Kavita Nair',
    status: 'published',
    isDemo: true,
    questions: [
      {
        id: 'm-q1',
        prompt: 'Science: Which blood cells help fight infections in our body?',
        options: ['Red Blood Cells', 'White Blood Cells', 'Platelets', 'Plasma'],
        correctIndex: 1,
        explanation: 'White Blood Cells (WBCs) protect the body against pathogens.',
      },
      {
        id: 'm-q2',
        prompt: 'Mathematics: Solve for x: 3x + 5 = 20.',
        options: ['3', '4', '5', '6'],
        correctIndex: 2,
        explanation: '3x = 20 - 5 = 15, so x = 15 / 3 = 5.',
      },
      {
        id: 'm-q3',
        prompt: 'Social Science: On which date did India adopt its Constitution?',
        options: ['15 August 1947', '26 January 1950', '2 October 1948', '26 November 1949'],
        correctIndex: 3,
        explanation: 'The Constituent Assembly adopted the Constitution on 26 November 1949 (enforced 26 Jan 1950).',
      },
      {
        id: 'm-q4',
        prompt: 'Computer Science: What is 1010 in decimal?',
        options: ['8', '10', '12', '14'],
        correctIndex: 1,
        explanation: '(1×8) + (0×4) + (1×2) + (0×1) = 10.',
      },
    ],
  },
  {
    id: 'demo-quiz-senior-pcm',
    title: 'Classes 9–10: Physics, Chemistry, Math & Social Science Quiz',
    grade: 10,
    topic: 'Physics · Secondary Core',
    subject: 'Physics',
    durationMinutes: 12,
    createdBy: 'faculty-sanjay',
    creatorName: 'Sanjay Kulkarni',
    status: 'published',
    isDemo: true,
    questions: [
      {
        id: 's10-q1',
        prompt: 'Physics: What is the SI unit of electrical resistance?',
        options: ['Volt', 'Ampere', 'Ohm', 'Watt'],
        correctIndex: 2,
        explanation: 'Resistance R = V / I is measured in Ohms (Ω).',
      },
      {
        id: 's10-q2',
        prompt: 'Chemistry: What is the pH of pure neutral water at 25°C?',
        options: ['0', '5', '7', '14'],
        correctIndex: 2,
        explanation: 'Neutral solutions have pH = 7; below 7 is acidic and above 7 is basic.',
      },
      {
        id: 's10-q3',
        prompt: 'Mathematics: What is the value of sin(30°) + cos(60°)?',
        options: ['0', '0.5', '1', '√3'],
        correctIndex: 2,
        explanation: 'sin(30°) = 1/2 and cos(60°) = 1/2, so 1/2 + 1/2 = 1.',
      },
      {
        id: 's10-q4',
        prompt: 'Biology: Which organelle is called the powerhouse of the cell?',
        options: ['Ribosome', 'Golgi Body', 'Mitochondria', 'Lysosome'],
        correctIndex: 2,
        explanation: 'Mitochondria generate cellular energy in the form of ATP.',
      },
    ],
  },
  {
    id: 'demo-quiz-senior-12',
    title: 'Classes 11–12: Biology, Physics, Economics & CS Board Quiz',
    grade: 12,
    topic: 'Biology · Senior Secondary',
    subject: 'Biology',
    durationMinutes: 12,
    createdBy: 'faculty-meera',
    creatorName: 'Meera Iyer',
    status: 'published',
    isDemo: true,
    questions: [
      {
        id: 's12-q1',
        prompt: 'Biology: Which enzyme joins DNA fragments during recombinant DNA work?',
        options: ['DNA Ligase', 'Amylase', 'Pepsin', 'Helicase'],
        correctIndex: 0,
        explanation: 'DNA Ligase forms phosphodiester bonds to seal DNA fragments together.',
      },
      {
        id: 's12-q2',
        prompt: 'Physics: Which phenomenon proves the transverse nature of light waves?',
        options: ['Interference', 'Diffraction', 'Polarization', 'Dispersion'],
        correctIndex: 2,
        explanation: 'Only transverse waves can undergo polarization.',
      },
      {
        id: 's12-q3',
        prompt: 'Commerce & Economics: Which body acts as the central bank of India?',
        options: ['SEBI', 'RBI', 'SBI', 'NABARD'],
        correctIndex: 1,
        explanation: 'The Reserve Bank of India (RBI) regulates monetary policy and currency.',
      },
      {
        id: 's12-q4',
        prompt: 'Computer Science: Which principle does a Stack follow?',
        options: ['FIFO', 'LIFO', 'Random Access', 'Priority Queue'],
        correctIndex: 1,
        explanation: 'A Stack operates on Last In First Out (LIFO).',
      },
    ],
  },
];

export const PRACTICE_PROBLEMS: PracticeProblem[] = [
  {
    id: 'prac-class-3-math',
    grade: 3,
    band: 'primary',
    subject: 'Mathematics',
    topic: 'Word Problem',
    title: 'Calculate Total Notebooks Shared',
    question:
      'A classroom has 6 desks, and each desk has 4 computer notebooks. How many notebooks are there in total?',
    hints: [
      'Multiply the number of desks by the notebooks on each desk.',
      'Calculate 6 × 4.',
    ],
    expectedAnswer: '24',
    acceptedVariants: ['24', '24 notebooks'],
    stepByStepSolution: [
      'Step 1: Number of desks = 6',
      'Step 2: Notebooks per desk = 4',
      'Step 3: Total = 6 × 4 = 24 notebooks.',
    ],
  },
  {
    id: 'prac-class-3-keys',
    grade: 3,
    band: 'primary',
    subject: 'Computer Science',
    topic: 'Keyboard Logic',
    title: 'Find the Missing Word After Backspace',
    question:
      'A student types "SWASTIKK" on the keyboard and then presses the Backspace key 1 time. What exact word remains on the screen?',
    hints: [
      'Count the letters in "SWASTIKK" — notice there is an extra "K" at the end.',
      'Backspace erases one character from the right end.',
    ],
    expectedAnswer: 'SWASTIK',
    acceptedVariants: ['swastik', 'SWASTIK'],
    stepByStepSolution: [
      'Step 1: Initially typed text is "SWASTIKK" (8 letters).',
      'Step 2: Pressing Backspace once removes the rightmost letter "K".',
      'Step 3: Remaining word on screen is "SWASTIK".',
    ],
  },
  {
    id: 'prac-class-7-science',
    grade: 7,
    band: 'middle',
    subject: 'Science',
    topic: 'Speed & Motion',
    title: 'Calculate Average Speed of a School Bus',
    question:
      'A school bus travels a distance of 120 km in 3 hours. What is its average speed in km/h? (Enter number only)',
    hints: [
      'Use the formula: Speed = Distance ÷ Time.',
      'Divide 120 by 3.',
    ],
    expectedAnswer: '40',
    acceptedVariants: ['40', '40 km/h', '40km/h'],
    stepByStepSolution: [
      'Step 1: Distance = 120 km, Time = 3 hours.',
      'Step 2: Speed = 120 / 3 = 40 km/h.',
    ],
  },
  {
    id: 'prac-class-8-python-loop',
    grade: 8,
    band: 'middle',
    subject: 'Computer Science',
    topic: 'Python Tracing',
    title: 'Trace the Python Sum Loop',
    question: 'What exact number will the following Python code print?',
    codeBlock: [
      'total = 0',
      'for i in range(1, 5):',
      '    total = total + i',
      'print(total)',
    ].join('\n'),
    hints: [
      'range(1, 5) generates 1, 2, 3, and 4 (it stops before 5).',
      'Add 1 + 2 + 3 + 4 step by step.',
    ],
    expectedAnswer: '10',
    acceptedVariants: ['10'],
    stepByStepSolution: [
      'Step 1: range(1, 5) yields values 1, 2, 3, 4.',
      'Step 2: 0 + 1 + 2 + 3 + 4 = 10. Output: 10.',
    ],
  },
  {
    id: 'prac-class-10-math',
    grade: 10,
    band: 'senior',
    subject: 'Mathematics',
    topic: 'Quadratic Discriminant',
    title: 'Find the Discriminant of x² - 5x + 6 = 0',
    question:
      'For the quadratic equation x² - 5x + 6 = 0, find the discriminant D = b² - 4ac.',
    hints: [
      'Here a = 1, b = -5, and c = 6.',
      'Compute (-5)² - 4(1)(6).',
    ],
    expectedAnswer: '1',
    acceptedVariants: ['1'],
    stepByStepSolution: [
      'Step 1: Identify coefficients: a = 1, b = -5, c = 6.',
      'Step 2: D = (-5)² - 4(1)(6) = 25 - 24 = 1.',
      'Step 3: Since D > 0, the equation has two distinct real roots (2 and 3).',
    ],
  },
  {
    id: 'prac-class-12-physics',
    grade: 12,
    band: 'senior',
    subject: 'Physics',
    topic: 'Current Electricity',
    title: 'Equivalent Resistance in Series',
    question:
      'Three resistors of 4 Ω, 6 Ω, and 10 Ω are connected in series with a 40 V battery. Calculate the current (in Amperes) flowing through the circuit.',
    hints: [
      'In series, R_total = R1 + R2 + R3.',
      'Then apply Ohm Law: I = V / R_total.',
    ],
    expectedAnswer: '2',
    acceptedVariants: ['2', '2a', '2 a', '2 amperes'],
    stepByStepSolution: [
      'Step 1: R_total = 4 + 6 + 10 = 20 Ω.',
      'Step 2: Using Ohm Law, I = V / R_total = 40 / 20 = 2 A.',
    ],
  },
];

export const STARTER_DOUBTS: DoubtQuestion[] = [
  {
    id: 'demo-doubt-math-1',
    title: 'How to know when a quadratic equation has equal roots?',
    questionText:
      'In Class 10 Mathematics, how can we check whether ax² + bx + c = 0 has two equal real roots without actually solving the whole equation?',
    codeSnippet: '',
    grade: 10,
    topic: 'Mathematics · Quadratic Equations',
    subject: 'Mathematics',
    authorId: 'student-rohan',
    authorName: 'Rohan Mehta',
    status: 'solved',
    solutionsCount: 1,
    acceptedSolutionId: 'demo-sol-math-1',
    isDemo: true,
  },
  {
    id: 'demo-doubt-1',
    title: 'Difference between = and == in Python if statements?',
    questionText:
      'In Class 8 Computer Science, why do we write `if age == 14:` instead of `if age = 14:`? Whenever I use single = inside if, Python shows a SyntaxError.',
    codeSnippet: 'age = 14\nif age == 14:\n    print("Class 9 ready")',
    grade: 8,
    topic: 'Computer Science · Python Basics',
    subject: 'Computer Science',
    authorId: 'student-aarav',
    authorName: 'Aarav Gupta',
    status: 'solved',
    solutionsCount: 1,
    acceptedSolutionId: 'demo-sol-1',
    isDemo: true,
  },
  {
    id: 'demo-doubt-science-2',
    title: 'Why does a convex lens form both real and virtual images?',
    questionText:
      'In Class 10 Physics/Science, when the object is beyond Focus F, the image is real and inverted. Why does it become virtual and erect when placed between F and Optical Center O?',
    codeSnippet: '',
    grade: 10,
    topic: 'Physics · Light & Lenses',
    subject: 'Physics',
    authorId: 'student-diya',
    authorName: 'Diya Patel',
    status: 'open',
    solutionsCount: 0,
    acceptedSolutionId: '',
    isDemo: true,
  },
  {
    id: 'demo-doubt-hindi-3',
    title: 'कर्मधारय और बहुव्रीहि समास में क्या अंतर है?',
    questionText:
      'कक्षा 8 हिंदी व्याकरण में "पीतांबर" शब्द कभी कर्मधारय और कभी बहुव्रीहि समास क्यों कहलाता है? उदाहरण सहित समझाइए।',
    codeSnippet: '',
    grade: 8,
    topic: 'Hindi · समास व्याकरण',
    subject: 'Hindi',
    authorId: 'student-kabir',
    authorName: 'Kabir Verma',
    status: 'open',
    solutionsCount: 0,
    acceptedSolutionId: '',
    isDemo: true,
  },
];

export const DEMO_SOLUTIONS_BY_DOUBT: Record<
  string,
  Array<{
    id: string;
    authorName: string;
    authorRole: 'student' | 'teacher' | 'admin';
    explanation: string;
    codeExample: string;
    isVerified: boolean;
  }>
> = {
  'demo-doubt-math-1': [
    {
      id: 'demo-sol-math-1',
      authorName: 'Sanjay Kulkarni',
      authorRole: 'teacher',
      explanation:
        'Calculate the Discriminant D = b² - 4ac. If D = 0, the equation has two equal real roots (each equal to -b / 2a). If D > 0, roots are distinct and real; if D < 0, there are no real roots.',
      codeExample: 'Example: x² - 6x + 9 = 0 -> D = (-6)² - 4(1)(9) = 36 - 36 = 0 (Equal roots: 3, 3)',
      isVerified: true,
    },
  ],
  'demo-doubt-1': [
    {
      id: 'demo-sol-1',
      authorName: 'Rohit Verma',
      authorRole: 'teacher',
      explanation:
        'Single `=` is the Assignment operator: it stores a value into a variable (`age = 14`). Double `==` is the Comparison operator: it checks whether two values are equal and returns True or False for your `if` condition.',
      codeExample: 'x = 10        # stores 10 in x\nif x == 10:   # checks if x equals 10\n    print("Matched!")',
      isVerified: true,
    },
  ],
};

export function getGradeBand(grade: number): Exclude<GradeBand, 'all'> {
  if (grade <= 4) return 'primary';
  if (grade <= 8) return 'middle';
  return 'senior';
}

export function getBandLabel(band: GradeBand): string {
  switch (band) {
    case 'primary':
      return 'Classes 1–4 · Primary';
    case 'middle':
      return 'Classes 5–8 · Middle';
    case 'senior':
      return 'Classes 9–12 · Senior';
    default:
      return 'All Classes 1–12';
  }
}
