import type {
  BookChapter,
  BookExerciseQA,
  SubjectBook,
  SubjectName,
} from '../types/school';
import { getSubjectsForGrade } from './curriculumData';

interface ChapterTemplate {
  title: string;
  summary: string;
  keyConcepts: string[];
  formulasOrRules: string[];
  exercises: Array<{
    question: string;
    hint: string;
    stepByStepAnswer: string[];
    finalAnswer: string;
  }>;
}

function toChapters(
  bookPrefix: string,
  templates: ChapterTemplate[]
): BookChapter[] {
  return templates.map((tpl, cIdx) => {
    const chNum = cIdx + 1;
    const exercises: BookExerciseQA[] = tpl.exercises.map((ex, qIdx) => ({
      id: `${bookPrefix}-ch${chNum}-q${qIdx + 1}`,
      questionNumber: `Ex ${chNum}.${qIdx + 1}`,
      question: ex.question,
      hint: ex.hint,
      stepByStepAnswer: ex.stepByStepAnswer,
      finalAnswer: ex.finalAnswer,
    }));
    return {
      id: `${bookPrefix}-ch${chNum}`,
      chapterNumber: chNum,
      title: tpl.title,
      summary: tpl.summary,
      keyConcepts: tpl.keyConcepts,
      formulasOrRules: tpl.formulasOrRules,
      exercises,
    };
  });
}

export interface AllIndiaBoardInfo {
  id: 'ncert_cbse' | 'state_scert' | 'icse_isc' | 'nios';
  shortLabel: string;
  fullName: string;
  coverageNote: string;
}

export const ALL_INDIA_BOARDS: AllIndiaBoardInfo[] = [
  {
    id: 'ncert_cbse',
    shortLabel: 'NCERT / CBSE',
    fullName: 'All-India NCERT / CBSE / KVS / NVS Curriculum',
    coverageNote:
      'NEP-2020 National Textbook Standard (Class 1 to 12 · All India)',
  },
  {
    id: 'state_scert',
    shortLabel: 'State Boards (SCERT)',
    fullName: 'All-India State Boards & SCERT Syllabus',
    coverageNote:
      'UPMSP, BSEB, MSBSHSE, WBBSE, TNSB, SCERT TG/AP, GSEB, KSEEB, Kerala, PSEB, RBSE, MPBSE',
  },
  {
    id: 'icse_isc',
    shortLabel: 'ICSE / ISC',
    fullName: 'CISCE All-India ICSE (1–10) & ISC (11–12)',
    coverageNote: 'Concept-deep national curriculum aligned across all subjects',
  },
  {
    id: 'nios',
    shortLabel: 'NIOS',
    fullName: 'National Institute of Open Schooling (All India)',
    coverageNote: 'Flexible Class 1–12 national open schooling books & solutions',
  },
];

function getBookMetadata(grade: number, subject: SubjectName): {
  bookTitle: string;
  subtitle: string;
  nationalBookSeries: string;
  boardsAligned: string;
} {
  const prefix = `All-India Class ${grade}`;
  const boardsAligned = 'NCERT / CBSE · State SCERT · ICSE / ISC · NIOS';
  switch (subject) {
    case 'Mathematics':
      return {
        bookTitle: `${prefix} Mathematics Textbook & Solutions`,
        subtitle:
          grade <= 4
            ? 'Numbers, Arithmetic Operations, Fractions, Shapes & Measurement'
            : grade <= 8
            ? 'Integers, Rational Numbers, Algebra, Geometry & Data Handling'
            : grade <= 10
            ? 'Real Numbers, Polynomials, Quadratics, Geometry & Trigonometry'
            : 'Relations, Matrices, Calculus, Vectors & Probability',
        nationalBookSeries:
          grade <= 5
            ? 'NCERT Joyful Mathematics / State SCERT Ganit'
            : grade <= 8
            ? 'NCERT Ganita Prakash / Mathematics'
            : 'NCERT Mathematics (Part I & II) / Exemplar',
        boardsAligned,
      };
    case 'Science':
      return {
        bookTitle: `${prefix} Science Textbook & Solutions`,
        subtitle:
          grade <= 4
            ? 'Plants, Animals, Food, Water, Air & Environmental Awareness'
            : 'Matter, Chemical Changes, Biology, Force, Light & Electricity',
        nationalBookSeries:
          grade <= 5
            ? 'NCERT Our Wondrous World / EVS'
            : 'NCERT Curiosity / Vigyan (All-India Science)',
        boardsAligned,
      };
    case 'Physics':
      return {
        bookTitle: `${prefix} Physics Textbook & Solutions`,
        subtitle:
          grade <= 10
            ? 'Motion, Laws of Motion, Gravitation, Light & Electricity'
            : 'Electrostatics, Magnetism, Induction, Optics & Modern Physics',
        nationalBookSeries:
          grade <= 10
            ? 'NCERT Science (Physics Unit) / ICSE Physics'
            : 'NCERT Physics Part I & II (Bhautiki)',
        boardsAligned,
      };
    case 'Chemistry':
      return {
        bookTitle: `${prefix} Chemistry Textbook & Solutions`,
        subtitle:
          grade <= 10
            ? 'Atoms, Molecules, Chemical Equations, Acids-Bases & Carbon'
            : 'Solutions, Electrochemistry, Kinetics, Coordination & Organic Chemistry',
        nationalBookSeries:
          grade <= 10
            ? 'NCERT Science (Chemistry Unit) / ICSE Chemistry'
            : 'NCERT Chemistry Part I & II (Rasayan Vigyan)',
        boardsAligned,
      };
    case 'Biology':
      return {
        bookTitle: `${prefix} Biology Textbook & Solutions`,
        subtitle:
          grade <= 10
            ? 'Life Processes, Control & Coordination, Heredity & Ecology'
            : 'Genetics, Biotechnology, Human Physiology & Biodiversity',
        nationalBookSeries:
          grade <= 10
            ? 'NCERT Science (Biology Unit) / ICSE Biology'
            : 'NCERT Biology (Jeev Vigyan)',
        boardsAligned,
      };
    case 'English':
      return {
        bookTitle: `${prefix} English Reader, Grammar & Solutions`,
        subtitle: 'Reading Comprehension, Grammar Rules, Composition & Literature',
        nationalBookSeries:
          grade <= 5
            ? 'NCERT Mridang / Santoor'
            : grade <= 8
            ? 'NCERT Poorvi / Honeydew'
            : grade <= 10
            ? 'NCERT Beehive / First Flight'
            : 'NCERT Hornbill / Flamingo & Vistas',
        boardsAligned,
      };
    case 'Hindi':
      return {
        bookTitle: `${prefix} हिंदी पाठ्यपुस्तक एवं संपूर्ण प्रश्न-उत्तर`,
        subtitle: 'गद्य, पद्य, व्याकरण, संधि-समास, पत्र एवं अनुच्छेद लेखन',
        nationalBookSeries:
          grade <= 5
            ? 'NCERT सारंगी / वीणा (Sarangi / Veena)'
            : grade <= 8
            ? 'NCERT मल्हार / वसंत (Malhar / Vasant)'
            : grade <= 10
            ? 'NCERT क्षितिज / स्पर्श (Kshitij / Sparsh)'
            : 'NCERT आरोह / अंतरा (Aroh / Antra)',
        boardsAligned,
      };
    case 'Social Science':
      return {
        bookTitle: `${prefix} Social Science Textbook & Solutions`,
        subtitle: 'History, Geography, Civics, Constitution & Economics',
        nationalBookSeries:
          grade <= 8
            ? 'NCERT Exploring Society: India & Beyond'
            : grade <= 10
            ? 'NCERT India & Contemporary World / Democratic Politics'
            : 'NCERT Themes in Indian History / Indian Constitution at Work',
        boardsAligned,
      };
    case 'Computer Science':
      return {
        bookTitle: `${prefix} Computer Science Textbook & Solutions`,
        subtitle:
          grade <= 4
            ? 'Computer Parts, Keyboard, Mouse, Paint & Digital Safety'
            : grade <= 8
            ? 'Binary Logic, Flowcharts, HTML/CSS & Python Programming'
            : 'Python Data Structures, SQL Databases, Boolean Algebra & Networks',
        nationalBookSeries:
          grade <= 8
            ? 'NCERT / CBSE Coding & Digital Literacy'
            : 'NCERT Computer Science & Informatics Practices (Python + SQL)',
        boardsAligned,
      };
    case 'Commerce & Economics':
      return {
        bookTitle: `${prefix} Commerce, Accountancy & Economics Solutions`,
        subtitle:
          'Micro & Macroeconomics, National Income, Accounting & Business Finance',
        nationalBookSeries:
          'NCERT Accountancy, Business Studies & Indian Economic Development',
        boardsAligned,
      };
  }
}

function buildTemplatesFor(
  grade: number,
  subject: SubjectName
): ChapterTemplate[] {
  const n1 = grade * 12 + 15;
  const n2 = grade * 7 + 8;

  if (subject === 'Mathematics') {
    if (grade <= 4) {
      return [
        {
          title: `Numbers, Place Value & Mental Arithmetic (Class ${grade})`,
          summary:
            'Learn how digits form 2-digit, 3-digit, and 4-digit numbers using Ones, Tens, Hundreds, and Thousands places, along with quick mental addition and subtraction.',
          keyConcepts: [
            'Place Value = Digit × Value of its place (1, 10, 100, 1000)',
            'Expanded Form breaks a number into sum of place values',
            'Carry-over during addition when a column total reaches 10 or more',
          ],
          formulasOrRules: [
            'Expanded form of 438 = 400 + 30 + 8',
            'Sum of two numbers: align Ones under Ones and Tens under Tens',
          ],
          exercises: [
            {
              question: `Write ${n1 + 200} in expanded form and state the place value of each digit.`,
              hint: 'Separate Hundreds, Tens, and Ones places carefully.',
              stepByStepAnswer: [
                `Step 1: Break ${n1 + 200} into Hundreds, Tens, and Ones.`,
                `Step 2: Hundreds digit = ${Math.floor((n1 + 200) / 100)} → ${Math.floor((n1 + 200) / 100) * 100}.`,
                `Step 3: Remaining Tens = ${Math.floor(((n1 + 200) % 100) / 10) * 10} and Ones = ${(n1 + 200) % 10}.`,
              ],
              finalAnswer: `${Math.floor((n1 + 200) / 100) * 100} + ${Math.floor(((n1 + 200) % 100) / 10) * 10} + ${(n1 + 200) % 10}`,
            },
            {
              question: `A school library in Class ${grade} has ${n1} storybooks and receives ${n2} new books. Find the total number of books.`,
              hint: 'Add the existing books and the newly arrived books.',
              stepByStepAnswer: [
                `Step 1: Existing storybooks = ${n1}`,
                `Step 2: New books received = ${n2}`,
                `Step 3: Total books = ${n1} + ${n2} = ${n1 + n2}`,
              ],
              finalAnswer: `${n1 + n2} books`,
            },
            {
              question: `Multiply ${grade + 4} by 6 using repeated addition or multiplication tables.`,
              hint: `Add ${grade + 4} six times or recall the table of 6.`,
              stepByStepAnswer: [
                `Step 1: ${grade + 4} × 6 means 6 groups of ${grade + 4}.`,
                `Step 2: Calculate ${grade + 4} × 6 = ${(grade + 4) * 6}.`,
              ],
              finalAnswer: `${(grade + 4) * 6}`,
            },
          ],
        },
        {
          title: 'Fractions, Time & Money Basics',
          summary:
            'Understand equal parts of a whole (halves, quarters, thirds), reading hours and minutes on an analog clock, and solving everyday rupee-paisa bills.',
          keyConcepts: [
            'Numerator = shaded or chosen parts; Denominator = total equal parts',
            '1 Hour = 60 Minutes; 1 Rupee = 100 Paise',
          ],
          formulasOrRules: [
            'Fraction = Selected Parts / Total Equal Parts',
            'Change Left = Money Paid − Total Bill Cost',
          ],
          exercises: [
            {
              question:
                'A chocolate bar has 8 equal squares. Ananya eats 3 squares and gives 2 to her friend. What fraction of the chocolate bar is left?',
              hint: 'First add eaten/shared squares, then subtract from 8.',
              stepByStepAnswer: [
                'Step 1: Total equal squares = 8',
                'Step 2: Squares eaten or shared = 3 + 2 = 5',
                'Step 3: Remaining squares = 8 − 5 = 3, so remaining fraction = 3/8.',
              ],
              finalAnswer: '3/8',
            },
            {
              question: `Rohan buys a notebook for ₹${25 + grade * 5} and a pen for ₹15. If he gives a ₹100 note, how much change should he get back?`,
              hint: 'Find total cost first, then subtract from ₹100.',
              stepByStepAnswer: [
                `Step 1: Total cost = ${25 + grade * 5} + 15 = ₹${40 + grade * 5}`,
                `Step 2: Change = 100 − ${40 + grade * 5} = ₹${60 - grade * 5}`,
              ],
              finalAnswer: `₹${60 - grade * 5}`,
            },
            {
              question: 'How many minutes are there in 2 hours and 15 minutes?',
              hint: 'Convert 2 hours into minutes using 1 hour = 60 minutes.',
              stepByStepAnswer: [
                'Step 1: 2 hours = 2 × 60 = 120 minutes',
                'Step 2: Add extra 15 minutes: 120 + 15 = 135 minutes',
              ],
              finalAnswer: '135 minutes',
            },
          ],
        },
        {
          title: 'Shapes, Perimeter & Patterns',
          summary:
            'Identify 2D shapes (square, rectangle, triangle, circle), find the boundary length (perimeter) of polygons, and predict growing number patterns.',
          keyConcepts: [
            'Square has 4 equal sides; Rectangle has equal opposite sides',
            'Perimeter is the total distance around the outside boundary',
          ],
          formulasOrRules: [
            'Perimeter of Square = 4 × side',
            'Perimeter of Rectangle = 2 × (length + breadth)',
          ],
          exercises: [
            {
              question: `Find the perimeter of a square notebook whose each side measures ${grade + 8} cm.`,
              hint: 'Multiply the length of one side by 4.',
              stepByStepAnswer: [
                `Step 1: Side of square = ${grade + 8} cm`,
                `Step 2: Perimeter = 4 × ${grade + 8} = ${(grade + 8) * 4} cm`,
              ],
              finalAnswer: `${(grade + 8) * 4} cm`,
            },
            {
              question: 'Complete the pattern: 5, 10, 15, 20, ___, ___.',
              hint: 'Notice how much is added to reach each next number.',
              stepByStepAnswer: [
                'Step 1: Rule is +5 at every step (10 − 5 = 5).',
                'Step 2: 20 + 5 = 25, and 25 + 5 = 30.',
              ],
              finalAnswer: '25, 30',
            },
            {
              question: 'Find the perimeter of a rectangle of length 12 cm and breadth 7 cm.',
              hint: 'Add length and breadth, then double the sum.',
              stepByStepAnswer: [
                'Step 1: Length + Breadth = 12 + 7 = 19 cm',
                'Step 2: Perimeter = 2 × 19 = 38 cm',
              ],
              finalAnswer: '38 cm',
            },
          ],
        },
      ];
    }

    if (grade <= 8) {
      return [
        {
          title: `Integers, Fractions & Rational Numbers (Class ${grade})`,
          summary:
            'Master operations on positive and negative integers, properties of rational numbers (closure, commutativity, distributivity), and simplification using BODMAS.',
          keyConcepts: [
            'Additive inverse of a/b is −a/b; Multiplicative inverse is b/a (a ≠ 0)',
            'Product of two negative integers is always positive',
          ],
          formulasOrRules: [
            'a × (b + c) = (a × b) + (a × c)  [Distributive Property]',
            '(−a) × (−b) = +ab',
          ],
          exercises: [
            {
              question: `Evaluate: (−12) × 5 + (−12) × ${grade}`,
              hint: 'Use the distributive property by taking (−12) common.',
              stepByStepAnswer: [
                `Step 1: Factor out (−12): (−12) × (5 + ${grade})`,
                `Step 2: Inside brackets: 5 + ${grade} = ${5 + grade}`,
                `Step 3: Multiply: (−12) × ${5 + grade} = ${-12 * (5 + grade)}`,
              ],
              finalAnswer: `${-12 * (5 + grade)}`,
            },
            {
              question: 'Simplify: 3/4 + 5/6 − 1/2',
              hint: 'Take the LCM of denominators 4, 6, and 2 (which is 12).',
              stepByStepAnswer: [
                'Step 1: LCM(4, 6, 2) = 12',
                'Step 2: Convert fractions: 9/12 + 10/12 − 6/12',
                'Step 3: Combine numerators: (9 + 10 − 6)/12 = 13/12',
              ],
              finalAnswer: '13/12 (or 1 whole 1/12)',
            },
            {
              question: 'Find the multiplicative inverse of −7/11.',
              hint: 'Swap numerator and denominator while keeping the negative sign.',
              stepByStepAnswer: [
                'Step 1: Reciprocal of a/b is b/a so their product equals 1.',
                'Step 2: (−7/11) × (−11/7) = 1.',
              ],
              finalAnswer: '−11/7',
            },
          ],
        },
        {
          title: 'Linear Equations in One Variable & Word Problems',
          summary:
            'Translate real-world statements into algebraic equations, transpose terms across the equals sign, and verify solutions by substitution.',
          keyConcepts: [
            'Transposing + changes to −, and × changes to ÷ across the = sign',
            'Always substitute x back into LHS and RHS to verify',
          ],
          formulasOrRules: [
            'ax + b = c  ⇒  x = (c − b) / a',
            'Sum of two consecutive integers = x + (x + 1) = 2x + 1',
          ],
          exercises: [
            {
              question: `Solve for x: 4x − 7 = ${4 * (grade + 3) - 7}`,
              hint: 'First transpose −7 to the right side as +7.',
              stepByStepAnswer: [
                `Step 1: 4x = ${4 * (grade + 3) - 7} + 7 = ${4 * (grade + 3)}`,
                `Step 2: Divide both sides by 4: x = ${4 * (grade + 3)} / 4 = ${grade + 3}`,
              ],
              finalAnswer: `x = ${grade + 3}`,
            },
            {
              question:
                'The sum of three consecutive integers is 48. Find all three integers.',
              hint: 'Let the three consecutive integers be x, x + 1, and x + 2.',
              stepByStepAnswer: [
                'Step 1: x + (x + 1) + (x + 2) = 48 ⇒ 3x + 3 = 48',
                'Step 2: 3x = 45 ⇒ x = 15',
                'Step 3: The integers are 15, 16, and 17.',
              ],
              finalAnswer: '15, 16, 17',
            },
            {
              question:
                'The perimeter of a rectangle is 52 cm. If its length is 4 cm more than its breadth, find the dimensions.',
              hint: 'Let breadth = b and length = b + 4.',
              stepByStepAnswer: [
                'Step 1: 2(b + b + 4) = 52 ⇒ 2(2b + 4) = 52',
                'Step 2: 2b + 4 = 26 ⇒ 2b = 22 ⇒ b = 11 cm',
                'Step 3: Length = 11 + 4 = 15 cm.',
              ],
              finalAnswer: 'Breadth = 11 cm, Length = 15 cm',
            },
          ],
        },
        {
          title: 'Mensuration, Area & Data Handling',
          summary:
            'Calculate area and perimeter of triangles, parallelograms, circles, and cuboids, plus find arithmetic mean and median of datasets.',
          keyConcepts: [
            'Area measures surface enclosed in square units (cm², m²)',
            'Mean = Sum of all observations ÷ Total number of observations',
          ],
          formulasOrRules: [
            'Area of Triangle = (1/2) × base × height',
            'Area of Circle = πr²; Circumference = 2πr',
          ],
          exercises: [
            {
              question: 'Find the area of a circle whose radius is 7 cm (use π = 22/7).',
              hint: 'Substitute r = 7 into πr².',
              stepByStepAnswer: [
                'Step 1: Area = (22/7) × 7 × 7',
                'Step 2: Cancel one 7: Area = 22 × 7 = 154 cm²',
              ],
              finalAnswer: '154 cm²',
            },
            {
              question: 'Find the mean of the quiz marks: 14, 18, 20, 16, 22.',
              hint: 'Sum all 5 values and divide by 5.',
              stepByStepAnswer: [
                'Step 1: Sum = 14 + 18 + 20 + 16 + 22 = 90',
                'Step 2: Mean = 90 ÷ 5 = 18',
              ],
              finalAnswer: '18',
            },
            {
              question: 'A cuboid water tank is 5 m long, 4 m wide, and 3 m high. Find its volume.',
              hint: 'Volume of cuboid = l × b × h.',
              stepByStepAnswer: [
                'Step 1: Volume = 5 × 4 × 3 = 60 m³',
              ],
              finalAnswer: '60 m³',
            },
          ],
        },
      ];
    }

    if (grade <= 10) {
      return [
        {
          title: 'Polynomials & Quadratic Equations',
          summary:
            'Explore zeroes of polynomials, relationship between roots and coefficients, factorization by splitting the middle term, and the quadratic formula.',
          keyConcepts: [
            'For ax² + bx + c = 0, sum of roots α + β = −b/a and product αβ = c/a',
            'Discriminant D = b² − 4ac decides the nature of roots',
          ],
          formulasOrRules: [
            'x = (−b ± √(b² − 4ac)) / 2a',
            'D > 0: two distinct real roots | D = 0: two equal real roots | D < 0: no real roots',
          ],
          exercises: [
            {
              question: 'Find the roots of the quadratic equation 2x² − 7x + 3 = 0.',
              hint: 'Split −7x into −6x − x since 2 × 3 = 6.',
              stepByStepAnswer: [
                'Step 1: 2x² − 6x − x + 3 = 0',
                'Step 2: 2x(x − 3) − 1(x − 3) = 0 ⇒ (2x − 1)(x − 3) = 0',
                'Step 3: x = 1/2 or x = 3',
              ],
              finalAnswer: 'x = 1/2, 3',
            },
            {
              question: 'For what value of k does x² + kx + 16 = 0 have equal real roots?',
              hint: 'Set Discriminant D = b² − 4ac = 0.',
              stepByStepAnswer: [
                'Step 1: a = 1, b = k, c = 16',
                'Step 2: D = k² − 4(1)(16) = 0 ⇒ k² = 64',
                'Step 3: k = ±8',
              ],
              finalAnswer: 'k = 8 or k = −8',
            },
            {
              question: 'Find the zeroes of p(x) = x² − 5x + 6 and verify α + β = −b/a.',
              hint: 'Factorize (x − 2)(x − 3).',
              stepByStepAnswer: [
                'Step 1: x² − 5x + 6 = (x − 2)(x − 3) = 0 ⇒ zeroes are α = 2, β = 3.',
                'Step 2: α + β = 2 + 3 = 5, and −b/a = −(−5)/1 = 5 (Verified).',
              ],
              finalAnswer: 'Zeroes: 2, 3',
            },
          ],
        },
        {
          title: 'Trigonometry Ratios & Identities',
          summary:
            'Understand sine, cosine, tangent in right-angled triangles, standard angle values (0°, 30°, 45°, 60°, 90°), and fundamental Pythagorean identities.',
          keyConcepts: [
            'sin θ = Perpendicular / Hypotenuse, cos θ = Base / Hypotenuse',
            'tan θ = sin θ / cos θ',
          ],
          formulasOrRules: [
            'sin²θ + cos²θ = 1',
            '1 + tan²θ = sec²θ  |  1 + cot²θ = cosec²θ',
          ],
          exercises: [
            {
              question: 'Evaluate: sin 60° cos 30° + sin 30° cos 60°.',
              hint: 'sin 60° = cos 30° = √3/2 and sin 30° = cos 60° = 1/2.',
              stepByStepAnswer: [
                'Step 1: (√3/2)(√3/2) + (1/2)(1/2)',
                'Step 2: 3/4 + 1/4 = 4/4 = 1',
              ],
              finalAnswer: '1',
            },
            {
              question: 'If sin A = 3/5 in a right triangle, find cos A and tan A.',
              hint: 'Use Base = √(Hypotenuse² − Perpendicular²).',
              stepByStepAnswer: [
                'Step 1: Perpendicular = 3k, Hypotenuse = 5k ⇒ Base = √(25 − 9)k = 4k.',
                'Step 2: cos A = Base/Hyp = 4/5; tan A = Perp/Base = 3/4.',
              ],
              finalAnswer: 'cos A = 4/5, tan A = 3/4',
            },
            {
              question: 'Prove that (1 − cos²θ) sec²θ = tan²θ.',
              hint: 'Replace 1 − cos²θ with sin²θ and sec²θ with 1/cos²θ.',
              stepByStepAnswer: [
                'Step 1: LHS = sin²θ · (1 / cos²θ)',
                'Step 2: = sin²θ / cos²θ = tan²θ = RHS.',
              ],
              finalAnswer: 'Proved: tan²θ',
            },
          ],
        },
        {
          title: 'Coordinate Geometry & Triangles',
          summary:
            'Compute distance between two points, midpoint and section coordinates, and apply Pythagoras and Thales (Basic Proportionality) theorems.',
          keyConcepts: [
            'Distance between P(x₁, y₁) and Q(x₂, y₂) comes from Pythagoras theorem',
            'Midpoint averages x-coordinates and y-coordinates separately',
          ],
          formulasOrRules: [
            'Distance d = √((x₂ − x₁)² + (y₂ − y₁)²)',
            'Midpoint M = ((x₁ + x₂)/2, (y₁ + y₂)/2)',
          ],
          exercises: [
            {
              question: 'Find the distance between A(2, 3) and B(6, 6).',
              hint: 'Plug x₁=2, y₁=3, x₂=6, y₂=6 into the distance formula.',
              stepByStepAnswer: [
                'Step 1: Δx = 6 − 2 = 4, Δy = 6 − 3 = 3',
                'Step 2: d = √(4² + 3²) = √(16 + 9) = √25 = 5 units',
              ],
              finalAnswer: '5 units',
            },
            {
              question: 'Find the midpoint of the line segment joining (−4, 7) and (8, −3).',
              hint: 'Average the x values and average the y values.',
              stepByStepAnswer: [
                'Step 1: x = (−4 + 8)/2 = 4/2 = 2',
                'Step 2: y = (7 + (−3))/2 = 4/2 = 2',
              ],
              finalAnswer: '(2, 2)',
            },
            {
              question: 'A ladder 13 m long reaches a window 12 m above the ground. How far is its foot from the wall?',
              hint: 'Use right triangle: wall² + ground² = ladder².',
              stepByStepAnswer: [
                'Step 1: ground² = 13² − 12² = 169 − 144 = 25',
                'Step 2: ground distance = √25 = 5 m',
              ],
              finalAnswer: '5 m',
            },
          ],
        },
      ];
    }

    return [
      {
        title: `Matrices, Determinants & Relations (Class ${grade})`,
        summary:
          'Study matrix addition, multiplication, transpose, determinants of 2×2 and 3×3 matrices, and inverse using adjoints.',
        keyConcepts: [
          'Matrix multiplication AB is defined when columns of A equal rows of B',
          'A square matrix A is invertible iff |A| ≠ 0',
        ],
        formulasOrRules: [
          '|[a, b], [c, d]| = ad − bc',
          'A⁻¹ = (1 / |A|) · adj(A)',
        ],
        exercises: [
          {
            question: 'Find the determinant of matrix A = [[5, 3], [2, 4]].',
            hint: 'Use ad − bc.',
            stepByStepAnswer: [
              'Step 1: |A| = (5 × 4) − (3 × 2)',
              'Step 2: |A| = 20 − 6 = 14',
            ],
            finalAnswer: '14',
          },
          {
            question: 'Find the inverse of A = [[2, 1], [5, 3]].',
            hint: 'Compute |A| first, then swap diagonal elements and negate off-diagonal elements.',
            stepByStepAnswer: [
              'Step 1: |A| = (2)(3) − (1)(5) = 6 − 5 = 1.',
              'Step 2: adj(A) = [[3, −1], [−5, 2]].',
              'Step 3: A⁻¹ = (1/1)·adj(A) = [[3, −1], [−5, 2]].',
            ],
            finalAnswer: '[[3, −1], [−5, 2]]',
          },
          {
            question: 'If R = {(1,1), (2,2), (3,3), (1,2)} on {1,2,3}, check whether R is reflexive and symmetric.',
            hint: 'Check all (a,a) for reflexive and whether (2,1) exists for symmetric.',
            stepByStepAnswer: [
              'Step 1: (1,1), (2,2), (3,3) ∈ R, so R is reflexive.',
              'Step 2: (1,2) ∈ R but (2,1) ∉ R, so R is NOT symmetric.',
            ],
            finalAnswer: 'Reflexive: Yes, Symmetric: No',
          },
        ],
      },
      {
        title: 'Differential & Integral Calculus',
        summary:
          'Apply limits, chain rule, product rule, maxima-minima, and definite/indefinite integration to polynomial, trigonometric, and exponential functions.',
        keyConcepts: [
          'Derivative gives instantaneous rate of change / slope of tangent',
          'Integration is the reverse process of differentiation and gives area under curves',
        ],
        formulasOrRules: [
          'd/dx (xⁿ) = n·xⁿ⁻¹  |  d/dx (sin x) = cos x',
          '∫ xⁿ dx = xⁿ⁺¹ / (n + 1) + C  (n ≠ −1)',
        ],
        exercises: [
          {
            question: 'Differentiate y = 3x⁴ − 5x² + 7 with respect to x.',
            hint: 'Apply power rule term by term; derivative of a constant is 0.',
            stepByStepAnswer: [
              'Step 1: d/dx(3x⁴) = 12x³',
              'Step 2: d/dx(−5x²) = −10x, and d/dx(7) = 0',
              'Step 3: dy/dx = 12x³ − 10x',
            ],
            finalAnswer: '12x³ − 10x',
          },
          {
            question: 'Evaluate the definite integral ∫₀² (3x² + 2x) dx.',
            hint: 'Find antiderivative x³ + x² and evaluate from 0 to 2.',
            stepByStepAnswer: [
              'Step 1: ∫(3x² + 2x) dx = x³ + x²',
              'Step 2: At x = 2: 2³ + 2² = 8 + 4 = 12; at x = 0: 0.',
              'Step 3: 12 − 0 = 12',
            ],
            finalAnswer: '12',
          },
          {
            question: 'Find the stationary point (minimum) of f(x) = x² − 6x + 11.',
            hint: 'Solve f′(x) = 0.',
            stepByStepAnswer: [
              'Step 1: f′(x) = 2x − 6 = 0 ⇒ x = 3.',
              'Step 2: f″(3) = 2 > 0, so x = 3 gives minimum value f(3) = 9 − 18 + 11 = 2.',
            ],
            finalAnswer: 'Minimum at x = 3, f(3) = 2',
          },
        ],
      },
      {
        title: 'Probability & Vectors',
        summary:
          'Compute conditional probability, Bayes theorem basics, and dot/cross products of 3D vectors.',
        keyConcepts: [
          'P(A|B) = P(A ∩ B) / P(B)',
          'Two non-zero vectors a and b are perpendicular iff a · b = 0',
        ],
        formulasOrRules: [
          'a · b = |a||b| cos θ = a₁b₁ + a₂b₂ + a₃b₃',
          'P(A ∪ B) = P(A) + P(B) − P(A ∩ B)',
        ],
        exercises: [
          {
            question: 'Find the dot product of a = 2i + 3j − k and b = 4i − j + 5k.',
            hint: 'Multiply corresponding i, j, k components and add them.',
            stepByStepAnswer: [
              'Step 1: a · b = (2)(4) + (3)(−1) + (−1)(5)',
              'Step 2: = 8 − 3 − 5 = 0 (Vectors are perpendicular!).',
            ],
            finalAnswer: '0 (Perpendicular)',
          },
          {
            question: 'A fair die is rolled once. Given that the number is even, find the probability it is greater than 3.',
            hint: 'Even sample space B = {2, 4, 6}; outcomes > 3 in B are {4, 6}.',
            stepByStepAnswer: [
              'Step 1: P(B) = 3/6, and A ∩ B = {4, 6} ⇒ P(A ∩ B) = 2/6.',
              'Step 2: P(A|B) = (2/6) / (3/6) = 2/3.',
            ],
            finalAnswer: '2/3',
          },
          {
            question: 'Find the magnitude of vector v = 3i + 4j + 12k.',
            hint: '|v| = √(x² + y² + z²).',
            stepByStepAnswer: [
              'Step 1: |v| = √(3² + 4² + 12²) = √(9 + 16 + 144) = √169 = 13.',
            ],
            finalAnswer: '13',
          },
        ],
      },
    ];
  }

  if (subject === 'Physics') {
    return [
      {
        title: `Motion, Force & Laws of Motion (Class ${grade})`,
        summary:
          'Understand distance vs displacement, uniform acceleration, Newton’s three laws of motion, inertia, and conservation of momentum.',
        keyConcepts: [
          'Speed is scalar; Velocity has both magnitude and direction',
          'Force equals mass times acceleration (Newton’s Second Law)',
        ],
        formulasOrRules: [
          'v = u + at  |  s = ut + (1/2)at²  |  v² − u² = 2as',
          'F = m · a  (Unit: Newton, N)',
        ],
        exercises: [
          {
            question: 'A train starts from rest and attains a velocity of 20 m/s in 10 seconds. Find its acceleration.',
            hint: 'Initial velocity u = 0, v = 20 m/s, t = 10 s.',
            stepByStepAnswer: [
              'Step 1: Use a = (v − u) / t',
              'Step 2: a = (20 − 0) / 10 = 2 m/s²',
            ],
            finalAnswer: '2 m/s²',
          },
          {
            question: `What force is needed to accelerate a ${grade + 2} kg block at 4 m/s²?`,
            hint: 'Apply Newton Second Law: F = m × a.',
            stepByStepAnswer: [
              `Step 1: Mass m = ${grade + 2} kg, Acceleration a = 4 m/s²`,
              `Step 2: F = ${grade + 2} × 4 = ${(grade + 2) * 4} N`,
            ],
            finalAnswer: `${(grade + 2) * 4} N`,
          },
          {
            question: 'Why do passengers lean forward when a moving bus stops suddenly?',
            hint: 'Think about inertia of motion (Newton First Law).',
            stepByStepAnswer: [
              'Step 1: Lower body in contact with the seat stops along with the bus.',
              'Step 2: Upper body tends to remain in motion due to inertia of motion, causing a forward lean.',
            ],
            finalAnswer: 'Due to Inertia of Motion (Newton First Law)',
          },
        ],
      },
      {
        title: 'Electricity, Ohm’s Law & Circuits',
        summary:
          'Learn electric current, potential difference, Ohm’s Law, series vs parallel resistor combinations, and electrical power.',
        keyConcepts: [
          'Current flows from higher potential to lower potential (measured in Amperes)',
          'Series shares same current; Parallel shares same voltage',
        ],
        formulasOrRules: [
          'V = I · R  (Ohm’s Law)',
          'R_series = R₁ + R₂  |  1/R_parallel = 1/R₁ + 1/R₂  |  P = V · I',
        ],
        exercises: [
          {
            question: 'An electric heater draws a current of 5 A from a 220 V supply. Find the resistance of its coil.',
            hint: 'Rearrange V = I·R to R = V / I.',
            stepByStepAnswer: [
              'Step 1: V = 220 V, I = 5 A',
              'Step 2: R = 220 / 5 = 44 Ω',
            ],
            finalAnswer: '44 Ω',
          },
          {
            question: 'Two resistors of 6 Ω and 3 Ω are connected in parallel. Find their equivalent resistance.',
            hint: 'Use 1/Rp = 1/6 + 1/3.',
            stepByStepAnswer: [
              'Step 1: 1/Rp = 1/6 + 2/6 = 3/6 = 1/2',
              'Step 2: Rp = 2 Ω',
            ],
            finalAnswer: '2 Ω',
          },
          {
            question: 'Calculate the power consumed by a bulb rated 220 V drawing 0.5 A current.',
            hint: 'Power P = V × I.',
            stepByStepAnswer: [
              'Step 1: P = 220 × 0.5 = 110 Watts',
            ],
            finalAnswer: '110 W',
          },
        ],
      },
      {
        title: 'Light: Reflection, Refraction & Lenses',
        summary:
          'Study laws of reflection, concave and convex mirrors, Snell’s law of refraction, and focal length power of lenses.',
        keyConcepts: [
          'Angle of incidence equals angle of reflection (∠i = ∠r)',
          'Convex lens converges light; Concave lens diverges light',
        ],
        formulasOrRules: [
          'Mirror formula: 1/f = 1/v + 1/u',
          'Lens formula: 1/f = 1/v − 1/u  |  Power P = 1 / f(in meters)',
        ],
        exercises: [
          {
            question: 'Find the power of a convex lens whose focal length is +25 cm.',
            hint: 'Convert 25 cm to meters (0.25 m) before computing P = 1/f.',
            stepByStepAnswer: [
              'Step 1: f = +25 cm = +0.25 m',
              'Step 2: P = 1 / 0.25 = +4 Dioptres (+4 D)',
            ],
            finalAnswer: '+4 D',
          },
          {
            question: 'Light travels from air into glass (refractive index 1.5). If speed in air is 3×10⁸ m/s, find speed in glass.',
            hint: 'v = c / n.',
            stepByStepAnswer: [
              'Step 1: v = (3 × 10⁸) / 1.5 = 2 × 10⁸ m/s',
            ],
            finalAnswer: '2 × 10⁸ m/s',
          },
          {
            question: 'Which mirror is used as a rear-view mirror in vehicles and why?',
            hint: 'Drivers need a wide field of view and upright images.',
            stepByStepAnswer: [
              'Step 1: Convex mirror always forms a virtual, erect, and diminished image.',
              'Step 2: Its outward curve gives a much wider field of view of traffic behind.',
            ],
            finalAnswer: 'Convex mirror (erect image & wider field of view)',
          },
        ],
      },
    ];
  }

  if (subject === 'Science') {
    if (grade >= 5) {
      return [
        {
          title: `Physical & Chemical Changes, Acids & Bases (Class ${grade})`,
          summary:
            'Distinguish reversible physical changes from irreversible chemical changes, test acids and bases using litmus and turmeric indicators, and write neutralization reactions.',
          keyConcepts: [
            'Acids turn blue litmus red; Bases turn red litmus blue',
            'Neutralization produces salt, water, and releases heat',
          ],
          formulasOrRules: [
            'Acid + Base → Salt + Water (+ Heat)',
            'Rusting requires both Oxygen and Water (moisture)',
          ],
          exercises: [
            {
              question: 'Why is burning of paper a chemical change while tearing paper is a physical change?',
              hint: 'Check whether a new substance is formed.',
              stepByStepAnswer: [
                'Step 1: Tearing paper only changes size/shape; no new substance forms (physical change).',
                'Step 2: Burning produces ash, smoke, and gases with new properties (chemical change).',
              ],
              finalAnswer: 'Burning forms new substances; tearing changes only shape',
            },
            {
              question: 'How does turmeric paste behave when soap water is dropped on it?',
              hint: 'Soap solution is basic in nature.',
              stepByStepAnswer: [
                'Step 1: Turmeric is a natural acid-base indicator.',
                'Step 2: In a basic solution (soap), yellow turmeric turns reddish-brown.',
              ],
              finalAnswer: 'Turns reddish-brown',
            },
            {
              question: 'Write a common household use of Milk of Magnesia (Magnesium Hydroxide).',
              hint: 'It is a mild base used for indigestion.',
              stepByStepAnswer: [
                'Step 1: Excess hydrochloric acid in the stomach causes acidity.',
                'Step 2: Milk of Magnesia acts as an antacid to neutralize excess acid.',
              ],
              finalAnswer: 'Antacid to relieve stomach acidity',
            },
          ],
        },
        {
          title: 'Cells, Nutrition & Respiration in Organisms',
          summary:
            'Compare plant and animal cells, trace human digestion from mouth to small intestine, and understand breathing vs cellular respiration.',
          keyConcepts: [
            'Plant cells have a rigid cell wall and chloroplasts; Animal cells do not',
            'Villi in the small intestine increase surface area for nutrient absorption',
          ],
          formulasOrRules: [
            'Glucose + Oxygen → Carbon Dioxide + Water + Energy',
          ],
          exercises: [
            {
              question: 'Name two structures present in a plant cell that are absent in an animal cell.',
              hint: 'One gives shape; the other enables photosynthesis.',
              stepByStepAnswer: [
                'Step 1: Cell Wall (outer protective cellulose layer).',
                'Step 2: Chloroplasts (contain chlorophyll for photosynthesis).',
              ],
              finalAnswer: 'Cell Wall and Chloroplasts',
            },
            {
              question: 'Why do we get muscle cramps after heavy running?',
              hint: 'Think of anaerobic respiration when oxygen supply is temporarily short.',
              stepByStepAnswer: [
                'Step 1: During intense exercise, muscle cells respire anaerobically for extra energy.',
                'Step 2: Partial breakdown of glucose forms Lactic Acid, causing cramps.',
              ],
              finalAnswer: 'Accumulation of Lactic Acid from anaerobic respiration',
            },
            {
              question: 'Which enzyme in human saliva starts digesting starch in the mouth?',
              hint: 'Also called Ptyalin.',
              stepByStepAnswer: [
                'Step 1: Salivary Amylase breaks starch down into simple sugars in the mouth.',
              ],
              finalAnswer: 'Salivary Amylase',
            },
          ],
        },
        {
          title: 'Speed, Motion & Electric Circuits',
          summary:
            'Calculate average speed from distance-time graphs, draw standard electric circuit symbols, and test conductors vs insulators.',
          keyConcepts: [
            'SI unit of speed is m/s; highway speed uses km/h',
            'An electric circuit must form a closed loop for current to flow',
          ],
          formulasOrRules: [
            'Speed = Total Distance / Total Time',
            '1 km/h = 5/18 m/s',
          ],
          exercises: [
            {
              question: `A cyclist covers ${24 + grade * 2} km in 2 hours. Find the cyclist’s speed in km/h.`,
              hint: 'Divide total distance by total time.',
              stepByStepAnswer: [
                `Step 1: Distance = ${24 + grade * 2} km, Time = 2 hours`,
                `Step 2: Speed = (${24 + grade * 2}) / 2 = ${12 + grade} km/h`,
              ],
              finalAnswer: `${12 + grade} km/h`,
            },
            {
              question: 'Why are electric wires covered with plastic or rubber?',
              hint: 'Compare electrical conductivity of copper vs plastic.',
              stepByStepAnswer: [
                'Step 1: Copper inside carries current because it is a good conductor.',
                'Step 2: Plastic/rubber outside is an insulator that protects people from electric shock.',
              ],
              finalAnswer: 'Plastic is an insulator that prevents electric shock',
            },
            {
              question: 'What is the purpose of a safety fuse in household wiring?',
              hint: 'It melts when excess current flows.',
              stepByStepAnswer: [
                'Step 1: A fuse wire has a low melting point and breaks the circuit during overload or short circuit.',
              ],
              finalAnswer: 'Prevents fire/damage by breaking circuit during excess current',
            },
          ],
        },
      ];
    }

    return [
      {
        title: `Living Things, Plants & Nutrition (Class ${grade})`,
        summary:
          'Discover how plants make food using sunlight, water, and air, and learn about habitats, food chains, and balanced healthy diets.',
        keyConcepts: [
          'Living things grow, breathe, respond, and reproduce',
          'Green leaves contain chlorophyll to trap sunlight',
        ],
        formulasOrRules: [
          'Carbon Dioxide + Water —(Sunlight/Chlorophyll)→ Glucose + Oxygen',
        ],
        exercises: [
          {
            question: 'Name the four main things a green plant needs to make its food.',
            hint: 'Think of air, liquid, green pigment, and sky energy.',
            stepByStepAnswer: [
              'Step 1: Sunlight (energy) and Chlorophyll (in green leaves).',
              'Step 2: Water from roots and Carbon Dioxide from air.',
            ],
            finalAnswer: 'Sunlight, Chlorophyll, Water, and Carbon Dioxide',
          },
          {
            question: 'Why are roots important for a plant?',
            hint: 'Look at what roots hold onto and absorb underground.',
            stepByStepAnswer: [
              'Step 1: Roots fix the plant firmly in the soil.',
              'Step 2: Roots absorb water and minerals needed for growth.',
            ],
            finalAnswer: 'Anchorage in soil & absorption of water/minerals',
          },
          {
            question: 'Give two examples of energy-giving foods and two body-building foods.',
            hint: 'Carbohydrates/fats give energy; proteins build muscles.',
            stepByStepAnswer: [
              'Step 1: Energy-giving foods: Rice, Wheat, Potatoes.',
              'Step 2: Body-building foods: Pulses (Dal), Milk, Eggs.',
            ],
            finalAnswer: 'Energy: Rice, Wheat | Body-building: Pulses, Milk',
          },
        ],
      },
      {
        title: 'Air, Water & States of Matter',
        summary:
          'Explore the three states of matter (solid, liquid, gas), the water cycle (evaporation and condensation), and keeping air and water clean.',
        keyConcepts: [
          'Solids have fixed shape; Liquids flow; Gases fill any container',
          'Evaporation turns water into vapour; Condensation turns vapour back into drops',
        ],
        formulasOrRules: [
          'Water Cycle: Evaporation → Condensation → Clouds → Rain (Precipitation)',
        ],
        exercises: [
          {
            question: 'Why do water droplets appear on the outside of a cold glass of water?',
            hint: 'Think about water vapour in warm room air touching the cold glass.',
            stepByStepAnswer: [
              'Step 1: Warm air around the glass contains water vapour.',
              'Step 2: On touching the cold surface, the vapour cools and condenses into liquid droplets.',
            ],
            finalAnswer: 'Condensation of water vapour from the air',
          },
          {
            question: 'List two simple ways to save clean water at home and school.',
            hint: 'Think about taps and rainwater.',
            stepByStepAnswer: [
              'Step 1: Turn off taps tightly while brushing teeth or washing hands.',
              'Step 2: Repair leaking pipes and reuse water used for washing vegetables to water plants.',
            ],
            finalAnswer: 'Close taps tightly & reuse/harvest water',
          },
          {
            question: 'Which gas in the air do humans and animals breathe in to stay alive?',
            hint: 'It makes up about 21% of the atmosphere.',
            stepByStepAnswer: [
              'Step 1: Animals and humans inhale Oxygen during breathing.',
            ],
            finalAnswer: 'Oxygen',
          },
        ],
      },
      {
        title: 'Weather, Force & Our Solar System',
        summary:
          'Learn how Earth rotates to cause day and night, how push and pull move objects, and the planets orbiting the Sun.',
        keyConcepts: [
          'Earth completes 1 rotation in 24 hours (Day & Night)',
          'Push or Pull applied on an object is called a Force',
        ],
        formulasOrRules: [
          '1 Earth Rotation = 24 Hours | 1 Earth Revolution = 365¼ Days',
        ],
        exercises: [
          {
            question: 'What causes day and night on Earth?',
            hint: 'Does Earth spin on its own axis?',
            stepByStepAnswer: [
              'Step 1: The Earth spins (rotates) on its axis once every 24 hours.',
              'Step 2: The half facing the Sun has Day, while the half facing away has Night.',
            ],
            finalAnswer: 'Rotation of the Earth on its axis',
          },
          {
            question: 'Name the largest planet in our Solar System and the planet known as the Red Planet.',
            hint: 'One starts with J and the other with M.',
            stepByStepAnswer: [
              'Step 1: Largest planet = Jupiter.',
              'Step 2: Red Planet = Mars (due to iron oxide dust).',
            ],
            finalAnswer: 'Largest: Jupiter | Red Planet: Mars',
          },
          {
            question: 'Give one example of a push and one example of a pull in daily life.',
            hint: 'Think of doors, carts, or drawers.',
            stepByStepAnswer: [
              'Step 1: Push: Pushing a shopping cart or closing a door.',
              'Step 2: Pull: Pulling open a desk drawer or lifting a bucket with a rope.',
            ],
            finalAnswer: 'Push: Shopping cart | Pull: Opening a drawer',
          },
        ],
      },
    ];
  }

  if (subject === 'Chemistry') {
    return [
      {
        title: `Atoms, Molecules & Chemical Equations (Class ${grade})`,
        summary:
          'Understand atomic mass, mole concept, valency, writing balanced chemical equations, and types of reactions (combination, decomposition, redox).',
        keyConcepts: [
          'Law of Conservation of Mass: atoms are neither created nor destroyed',
          '1 Mole = 6.022 × 10²³ particles (Avogadro constant)',
        ],
        formulasOrRules: [
          'Number of moles n = Given Mass (g) / Molar Mass (g/mol)',
          'Oxidation = loss of electrons | Reduction = gain of electrons',
        ],
        exercises: [
          {
            question: 'Balance the chemical equation: Fe + H₂O → Fe₃O₄ + H₂.',
            hint: 'Balance Fe (3) and O (4) first, then H.',
            stepByStepAnswer: [
              'Step 1: Need 3 Fe on left and 4 O via 4 H₂O.',
              'Step 2: 4 H₂O gives 8 H atoms → 4 H₂ on right.',
              'Step 3: 3Fe + 4H₂O → Fe₃O₄ + 4H₂',
            ],
            finalAnswer: '3Fe + 4H₂O → Fe₃O₄ + 4H₂',
          },
          {
            question: 'Calculate the number of moles in 36 g of pure water (H₂O).',
            hint: 'Molar mass of H₂O = 2(1) + 16 = 18 g/mol.',
            stepByStepAnswer: [
              'Step 1: Molar mass of H₂O = 18 g/mol',
              'Step 2: n = 36 / 18 = 2 moles',
            ],
            finalAnswer: '2 moles',
          },
          {
            question: 'Find the oxidation number of Mn in KMnO₄.',
            hint: 'K is +1, each O is −2, and total charge is 0.',
            stepByStepAnswer: [
              'Step 1: (+1) + x + 4(−2) = 0',
              'Step 2: x − 7 = 0 ⇒ x = +7',
            ],
            finalAnswer: '+7',
          },
        ],
      },
      {
        title: 'Acids, Bases, Salts & pH Scale',
        summary:
          'Compare properties of acids and bases, pH scale (0–14), neutralization, and preparation of common salts like baking soda and bleaching powder.',
        keyConcepts: [
          'Acids donate H⁺(aq) ions; Bases produce OH⁻(aq) ions',
          'pH < 7 is acidic, pH = 7 is neutral, pH > 7 is basic',
        ],
        formulasOrRules: [
          'Acid + Base → Salt + Water',
          'pH = −log₁₀[H⁺]',
        ],
        exercises: [
          {
            question: 'A solution turns red litmus blue. What is its likely pH: 3, 5, 7, or 11?',
            hint: 'Only basic solutions turn red litmus paper blue.',
            stepByStepAnswer: [
              'Step 1: Red litmus turning blue indicates a basic (alkaline) solution.',
              'Step 2: Bases have pH > 7, so 11 is correct.',
            ],
            finalAnswer: '11 (Basic)',
          },
          {
            question: 'Write the chemical formula and one everyday use of Baking Soda.',
            hint: 'It is Sodium Hydrogen Carbonate.',
            stepByStepAnswer: [
              'Step 1: Formula = NaHCO₃ (Sodium Hydrogen Carbonate).',
              'Step 2: Used in antacids to neutralize stomach acidity and as baking powder in cooking.',
            ],
            finalAnswer: 'NaHCO₃ (Antacid & Baking)',
          },
          {
            question: 'Why should curd and sour substances not be kept in brass or copper vessels?',
            hint: 'Sour foods contain organic acids.',
            stepByStepAnswer: [
              'Step 1: Curd contains lactic acid which reacts with copper/brass metals.',
              'Step 2: This forms toxic metal salts that spoil the food.',
            ],
            finalAnswer: 'Acids react with metal to form harmful salts',
          },
        ],
      },
      {
        title: 'Carbon Compounds & Solutions',
        summary:
          'Explore covalent bonding in carbon, functional groups (alcohol, aldehyde, carboxylic acid), homologous series, and solution concentration.',
        keyConcepts: [
          'Carbon forms 4 covalent bonds (tetravalency) and shows catenation',
          'Alkanes: CₙH₂ₙ₊₂ | Alkenes: CₙH₂ₙ | Alkynes: CₙH₂ₙ₋₂',
        ],
        formulasOrRules: [
          'Molarity M = Moles of solute / Volume of solution (in Litres)',
        ],
        exercises: [
          {
            question: 'Write the IUPAC name and formula of the third member of the alkane series.',
            hint: 'Substitute n = 3 into CₙH₂ₙ₊₂.',
            stepByStepAnswer: [
              'Step 1: For n = 3, C₃H₂₍₃₎₊₂ = C₃H₈.',
              'Step 2: 3-carbon alkane is named Propane.',
            ],
            finalAnswer: 'Propane (C₃H₈)',
          },
          {
            question: 'Find the molarity of a solution containing 0.5 moles of NaOH in 250 mL of solution.',
            hint: 'Convert 250 mL to 0.25 L.',
            stepByStepAnswer: [
              'Step 1: Volume = 250 / 1000 = 0.25 L',
              'Step 2: Molarity = 0.5 / 0.25 = 2.0 M',
            ],
            finalAnswer: '2 M (2 mol/L)',
          },
          {
            question: 'Identify the functional group in CH₃COOH (Acetic Acid).',
            hint: 'Look at the −COOH ending.',
            stepByStepAnswer: [
              'Step 1: The −COOH group is the Carboxylic Acid functional group.',
            ],
            finalAnswer: 'Carboxylic Acid (−COOH)',
          },
        ],
      },
    ];
  }

  if (subject === 'Biology') {
    return [
      {
        title: `Life Processes, Cell Biology & Physiology (Class ${grade})`,
        summary:
          'Examine cell organelles, nutrition, aerobic vs anaerobic respiration, human heart circulation, and nephron excretion.',
        keyConcepts: [
          'Mitochondria synthesize ATP; Ribosomes synthesize proteins',
          'Human heart has 4 chambers preventing oxygenated and deoxygenated blood from mixing',
        ],
        formulasOrRules: [
          'Aerobic Respiration: C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + 38 ATP',
        ],
        exercises: [
          {
            question: 'Differentiate between Xylem and Phloem in plant transport.',
            hint: 'One carries water upward; the other carries food.',
            stepByStepAnswer: [
              'Step 1: Xylem transports water and dissolved minerals unidirectionally from roots to leaves.',
              'Step 2: Phloem transports synthesized food (sucrose) bidirectionally from leaves to all plant parts.',
            ],
            finalAnswer: 'Xylem: Water (upward) | Phloem: Food (bidirectional)',
          },
          {
            question: 'Why is the small intestine longer in herbivores than in carnivores?',
            hint: 'Plant walls contain cellulose.',
            stepByStepAnswer: [
              'Step 1: Herbivores eat grass/plants rich in cellulose, which takes longer to digest.',
              'Step 2: Carnivores eat meat, which digests much faster.',
            ],
            finalAnswer: 'To allow complete digestion of cellulose',
          },
          {
            question: 'Name the structural and functional filtration unit of the human kidney.',
            hint: 'Starts with N.',
            stepByStepAnswer: [
              'Step 1: Each kidney contains over a million microscopic Nephrons that filter urea and excess salts.',
            ],
            finalAnswer: 'Nephron',
          },
        ],
      },
      {
        title: 'Genetics, Heredity & Molecular Inheritance',
        summary:
          'Learn Mendel’s laws of dominance and segregation, monohybrid & dihybrid crosses, DNA double helix structure, and biotechnology tools.',
        keyConcepts: [
          'Dominant allele masks recessive allele in heterozygotes (Tt)',
          'Base pairing rule: A = T and G ≡ C',
        ],
        formulasOrRules: [
          'Monohybrid F₂ Phenotypic ratio = 3 : 1 | Genotypic ratio = 1 : 2 : 1',
        ],
        exercises: [
          {
            question: 'If two heterozygous tall pea plants (Tt × Tt) are crossed, what percentage of offspring will be dwarf (tt)?',
            hint: 'List the 4 Punnett square combinations: TT, Tt, Tt, tt.',
            stepByStepAnswer: [
              'Step 1: Gametes from each Tt parent are T and t.',
              'Step 2: Offspring are 1 TT : 2 Tt : 1 tt → 1 out of 4 = 25% dwarf.',
            ],
            finalAnswer: '25% (1/4)',
          },
          {
            question: 'Write the complementary DNA strand for 5′-ATGCGT-3′.',
            hint: 'Pair A with T, T with A, G with C, C with G.',
            stepByStepAnswer: [
              'Step 1: A→T, T→A, G→C, C→G, G→C, T→A',
              'Step 2: Complementary strand: 3′-TACGCA-5′',
            ],
            finalAnswer: '3′-TACGCA-5′',
          },
          {
            question: 'Name the enzyme used to cut DNA at specific sequences in genetic engineering.',
            hint: 'Often called "molecular scissors".',
            stepByStepAnswer: [
              'Step 1: Restriction Endonuclease cuts DNA at palindromic recognition sites.',
            ],
            finalAnswer: 'Restriction Endonuclease',
          },
        ],
      },
      {
        title: 'Ecology, Environment & Conservation',
        summary:
          'Study trophic levels, the 10% energy transfer law, food webs, ozone protection, and biodiversity conservation strategies.',
        keyConcepts: [
          'Energy flow in a food chain is unidirectional',
          'Only 10% of energy passes from one trophic level to the next',
        ],
        formulasOrRules: [
          'Energy at Trophic Level (n+1) = 10% of Energy at Level (n)',
        ],
        exercises: [
          {
            question: 'If plants capture 20,000 J of energy, how much energy reaches a tertiary consumer (4th trophic level)?',
            hint: 'Apply 10% rule three times: Plants → Herbivore → Primary Carnivore → Tertiary Consumer.',
            stepByStepAnswer: [
              'Step 1: Herbivore = 10% of 20,000 = 2,000 J',
              'Step 2: Primary Carnivore = 10% of 2,000 = 200 J',
              'Step 3: Tertiary Consumer = 10% of 200 = 20 J',
            ],
            finalAnswer: '20 J',
          },
          {
            question: 'Why does biological magnification increase at higher trophic levels?',
            hint: 'Non-biodegradable chemicals like DDT cannot be broken down.',
            stepByStepAnswer: [
              'Step 1: Non-biodegradable toxins stay stored in organism tissues.',
              'Step 2: Each higher predator eats many lower-level organisms, concentrating the toxin.',
            ],
            finalAnswer: 'Accumulation of non-biodegradable toxins up the food chain',
          },
          {
            question: 'Distinguish between in-situ and ex-situ conservation with one example each.',
            hint: 'In-situ = inside natural habitat; Ex-situ = outside natural habitat.',
            stepByStepAnswer: [
              'Step 1: In-situ protects species in their own forest/habitat (e.g., National Parks).',
              'Step 2: Ex-situ protects species outside (e.g., Botanical Gardens, Seed Banks).',
            ],
            finalAnswer: 'In-situ: National Park | Ex-situ: Seed Bank',
          },
        ],
      },
    ];
  }

  if (subject === 'English') {
    return [
      {
        title: `Grammar Essentials: Nouns, Tenses & Voice (Class ${grade})`,
        summary:
          'Build clear, accurate English sentences using proper parts of speech, consistent verb tenses, subject-verb agreement, and active/passive voice transformations.',
        keyConcepts: [
          'Singular subjects take singular verbs; plural subjects take plural verbs',
          'Passive Voice structure: Object + helping verb (be) + V₃ (past participle) + by + Subject',
        ],
        formulasOrRules: [
          'Present Continuous: Subject + is/am/are + V₁-ing',
          'Passive (Simple Past): Object + was/were + V₃ + by Subject',
        ],
        exercises: [
          {
            question: 'Change into Passive Voice: "The teacher praised the diligent student."',
            hint: 'Make "the diligent student" the subject and use "was praised".',
            stepByStepAnswer: [
              'Step 1: Identify Object ("the diligent student") and Verb ("praised" → simple past).',
              'Step 2: Use "was + praised" + "by the teacher".',
            ],
            finalAnswer: 'The diligent student was praised by the teacher.',
          },
          {
            question: 'Fill in the correct verb form: "Neither the captain nor the players ___ (was/were) late for assembly."',
            hint: 'With "neither...nor", the verb agrees with the nearer subject ("players").',
            stepByStepAnswer: [
              'Step 1: Nearer subject to the verb is "players" (plural).',
              'Step 2: Therefore, use the plural verb "were".',
            ],
            finalAnswer: 'were',
          },
          {
            question: 'Convert into Indirect Speech: Riya said, "I am reading my science book."',
            hint: 'Change "am reading" to "was reading" and "my" to "her".',
            stepByStepAnswer: [
              'Step 1: Remove quotation marks and add "that".',
              'Step 2: Shift present continuous to past continuous.',
            ],
            finalAnswer: 'Riya said that she was reading her science book.',
          },
        ],
      },
      {
        title: 'Reading Comprehension & Vocabulary Building',
        summary:
          'Develop strategies for skimming main ideas, inferring contextual meanings, identifying synonyms/antonyms, and summarizing passages concisely.',
        keyConcepts: [
          'Topic sentence usually summarizes the paragraph core idea',
          'Context clues around an unfamiliar word reveal its meaning',
        ],
        formulasOrRules: [
          'Summary Length ≈ 1/3rd of Original Passage (written in your own words)',
        ],
        exercises: [
          {
            question: 'Write one synonym and one antonym for the word "Diligent".',
            hint: 'Think about someone who works carefully and steadily.',
            stepByStepAnswer: [
              'Step 1: "Diligent" means hardworking and attentive.',
              'Step 2: Synonym = Hardworking / Industrious; Antonym = Lazy / Negligent.',
            ],
            finalAnswer: 'Synonym: Hardworking | Antonym: Lazy',
          },
          {
            question: 'Identify the figure of speech in: "The classroom was a buzzing beehive before the quiz."',
            hint: 'Is one thing directly called another without using "like" or "as"?',
            stepByStepAnswer: [
              'Step 1: The noisy classroom is directly compared to a beehive without "like" or "as".',
              'Step 2: Direct implied comparison is a Metaphor.',
            ],
            finalAnswer: 'Metaphor',
          },
          {
            question: 'Rearrange into a meaningful sentence: "discipline / success / key / is / to / the".',
            hint: 'Start with "Discipline".',
            stepByStepAnswer: [
              'Step 1: Subject = Discipline, Verb = is, Complement = the key to success.',
            ],
            finalAnswer: 'Discipline is the key to success.',
          },
        ],
      },
      {
        title: 'Composition: Formal Letters, Paragraphs & Notices',
        summary:
          'Structure formal applications to the Principal, descriptive paragraphs, and clear school notices with proper salutations and date formatting.',
        keyConcepts: [
          'Formal letters require Sender Address, Date, Receiver, Subject, Salutation, Body, and Sign-off',
          'Keep paragraphs unified around one clear theme',
        ],
        formulasOrRules: [
          'Format: Sender → Date → Receiver → Subject → Body (3 parts) → Yours sincerely',
        ],
        exercises: [
          {
            question: 'Write a crisp 1-line Subject line for a letter requesting library membership.',
            hint: 'Keep it under 8–10 words and state the purpose directly.',
            stepByStepAnswer: [
              'Step 1: State action + purpose clearly without full-stop clutter.',
            ],
            finalAnswer: 'Subject: Request for Issue of School Library Membership Card',
          },
          {
            question: 'What are the 3 essential parts of a good descriptive paragraph?',
            hint: 'Think of beginning, middle, and ending.',
            stepByStepAnswer: [
              'Step 1: Topic Sentence introducing the main idea.',
              'Step 2: Supporting Details with examples.',
              'Step 3: Concluding Sentence summarizing the thought.',
            ],
            finalAnswer: 'Topic Sentence, Supporting Details, Concluding Sentence',
          },
          {
            question: 'Which complimentary close is appropriate when writing to your School Principal?',
            hint: 'Use a respectful formal closing.',
            stepByStepAnswer: [
              'Step 1: Standard formal sign-off to a Principal is "Yours obediently" or "Yours sincerely".',
            ],
            finalAnswer: 'Yours sincerely / Yours obediently',
          },
        ],
      },
    ];
  }

  if (subject === 'Hindi') {
    return [
      {
        title: `हिंदी व्याकरण: संज्ञा, सर्वनाम, संधि और समास (कक्षा ${grade})`,
        summary:
          'शब्द-निर्माण, संधि विच्छेद, समास पहचान, पर्यायवाची, विलोम शब्द और वाक्य-शुद्धि का संपूर्ण अध्ययन।',
        keyConcepts: [
          'दो वर्णों के मेल से होने वाले परिवर्तन को संधि कहते हैं',
          'दो या दो से अधिक शब्दों के संक्षिप्त मेल को समास कहते हैं',
        ],
        formulasOrRules: [
          'दीर्घ संधि: अ/आ + अ/आ = आ  (जैसे: विद्या + आलय = विद्यालय)',
          'गुण संधि: अ/आ + इ/ई = ए  (जैसे: देव + इंद्र = देवेंद्र)',
        ],
        exercises: [
          {
            question: '"विद्यालय" और "सूर्योदय" शब्दों का संधि विच्छेद लिखिए तथा संधि का नाम बताइए।',
            hint: 'दोनों शब्दों को दो सार्थक खंडों में बाँटिए।',
            stepByStepAnswer: [
              'चरण 1: विद्यालय = विद्या + आलय (आ + आ = आ → दीर्घ स्वर संधि)।',
              'चरण 2: सूर्योदय = सूर्य + उदय (अ + उ = ओ → गुण स्वर संधि)।',
            ],
            finalAnswer: 'विद्या + आलय (दीर्घ संधि), सूर्य + उदय (गुण संधि)',
          },
          {
            question: '"नीलकमल" और "यथाशक्ति" में कौन-सा समास है? विग्रह सहित लिखिए।',
            hint: 'विशेषण-विशेष्य और अव्यय शब्दों पर ध्यान दें।',
            stepByStepAnswer: [
              'चरण 1: नीलकमल = नीला है जो कमल (कर्मधारय समास)।',
              'चरण 2: यथाशक्ति = शक्ति के अनुसार (अव्ययीभाव समास)।',
            ],
            finalAnswer: 'नीलकमल: कर्मधारय | यथाशक्ति: अव्ययीभाव',
          },
          {
            question: '"जल" और "सूर्य" के दो-दो पर्यायवाची शब्द लिखिए।',
            hint: 'समान अर्थ वाले प्रचलित हिंदी शब्द चुनिए।',
            stepByStepAnswer: [
              'चरण 1: जल = नीर, पानी (या वारि)।',
              'चरण 2: सूर्य = रवि, दिनकर (या भानु)।',
            ],
            finalAnswer: 'जल: नीर, पानी | सूर्य: रवि, दिनकर',
          },
        ],
      },
      {
        title: 'पठन, भावार्थ एवं काव्य-सौंदर्य',
        summary:
          'गद्यांश और पद्यांश का अर्थ समझना, मुख्य भाव (सारांश) लिखना, अलंकार की पहचान तथा मुहावरों का सार्थक वाक्य प्रयोग।',
        keyConcepts: [
          'भावार्थ लिखते समय सरल, स्पष्ट और मौलिक भाषा का प्रयोग करें',
          'मुहावरे वाक्य को प्रभावशाली बनाते हैं',
        ],
        formulasOrRules: [
          'अनुप्रास अलंकार: एक ही वर्ण की बार-बार आवृत्ति (जैसे: चारु चंद्र की चंचल किरणें)',
        ],
        exercises: [
          {
            question: '"आँखों का तारा" मुहावरे का अर्थ लिखकर वाक्य में प्रयोग कीजिए।',
            hint: 'यह बहुत अधिक प्यारे व्यक्ति के लिए प्रयोग होता है।',
            stepByStepAnswer: [
              'चरण 1: अर्थ = बहुत प्यारा होना।',
              'चरण 2: वाक्य = आरव अपनी मेहनत और अच्छे व्यवहार के कारण सबकी आँखों का तारा है।',
            ],
            finalAnswer: 'अर्थ: बहुत प्यारा होना (सार्थक वाक्य सहित)',
          },
          {
            question: '"तरनि तनूजा तट तमाल तरुवर बहु छाए" पंक्ति में कौन-सा अलंकार है?',
            hint: 'पंक्ति में "त" वर्ण कितनी बार आया है?',
            stepByStepAnswer: [
              'चरण 1: यहाँ "त" वर्ण की आवृत्ति बार-बार हुई है।',
              'चरण 2: वर्णों की आवृत्ति होने से यहाँ अनुप्रास अलंकार है।',
            ],
            finalAnswer: 'अनुप्रास अलंकार',
          },
          {
            question: 'नीचे दिए गए शब्द का विलोम लिखिए: (क) उन्नति, (ख) प्राचीन।',
            hint: 'विपरीत अर्थ वाले शब्द चुनिए।',
            stepByStepAnswer: [
              'चरण 1: उन्नति का विलोम = अवनति।',
              'चरण 2: प्राचीन का विलोम = नवीन / अर्वाचीन।',
            ],
            finalAnswer: '(क) अवनति, (ख) नवीन',
          },
        ],
      },
      {
        title: 'पत्र लेखन और अनुच्छेद रचना',
        summary:
          'प्रधानाचार्य को अवकाश/शुल्क-मुक्ति प्रार्थना पत्र, मित्र को अनौपचारिक पत्र और समसामयिक विषयों पर अनुच्छेद लेखन की विधि।',
        keyConcepts: [
          'औपचारिक पत्र में विषय स्पष्ट और संक्षिप्त होना चाहिए',
          'अनुच्छेद में भूमिका, मुख्य विषय और निष्कर्ष क्रमबद्ध रखें',
        ],
        formulasOrRules: [
          'प्रार्थना पत्र: सेवा में → श्रीमान प्रधानाचार्य महोदय → विषय → महोदय → मुख्य बात → आपका आज्ञाकारी शिष्य',
        ],
        exercises: [
          {
            question: 'दो दिन के अवकाश के लिए प्रधानाचार्य को पत्र लिखते समय उपयुक्त विषय क्या होगा?',
            hint: 'संक्षेप में अवकाश का कारण लिखें।',
            stepByStepAnswer: [
              'चरण 1: पत्र का मुख्य उद्देश्य दो दिन की छुट्टी लेना है।',
            ],
            finalAnswer: 'विषय: दो दिन के अवकाश हेतु प्रार्थना पत्र।',
          },
          {
            question: 'औपचारिक और अनौपचारिक पत्र में एक मुख्य अंतर बताइए।',
            hint: 'सोचिए कि किसे लिखा जाता है — अधिकारी या परिवारजन?',
            stepByStepAnswer: [
              'चरण 1: औपचारिक पत्र प्रधानाचार्य, संपादक या अधिकारियों को लिखे जाते हैं।',
              'चरण 2: अनौपचारिक पत्र माता-पिता, मित्रों व सगे-संबंधियों को लिखे जाते हैं।',
            ],
            finalAnswer: 'औपचारिक: कार्यालय/विद्यालय हेतु | अनौपचारिक: मित्र/परिवार हेतु',
          },
          {
            question: 'शुद्ध वाक्य चुनिए: "मेरा नाम राम है" या "मेरे को नाम राम है"।',
            hint: 'मानक हिंदी सर्वनाम "मेरा" प्रयोग करें।',
            stepByStepAnswer: [
              'चरण 1: व्याकरण की दृष्टि से "मेरा नाम राम है" शुद्ध वाक्य है।',
            ],
            finalAnswer: 'मेरा नाम राम है।',
          },
        ],
      },
    ];
  }

  if (subject === 'Social Science') {
    return [
      {
        title: `History & Cultural Heritage (Class ${grade})`,
        summary:
          'Trace key milestones from early civilizations, medieval trade and architecture, to India’s freedom movement and modern world history.',
        keyConcepts: [
          'Primary historical sources include inscriptions, coins, manuscripts, and monuments',
          'Cause-and-effect timelines connect social movements and revolutions',
        ],
        formulasOrRules: [
          '1857 First War of Independence → 1942 Quit India → 15 Aug 1947 Independence',
        ],
        exercises: [
          {
            question: 'Why are inscriptions and coins important sources for historians?',
            hint: 'Think about how durable metal and stone records are.',
            stepByStepAnswer: [
              'Step 1: Stone inscriptions preserve royal orders, dates, and languages accurately over centuries.',
              'Step 2: Coins reveal ruler names, trade links, metallurgy, and economic prosperity.',
            ],
            finalAnswer: 'Durable evidence of rulers, dates, economy & language',
          },
          {
            question: 'Name two leaders who played a pivotal role in India’s freedom struggle.',
            hint: 'Consider leaders of non-cooperation and revolutionary movements.',
            stepByStepAnswer: [
              'Step 1: Mahatma Gandhi led Non-Cooperation, Dandi March, and Quit India movements.',
              'Step 2: Subhas Chandra Bose, Sardar Vallabhbhai Patel, and Bhagat Singh inspired millions.',
            ],
            finalAnswer: 'Mahatma Gandhi & Sardar Vallabhbhai Patel (among many)',
          },
          {
            question: 'What was the main objective of the Dandi March (Salt Satyagraha) in 1930?',
            hint: 'British law taxed an essential everyday kitchen item.',
            stepByStepAnswer: [
              'Step 1: To peacefully break the unjust British salt monopoly law.',
            ],
            finalAnswer: 'To protest peacefully against the unjust British Salt Law',
          },
        ],
      },
      {
        title: 'Geography: Earth, Climate & Resources',
        summary:
          'Study Earth’s layers, rivers, monsoon patterns, renewable vs non-renewable resources, and sustainable soil & forest conservation.',
        keyConcepts: [
          'Renewable resources replenish naturally (solar, wind); Non-renewable are finite (coal, petroleum)',
          'Latitude and altitude strongly influence regional climate',
        ],
        formulasOrRules: [
          'Equator = 0° Latitude | Prime Meridian = 0° Longitude',
        ],
        exercises: [
          {
            question: 'Distinguish between Renewable and Non-Renewable resources with examples.',
            hint: 'Compare sunlight/wind with coal/petrol.',
            stepByStepAnswer: [
              'Step 1: Renewable resources regenerate quickly and do not run out (Solar, Wind, Water).',
              'Step 2: Non-renewable resources take millions of years to form and are limited (Coal, Petroleum).',
            ],
            finalAnswer: 'Renewable: Solar/Wind | Non-renewable: Coal/Petroleum',
          },
          {
            question: 'Why does the temperature drop as we climb a high mountain?',
            hint: 'Air becomes thinner at higher altitudes.',
            stepByStepAnswer: [
              'Step 1: Earth’s atmosphere is heated mostly from the ground upward.',
              'Step 2: At higher altitudes, air density is lower and holds less heat (about 6.5°C drop per 1 km).',
            ],
            finalAnswer: 'Thinner air at higher altitude holds less heat',
          },
          {
            question: 'Suggest two methods to prevent soil erosion on hill slopes.',
            hint: 'Think about farming steps and tree roots.',
            stepByStepAnswer: [
              'Step 1: Terrace farming slows down rushing rainwater.',
              'Step 2: Afforestation (planting trees) binds topsoil firmly with roots.',
            ],
            finalAnswer: 'Terrace farming & Afforestation',
          },
        ],
      },
      {
        title: 'Civics: Democracy, Constitution & Rights',
        summary:
          'Understand how democracy works, Fundamental Rights & Duties in the Indian Constitution, local Panchayati Raj governance, and Parliament.',
        keyConcepts: [
          'Constitution is the supreme law guaranteeing equality and justice',
          'India has three branches: Legislature (makes laws), Executive (implements), Judiciary (protects law)',
        ],
        formulasOrRules: [
          'Constitution Adopted: 26 Nov 1949 | Enforced (Republic Day): 26 Jan 1950',
        ],
        exercises: [
          {
            question: 'Name the three levels of Panchayati Raj in rural local government.',
            hint: 'Village, Block, and District.',
            stepByStepAnswer: [
              'Step 1: Gram Panchayat (Village level)',
              'Step 2: Panchayat Samiti / Mandal (Block level)',
              'Step 3: Zila Parishad (District level)',
            ],
            finalAnswer: 'Gram Panchayat, Panchayat Samiti, Zila Parishad',
          },
          {
            question: 'Why is an independent Judiciary essential in a democracy?',
            hint: 'Think about resolving disputes fairly without government pressure.',
            stepByStepAnswer: [
              'Step 1: An independent judiciary protects citizens’ Fundamental Rights.',
              'Step 2: It ensures every person and government body follows the Constitution.',
            ],
            finalAnswer: 'Protects Fundamental Rights & ensures Rule of Law',
          },
          {
            question: 'What is Universal Adult Franchise?',
            hint: 'Who gets the right to vote in India?',
            stepByStepAnswer: [
              'Step 1: Every citizen aged 18 years or above has the equal right to vote regardless of caste, gender, religion, or wealth.',
            ],
            finalAnswer: 'Equal voting right for all citizens aged 18+',
          },
        ],
      },
    ];
  }

  if (subject === 'Commerce & Economics') {
    return [
      {
        title: `Micro & Macroeconomics: Demand, Supply & GDP (Class ${grade})`,
        summary:
          'Analyze the law of demand, elasticity, market equilibrium, circular flow of income, and computing GDP and National Income.',
        keyConcepts: [
          'Law of Demand: Ceteris paribus, quantity demanded varies inversely with price',
          'NNP at Factor Cost equals National Income',
        ],
        formulasOrRules: [
          'GDP_MP = C + I + G + (X − M)',
          'NNP_FC = GNP_MP − Depreciation − Net Indirect Taxes',
        ],
        exercises: [
          {
            question: 'Given C = 500, I = 200, G = 150, Exports X = 80, Imports M = 50 (₹ Crore), calculate GDP at Market Price.',
            hint: 'Use Expenditure Method: C + I + G + (X − M).',
            stepByStepAnswer: [
              'Step 1: Net Exports (X − M) = 80 − 50 = 30',
              'Step 2: GDP_MP = 500 + 200 + 150 + 30 = ₹880 Crore',
            ],
            finalAnswer: '₹880 Crore',
          },
          {
            question: 'If price rises from ₹10 to ₹12 and quantity demanded falls from 100 to 80 units, find Price Elasticity of Demand.',
            hint: 'Ed = (−ΔQ / ΔP) × (P / Q).',
            stepByStepAnswer: [
              'Step 1: % change in Q = (−20/100)×100 = −20%; % change in P = (+2/10)×100 = +20%.',
              'Step 2: |Ed| = 20% / 20% = 1 (Unitary Elastic).',
            ],
            finalAnswer: 'Ed = 1 (Unitary Elastic)',
          },
          {
            question: 'State two primary functions of the Reserve Bank of India (RBI).',
            hint: 'Think of currency notes and controlling banks.',
            stepByStepAnswer: [
              'Step 1: Sole authority to issue currency notes (except ₹1 note/coins).',
              'Step 2: Banker’s bank and controller of monetary policy & credit.',
            ],
            finalAnswer: 'Currency Issue & Controller of Credit/Banks',
          },
        ],
      },
      {
        title: 'Accountancy: Journal, Ledger & Financial Statements',
        summary:
          'Apply the Golden Rules of Accounting, record journal entries, prepare Trial Balance, and compute Gross & Net Profit.',
        keyConcepts: [
          'Assets = Liabilities + Capital (Accounting Equation)',
          'Debit what comes in, Credit what goes out (Real Account)',
        ],
        formulasOrRules: [
          'Gross Profit = Net Sales − Cost of Goods Sold',
          'Current Ratio = Current Assets / Current Liabilities',
        ],
        exercises: [
          {
            question: 'A business has Assets of ₹4,50,000 and External Liabilities of ₹1,80,000. Find Owner’s Capital.',
            hint: 'Capital = Assets − Liabilities.',
            stepByStepAnswer: [
              'Step 1: Capital = 4,50,000 − 1,80,000 = ₹2,70,000',
            ],
            finalAnswer: '₹2,70,000',
          },
          {
            question: 'If Current Assets = ₹2,40,000 and Current Liabilities = ₹1,20,000, calculate Current Ratio.',
            hint: 'Divide Current Assets by Current Liabilities.',
            stepByStepAnswer: [
              'Step 1: Current Ratio = 2,40,000 / 1,20,000 = 2 : 1 (Ideal ratio).',
            ],
            finalAnswer: '2 : 1',
          },
          {
            question: 'Pass the journal rule for "Furniture purchased for cash ₹25,000".',
            hint: 'Both Furniture and Cash are Real Accounts.',
            stepByStepAnswer: [
              'Step 1: Furniture comes in (Debit Furniture A/c ₹25,000).',
              'Step 2: Cash goes out (Credit Cash A/c ₹25,000).',
            ],
            finalAnswer: 'Furniture A/c Dr. ₹25,000 | To Cash A/c ₹25,000',
          },
        ],
      },
      {
        title: 'Business Studies: Management & Marketing',
        summary:
          'Explore Planning, Organizing, Staffing, Directing, Controlling, and the 4 Ps of Marketing Mix.',
        keyConcepts: [
          'Efficiency means minimum cost; Effectiveness means completing goals on time',
          '4 Ps: Product, Price, Place, Promotion',
        ],
        formulasOrRules: [
          'Management Functions: POSDC (Plan, Organise, Staff, Direct, Control)',
        ],
        exercises: [
          {
            question: 'List the four elements of the Marketing Mix (4 Ps).',
            hint: 'Product, Price, Place, and Promotion.',
            stepByStepAnswer: [
              'Step 1: Product (design/quality), Price (value), Place (distribution), Promotion (advertising).',
            ],
            finalAnswer: 'Product, Price, Place, Promotion',
          },
          {
            question: 'Differentiate between Delegation and Decentralisation.',
            hint: 'Compare 2-person task sharing vs organization-wide authority dispersal.',
            stepByStepAnswer: [
              'Step 1: Delegation transfers authority from one superior to an immediate subordinate.',
              'Step 2: Decentralisation systematically distributes decision-making across all management levels.',
            ],
            finalAnswer: 'Delegation: Individual level | Decentralisation: Organization-wide',
          },
          {
            question: 'Why is Controlling considered both backward-looking and forward-looking?',
            hint: 'It checks past results to improve future plans.',
            stepByStepAnswer: [
              'Step 1: It compares past performance against standards (backward-looking).',
              'Step 2: Corrective actions improve future execution (forward-looking).',
            ],
            finalAnswer: 'Audits past performance & guides future corrective steps',
          },
        ],
      },
    ];
  }

  // Computer Science (Classes 1-12)
  if (grade <= 4) {
    return [
      {
        title: `Parts of a Computer & Hardware Basics (Class ${grade})`,
        summary:
          'Recognize input, processing, output, and storage devices—Monitor, CPU, Keyboard, Mouse, Printer, and Speakers.',
        keyConcepts: [
          'Input devices send data in; Output devices show results',
          'CPU stands for Central Processing Unit (the brain of the computer)',
        ],
        formulasOrRules: [
          'IPO Cycle: Input → Process → Output',
        ],
        exercises: [
          {
            question: 'Classify Keyboard, Monitor, Mouse, and Printer into Input and Output devices.',
            hint: 'Which ones give instructions to the computer and which show results?',
            stepByStepAnswer: [
              'Step 1: Input Devices = Keyboard, Mouse.',
              'Step 2: Output Devices = Monitor, Printer.',
            ],
            finalAnswer: 'Input: Keyboard, Mouse | Output: Monitor, Printer',
          },
          {
            question: 'What is the full form of CPU and what does it do?',
            hint: 'It processes every instruction.',
            stepByStepAnswer: [
              'Step 1: CPU = Central Processing Unit.',
              'Step 2: It performs calculations and controls all other computer parts.',
            ],
            finalAnswer: 'Central Processing Unit (processes & controls)',
          },
          {
            question: 'Which key is used to erase a letter to the left of the cursor?',
            hint: 'Used right after making a typing mistake.',
            stepByStepAnswer: [
              'Step 1: Pressing Backspace erases one character to the left of the blinking cursor.',
            ],
            finalAnswer: 'Backspace key',
          },
        ],
      },
      {
        title: 'Keyboard Keys, Paint & Saving Files',
        summary:
          'Practice Spacebar, Enter, Caps Lock, Arrow keys, drawing digital shapes in Paint, and saving files cleanly inside folders.',
        keyConcepts: [
          'Ctrl + S saves your document quickly',
          'Caps Lock switches typing to UPPERCASE letters',
        ],
        formulasOrRules: [
          'Spacebar = Adds 1 space | Enter = Moves to next line',
        ],
        exercises: [
          {
            question: 'What happens when you press the Enter key while typing a story?',
            hint: 'Think about starting a new line.',
            stepByStepAnswer: [
              'Step 1: The cursor moves down to the beginning of a new line.',
            ],
            finalAnswer: 'Moves cursor to a new line',
          },
          {
            question: 'Which key is the longest key on a standard keyboard?',
            hint: 'It adds blank spaces between words.',
            stepByStepAnswer: [
              'Step 1: The Spacebar at the bottom row is the longest key.',
            ],
            finalAnswer: 'Spacebar',
          },
          {
            question: 'Why should we save our drawing before closing the Paint program?',
            hint: 'Unsaved work disappears from temporary memory when closed.',
            stepByStepAnswer: [
              'Step 1: Saving stores the file permanently on disk so we can open and edit it later.',
            ],
            finalAnswer: 'To keep our work stored safely for later use',
          },
        ],
      },
      {
        title: 'Logical Steps & Safe Computing',
        summary:
          'Learn step-by-step instructions (algorithms), healthy posture at the desk, and safe internet habits for young students.',
        keyConcepts: [
          'Computers follow instructions in exact step-by-step order',
          'Never share personal passwords or home addresses online',
        ],
        formulasOrRules: [
          'Good Algorithm = Clear Steps + Correct Order + Exact Result',
        ],
        exercises: [
          {
            question: 'Arrange the steps to turn on a computer safely: (A) Press CPU power button (B) Switch on main power (C) Switch on UPS.',
            hint: 'Power flows from Wall → UPS → CPU.',
            stepByStepAnswer: [
              'Step 1: Switch on main power (B).',
              'Step 2: Switch on UPS (C).',
              'Step 3: Press CPU power button (A).',
            ],
            finalAnswer: 'B → C → A',
          },
          {
            question: 'Give one safety rule when using the internet at school or home.',
            hint: 'Think about passwords and talking to strangers.',
            stepByStepAnswer: [
              'Step 1: Never share your password, phone number, or home address with strangers online.',
            ],
            finalAnswer: 'Keep personal details & passwords private',
          },
          {
            question: 'If a robot moves 3 steps forward and 2 steps right, how many total steps did it take?',
            hint: 'Add both step counts.',
            stepByStepAnswer: [
              'Step 1: 3 + 2 = 5 steps.',
            ],
            finalAnswer: '5 steps',
          },
        ],
      },
    ];
  }

  return [
    {
      title: `Python Programming, Loops & Data Structures (Class ${grade})`,
      summary:
        'Write clean Python functions, for/while loops, lists, dictionaries, and file-handling programs with predictable output tracing.',
      keyConcepts: [
        'range(start, stop) stops at stop − 1',
        'Lists are mutable [ ]; Tuples are immutable ( )',
      ],
      formulasOrRules: [
        'def fn(param): return result',
        'Time complexity of linear search = O(n) | Binary search = O(log n)',
      ],
      exercises: [
        {
          question: 'Trace the output of: `s = 0; for i in range(2, 9, 2): s += i; print(s)`.',
          hint: 'range(2, 9, 2) generates even numbers 2, 4, 6, 8.',
          stepByStepAnswer: [
            'Step 1: Loop values = 2, 4, 6, 8',
            'Step 2: Sum s = 2 + 4 + 6 + 8 = 20',
          ],
          finalAnswer: '20',
        },
        {
          question: 'Write a Python function `is_even(n)` that returns True if n is even and False otherwise.',
          hint: 'Use the modulo operator `% 2 == 0`.',
          stepByStepAnswer: [
            'Step 1: Define `def is_even(n):`',
            'Step 2: Return `n % 2 == 0`.',
          ],
          finalAnswer: 'def is_even(n): return n % 2 == 0',
        },
        {
          question: 'What is the output of `text = "SWASTIK"; print(text[0:4])`?',
          hint: 'Slicing takes indices 0, 1, 2, 3.',
          stepByStepAnswer: [
            'Step 1: Index 0=S, 1=W, 2=A, 3=S (stops before index 4).',
          ],
          finalAnswer: 'SWAS',
        },
      ],
    },
    {
      title: 'Binary Numbers, Logic Gates & Boolean Algebra',
      summary:
        'Convert between decimal, binary, and hexadecimal number systems, and evaluate AND, OR, NOT, NAND, and XOR logic gates.',
      keyConcepts: [
        '1 Byte = 8 Bits; 1 KB = 1024 Bytes',
        'De Morgan Laws: (A + B)′ = A′·B′ and (A·B)′ = A′ + B′',
      ],
      formulasOrRules: [
        'Binary Weights: ... 32, 16, 8, 4, 2, 1',
        'AND: 1 iff both inputs are 1 | OR: 1 if at least one input is 1',
      ],
      exercises: [
        {
          question: 'Convert the decimal number 25 into binary.',
          hint: 'Divide 25 repeatedly by 2 and read remainders from bottom to top (16 + 8 + 1).',
          stepByStepAnswer: [
            'Step 1: 25 = 16 + 8 + 0 + 0 + 1',
            'Step 2: Binary representation = 11001₂',
          ],
          finalAnswer: '11001',
        },
        {
          question: 'Evaluate the Boolean expression: (1 AND 0) OR (NOT 0).',
          hint: 'Compute brackets first: 1 AND 0 = 0; NOT 0 = 1.',
          stepByStepAnswer: [
            'Step 1: 1 AND 0 = 0',
            'Step 2: NOT 0 = 1',
            'Step 3: 0 OR 1 = 1 (True)',
          ],
          finalAnswer: '1 (True)',
        },
        {
          question: 'Convert binary 10110₂ to decimal.',
          hint: 'Multiply each bit by powers of 2: 16, 8, 4, 2, 1.',
          stepByStepAnswer: [
            'Step 1: (1×16) + (0×8) + (1×4) + (1×2) + (0×1)',
            'Step 2: 16 + 4 + 2 = 22',
          ],
          finalAnswer: '22',
        },
      ],
    },
    {
      title: 'SQL Databases & Computer Networks',
      summary:
        'Query relational tables using SELECT, WHERE, ORDER BY, GROUP BY, and understand IP addressing, DNS, HTTP/HTTPS, and firewalls.',
      keyConcepts: [
        'Primary Key uniquely identifies every row in a database table',
        'HTTPS encrypts web traffic using TLS/SSL',
      ],
      formulasOrRules: [
        'SELECT col FROM table WHERE condition ORDER BY col DESC;',
      ],
      exercises: [
        {
          question: 'Write an SQL query to select student names from `students` where `grade >= 9` sorted alphabetically.',
          hint: 'Combine SELECT, FROM, WHERE, and ORDER BY.',
          stepByStepAnswer: [
            'Step 1: `SELECT name FROM students WHERE grade >= 9 ORDER BY name ASC;`',
          ],
          finalAnswer: 'SELECT name FROM students WHERE grade >= 9 ORDER BY name ASC;',
        },
        {
          question: 'What is the role of DNS on the Internet?',
          hint: 'Computers route packets using IP addresses, while humans type domain names.',
          stepByStepAnswer: [
            'Step 1: DNS (Domain Name System) translates human-readable names like example.com into IP addresses.',
          ],
          finalAnswer: 'Translates domain names into IP addresses',
        },
        {
          question: 'Which SQL aggregate function counts the total number of rows in a table?',
          hint: 'Starts with C.',
          stepByStepAnswer: [
            'Step 1: `SELECT COUNT(*) FROM table_name;` counts all rows.',
          ],
          finalAnswer: 'COUNT(*)',
        },
      ],
    },
  ];
}

export const ALL_K12_BOOKS: SubjectBook[] = Array.from(
  { length: 12 },
  (_, idx) => idx + 1
).flatMap((grade) => {
  const subjects = getSubjectsForGrade(grade);
  return subjects.map((subject) => {
    const meta = getBookMetadata(grade, subject);
    const id = `book-c${grade}-${subject.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    const templates = buildTemplatesFor(grade, subject);
    return {
      id,
      grade,
      subject,
      bookTitle: meta.bookTitle,
      subtitle: meta.subtitle,
      nationalBookSeries: meta.nationalBookSeries,
      boardsAligned: meta.boardsAligned,
      chapters: toChapters(id, templates),
    };
  });
});

export function getBookForGradeAndSubject(
  grade: number,
  subject: SubjectName
): SubjectBook | undefined {
  return ALL_K12_BOOKS.find((b) => b.grade === grade && b.subject === subject);
}
