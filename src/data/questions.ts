import { generateExpandedAmc8Bank } from './amc8ExpandedBank';
import { HONOR_ROLL_CURATED } from './honorRollCurated';
import { generateHonorRollBank } from './honorRollGenerator';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type Topic =
  | 'Number Sense'
  | 'Algebra'
  | 'Geometry'
  | 'Number Theory'
  | 'Counting & Probability';

export type DiagramId =
  | 'stacked-squares'
  | 'coord-triangle'
  | 'tiled-room'
  | 'chess-grid'
  | 'concentric-circles'
  | 'airplane-seats'
  | 'similar-triangles'
  | 'right-altitude'
  | 'quarter-circle-square';

export interface CoachStep {
  prompt: string;
  choices: string[];
  correct: number;
  explain: string;
}

export interface TwinDrill {
  text: string;
  options: string[];
  answer: number;
  explain: string;
}

export interface AMCQuestion {
  id: string;
  source: string;
  topic: Topic;
  difficulty: Difficulty;
  text: string;
  diagramId?: DiagramId;
  options: [string, string, string, string, string];
  answer: number;
  hint: string;
  wrongFeedback: Record<number, string>;
  steps: CoachStep[];
  fullExplanation: string;
  twin: TwinDrill;
}

export const TOPICS: readonly Topic[] = [
  'Number Sense',
  'Algebra',
  'Geometry',
  'Number Theory',
  'Counting & Probability',
] as const;

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: '#1–10 Warm-Up',
  medium: '#11–18 Mid-Tier',
  hard: '#19–25 Honor Roll',
};

export const PAST_AMC8_QUESTIONS: AMCQuestion[] = [
  {
    id: '2024-1',
    source: '2024 AMC 8, Problem #1 (MAA)',
    topic: 'Number Sense',
    difficulty: 'easy',
    text: 'What is the ones digit of  222,222 − 22,222 − 2,222 − 222 − 22 − 2 ?',
    options: ['0', '2', '4', '6', '8'],
    answer: 1,
    hint: "You don't need to subtract the giant numbers! Only the ones (units) digits affect the final ones digit.",
    wrongFeedback: {
      0: '0 is the ones digit after just the FIRST subtraction (222,222 − 22,222 = 200,000). Keep subtracting the other four numbers!',
      2: 'Close! Count carefully how many 2s are being subtracted after 222,222 — there are FIVE numbers being subtracted, not four.',
      3: 'Looks like you stopped after three subtractions (2 → 0 → 8 → 6). Two more numbers left to subtract!',
      4: '8 is what you get after subtracting two numbers (2 → 0 → 8). Keep going all the way to the last − 2!',
    },
    steps: [
      {
        prompt:
          'Step 1 (Big Shortcut): Only the last digit of each number matters! After doing the FIRST subtraction (222,222 − 22,222), what is the ones digit?',
        choices: ['0', '2', '8'],
        correct: 0,
        explain: 'Nice! 2 − 2 = 0 (in fact, 222,222 − 22,222 = 200,000).',
      },
      {
        prompt:
          'Step 2: Now we still have to subtract FOUR more numbers that all end in 2 (−2,222 − 222 − 22 − 2). Together, those four 2s in the ones place add up to what?',
        choices: ['6', '8', '10'],
        correct: 1,
        explain: 'Spot on! 2 + 2 + 2 + 2 = 8.',
      },
      {
        prompt:
          'Step 3: Take the shot! A number ending in 0 (like 200,000) minus a number ending in 8 must end in what ones digit?',
        choices: ['2', '4', '8'],
        correct: 0,
        explain: 'Borrowing 10 gives 10 − 8 = 2. So the ones digit is 2!',
      },
    ],
    fullExplanation:
      'Track just the ones digit across the five subtractions of 2: 2 → 0 → 8 → 6 → 4 → 2. Or notice 222,222 − 22,222 = 200,000, and the remaining four numbers end in 2+2+2+2 = 8, so 10 − 8 = 2.',
    twin: {
      text: 'Soccer Twin Drill: What is the ones digit of  333,333 − 33,333 − 3,333 − 333 − 33 − 3 ?',
      options: ['0', '2', '4', '8'],
      answer: 3,
      explain:
        '333,333 − 33,333 ends in 0. The remaining four numbers have ones digits 3+3+3+3 = 12 (ends in 2). Borrowing gives 10 − 2 = 8!',
    },
  },
  {
    id: '2023-1',
    source: '2023 AMC 8, Problem #1 (MAA)',
    topic: 'Number Sense',
    difficulty: 'easy',
    text: 'What is the value of  (8 × 4 + 2) − (8 + 4 × 2) ?',
    options: ['0', '6', '10', '18', '24'],
    answer: 3,
    hint: 'Follow Order of Operations (PEMDAS): always multiply BEFORE adding inside each set of parentheses!',
    wrongFeedback: {
      0: "Watch out! Even though both parentheses have 8, 4, and 2, the × sign is in a different spot — so they don't cancel to 0!",
      1: 'Check the second parentheses: did you do (8 + 4) × 2 = 24? Remember multiplication goes BEFORE addition!',
      2: 'Check both parentheses carefully: multiply first, then add, then subtract the two totals.',
      4: 'Did you do 8 × (4 + 2) = 48 in the first part? Multiplication happens before addition, so do 8 × 4 first!',
    },
    steps: [
      {
        prompt:
          'Step 1 (First Parentheses): In (8 × 4 + 2), multiply first! What is 8 × 4 + 2?',
        choices: ['34', '48', '14'],
        correct: 0,
        explain: 'Clean strike! 8 × 4 = 32, and 32 + 2 = 34.',
      },
      {
        prompt:
          'Step 2 (Second Parentheses): In (8 + 4 × 2), multiply BEFORE adding! What is 8 + 4 × 2?',
        choices: ['24', '16', '14'],
        correct: 1,
        explain: 'Yes! 4 × 2 = 8, and 8 + 8 = 16.',
      },
      {
        prompt: 'Step 3 (Final Finish): Now subtract the two results: 34 − 16 = ?',
        choices: ['16', '18', '20'],
        correct: 1,
        explain: '34 − 16 = 18.',
      },
    ],
    fullExplanation:
      'By order of operations, (8 × 4 + 2) − (8 + 4 × 2) = (32 + 2) − (8 + 8) = 34 − 16 = 18.',
    twin: {
      text: "Soccer Twin Drill: A club's bonus rating is  (7 × 5 + 3) − (7 + 5 × 3). What is its value?",
      options: ['0', '12', '16', '20'],
      answer: 2,
      explain: '(35 + 3) − (7 + 15) = 38 − 22 = 16!',
    },
  },
  {
    id: '2024-3',
    source: '2024 AMC 8, Problem #3 (MAA)',
    topic: 'Geometry',
    difficulty: 'easy',
    text: 'Four squares of side lengths 4, 7, 9, and 10 units are arranged in increasing size order so that their left edges and bottom edges align. The squares alternate in color white-gray-white-gray (smallest is white), as shown. What is the area of the visible gray region in square units?',
    diagramId: 'stacked-squares',
    options: ['42', '45', '49', '50', '52'],
    answer: 4,
    hint: 'Treat the visible gray region as TWO separate gray L-shaped strips! Each L-shape is a gray square minus the white square sitting on top of it.',
    wrongFeedback: {
      0: 'Close, re-check the squares of 4, 7, 9, and 10: 4²=16, 7²=49, 9²=81, 10²=100.',
      1: 'Check your subtraction carefully: 49 − 16 = 33, and 100 − 81 = 19. Add those two!',
      2: '49 is the area of the entire 7×7 square, without subtracting the white 4×4 or adding the outer gray strip!',
      3: 'Almost! 33 + 19 is 52, not 50 — check the ones digit: 3 + 9 = 12!',
    },
    steps: [
      {
        prompt:
          'Step 1 (Inner Gray L-Shape): The 7×7 gray square has a 4×4 white square covering its bottom-left. What is its visible gray area (7² − 4²)?',
        choices: ['33', '35', '45'],
        correct: 0,
        explain: 'Nice! 7² − 4² = 49 − 16 = 33.',
      },
      {
        prompt:
          'Step 2 (Outer Gray L-Shape): The 10×10 gray square has a 9×9 white square on top of it. What is its visible gray area (10² − 9²)?',
        choices: ['11', '19', '21'],
        correct: 1,
        explain: 'Exact! 10² − 9² = 100 − 81 = 19.',
      },
      {
        prompt: 'Step 3 (Add Them Up): Total visible gray area = 33 + 19 = ?',
        choices: ['50', '52', '54'],
        correct: 1,
        explain: 'Top-corner finish! 33 + 19 = 52 square units.',
      },
    ],
    fullExplanation:
      'Visible gray area = (7² − 4²) + (10² − 9²) = (49 − 16) + (100 − 81) = 33 + 19 = 52.',
    twin: {
      text: 'Soccer Twin Drill: Four stacked square turf mats of sides 2, 5, 8, and 10 align at their bottom-left corner, alternating white-green-white-green (smallest is white). What is the visible GREEN area?',
      options: ['45', '53', '57', '61'],
      answer: 2,
      explain: '(5² − 2²) + (10² − 8²) = (25 − 4) + (100 − 64) = 21 + 36 = 57!',
    },
  },
  {
    id: '2024-4',
    source: '2024 AMC 8, Problem #4 (MAA)',
    topic: 'Number Theory',
    difficulty: 'easy',
    text: 'When Yunji added all the integers from 1 to 9, she mistakenly left out a number. Her incorrect sum turned out to be a square number. What number did Yunji leave out?',
    options: ['5', '6', '7', '8', '9'],
    answer: 4,
    hint: 'First find the true sum of 1 + 2 + 3 + ... + 9. Then see which perfect square (like 25, 36, 49) you can reach by subtracting one number from 1 to 9!',
    wrongFeedback: {
      0: 'If Yunji left out 5, her sum would be 45 − 5 = 40. Is 40 a square number? Nope! (6² = 36, 7² = 49).',
      1: 'If Yunji left out 6, her sum would be 45 − 6 = 39 — not a square number!',
      2: 'If Yunji left out 7, her sum would be 45 − 7 = 38 — not a square number!',
      3: 'If Yunji left out 8, her sum would be 45 − 8 = 37 — so close to 36!',
    },
    steps: [
      {
        prompt:
          'Step 1: What is the true sum of 1 + 2 + 3 + 4 + 5 + 6 + 7 + 8 + 9? (Tip: pair 1+9, 2+8, 3+7, 4+6, plus 5!)',
        choices: ['36', '45', '55'],
        correct: 1,
        explain: 'Awesome! Four 10s plus 5 equals 45 (or 9 × 10 ÷ 2 = 45).',
      },
      {
        prompt:
          'Step 2: Leaving out one number from 1 to 9 shrinks 45 down to somewhere between 36 and 44. Which square number is in that range?',
        choices: ['25', '36', '49'],
        correct: 1,
        explain: 'Yes! 6² = 36 is the ONLY perfect square between 36 and 44.',
      },
      {
        prompt: 'Step 3: What number must be subtracted from 45 to land on 36?',
        choices: ['7', '8', '9'],
        correct: 2,
        explain: '45 − 36 = 9, so Yunji left out 9!',
      },
    ],
    fullExplanation:
      'The sum of 1 through 9 is 45. Removing one number from 1 to 9 gives a sum between 36 and 44. The only square number in that range is 36 = 6², so she left out 45 − 36 = 9.',
    twin: {
      text: 'Soccer Twin Drill: A coach adds jersey numbers 1 through 10, but skips one jersey. The sum turns out to be a perfect square! Which jersey number was skipped?',
      options: ['4', '5', '6', '9'],
      answer: 2,
      explain: '1+2+...+10 = 55. The only square between 45 and 54 is 49 (7²). 55 − 49 = 6!',
    },
  },
  {
    id: '2024-5',
    source: '2024 AMC 8, Problem #5 (MAA)',
    topic: 'Number Theory',
    difficulty: 'easy',
    text: 'Aaliyah rolls two standard 6-sided dice. She notices that the product of the two numbers rolled is a multiple of 6. Which of the following integers CANNOT be the sum of the two numbers?',
    options: ['5', '6', '7', '8', '9'],
    answer: 1,
    hint: 'Test each answer choice! Can you find two numbers on a 6-sided die that add up to that choice AND multiply to a multiple of 6?',
    wrongFeedback: {
      0: '5 CAN happen! Rolling 2 and 3 gives sum 2 + 3 = 5, and product 2 × 3 = 6 (a multiple of 6!).',
      2: '7 CAN happen! Rolling 1 and 6 gives sum 7 and product 6 (or 3 and 4 gives product 12!).',
      3: '8 CAN happen! Rolling 2 and 6 gives sum 8 and product 12 (a multiple of 6!).',
      4: '9 CAN happen! Rolling 3 and 6 gives sum 9 and product 18 (a multiple of 6!).',
    },
    steps: [
      {
        prompt:
          'Step 1: Let us test if a sum of 5 works. Which dice pair adds to 5 AND multiplies to a multiple of 6?',
        choices: ['1 and 4', '2 and 3', 'None'],
        correct: 1,
        explain: '2 × 3 = 6! So sum 5 IS possible.',
      },
      {
        prompt:
          'Step 2: Now test ALL dice pairs that add up to 6: (1, 5), (2, 4), and (3, 3). What are their three products?',
        choices: ['5, 8, and 9', '6, 8, and 9', '5, 6, and 12'],
        correct: 0,
        explain: 'Aha! 1×5=5, 2×4=8, and 3×3=9 — NONE of them is a multiple of 6!',
      },
      {
        prompt:
          'Step 3: Double-check! For 7, 8, and 9, we can just roll a 6 with (1,6), (2,6), or (3,6). So which sum is IMPOSSIBLE?',
        choices: ['5', '6', '7'],
        correct: 1,
        explain: 'Clinical finish! 6 cannot be the sum.',
      },
    ],
    fullExplanation:
      'Sums 5 (2+3), 7 (1+6), 8 (2+6), and 9 (3+6) all have products divisible by 6. For sum 6, the only pairs are (1,5)→5, (2,4)→8, and (3,3)→9, none of which is a multiple of 6.',
    twin: {
      text: 'Soccer Twin Drill: You roll two 6-sided dice and their product is a multiple of 10. Which of these CANNOT be the sum of the two dice?',
      options: ['7', '9', '10', '11'],
      answer: 2,
      explain:
        'To be a multiple of 10, one die must be 5 and the other must be even (2, 4, or 6). That only gives sums 7, 9, and 11 — never 10!',
    },
  },
  {
    id: '2024-8',
    source: '2024 AMC 8, Problem #8 (MAA)',
    topic: 'Counting & Probability',
    difficulty: 'easy',
    text: 'On Monday, Taye has $2. Every day, he either gains $3 or doubles the amount of money he had on the previous day. How many different dollar amounts could Taye have on Thursday, 3 days later?',
    options: ['3', '4', '5', '6', '7'],
    answer: 3,
    hint: 'Draw a day-by-day tree! List all possible amounts on Tuesday, then Wednesday, then Thursday — and watch out for duplicates!',
    wrongFeedback: {
      0: 'Too small! By Wednesday Taye already has 3 different possible amounts, and each branches into 2 on Thursday.',
      1: 'You might have only branched 2 days (Mon → Wed) instead of 3 days (Mon → Tue → Wed → Thu)!',
      2: "So close! Check Thursday's list carefully — none of Wednesday's 3 unique amounts collide on Thursday.",
      4: "Did you count duplicates twice? Remember on Wednesday, both 4×2 and 5+3 give $8 — that's the SAME dollar amount!",
    },
    steps: [
      {
        prompt:
          "Step 1 (Tuesday): Starting from $2 on Monday, Taye either doubles ($2×2) or adds $3 ($2+3). What are Tuesday's possible amounts?",
        choices: ['$4 and $5', '$5 and $6', '$4 and $6'],
        correct: 0,
        explain: 'Nice! Tuesday: {$4, $5}.',
      },
      {
        prompt:
          'Step 2 (Wednesday): From $4 we get {$7, $8}. From $5 we get {$8, $10}. How many DIFFERENT amounts are possible on Wednesday?',
        choices: ['2', '3 ($7, $8, $10)', '4'],
        correct: 1,
        explain:
          'Great catch! $8 shows up twice, so Wednesday has 3 distinct amounts: {$7, $8, $10}.',
      },
      {
        prompt:
          'Step 3 (Thursday): Apply (+3) and (×2) to {$7, $8, $10}: 7→{10,14}, 8→{11,16}, 10→{13,20}. How many DIFFERENT totals?',
        choices: ['5', '6', '8'],
        correct: 1,
        explain: '{10, 11, 13, 14, 16, 20} are all different — 6 possible amounts!',
      },
    ],
    fullExplanation:
      'Mon: {2}. Tue: {4, 5}. Wed: {7, 8, 10} (note 4×2 = 5+3 = 8). Thu: {10, 14, 11, 16, 13, 20} — 6 distinct amounts.',
    twin: {
      text: 'Soccer Twin Drill: On Monday a striker has 1 stamina token. Each day he either adds 2 tokens or doubles them. How many different token amounts can he have on Wednesday (2 days later)?',
      options: ['2', '3', '4', '5'],
      answer: 1,
      explain:
        'Mon: {1}. Tue: {2, 3}. Wed: from 2 → {4, 4} (duplicate!), from 3 → {5, 6}. Distinct: {4, 5, 6} → 3 amounts!',
    },
  },
  {
    id: '2024-9',
    source: '2024 AMC 8, Problem #9 (MAA)',
    topic: 'Algebra',
    difficulty: 'medium',
    text: "All the marbles in Maria's collection are red, green, or blue. Maria has half as many red marbles as green marbles, and twice as many blue marbles as green marbles. Which of the following could be the total number of marbles in Maria's collection?",
    options: ['24', '25', '26', '27', '28'],
    answer: 4,
    hint: "Avoid fractions! Call the smallest group (red marbles) 'r'. Then how many green and blue marbles does Maria have in terms of r?",
    wrongFeedback: {
      0: '24 is a multiple of 6 and 8 — did you forget to count the red marbles, or add the ratios as 1 + 2 + 3 = 6?',
      1: "25 isn't divisible by the sum of the ratio parts (1 + 2 + 4 = 7).",
      2: 'Check the blue marbles! Blue is twice GREEN (2 × 2r = 4r), not twice red!',
      3: 'Almost! Add 1 part red + 2 parts green + 4 parts blue = 7 parts total. Which choice is a multiple of 7?',
    },
    steps: [
      {
        prompt:
          'Step 1 (Pick Smart Variables): Suppose Maria has r red marbles. Since red is HALF of green, how many green marbles does she have?',
        choices: ['r', '2r', '4r'],
        correct: 1,
        explain: 'Smart! Calling red = r avoids all fractions, so green = 2r.',
      },
      {
        prompt:
          'Step 2: Maria has TWICE as many blue marbles as green marbles. Since green = 2r, how many blue marbles does she have?',
        choices: ['2r', '3r', '4r'],
        correct: 2,
        explain: 'Yes! Twice 2r is 4r blue marbles.',
      },
      {
        prompt:
          'Step 3: Total marbles = r + 2r + 4r = 7r, so the total MUST be a multiple of 7! Which choice is a multiple of 7?',
        choices: ['24', '27', '28'],
        correct: 2,
        explain: '28 = 7 × 4 (4 red, 8 green, 16 blue).',
      },
    ],
    fullExplanation:
      'Let red = r. Then green = 2r and blue = 2(2r) = 4r. Total = r + 2r + 4r = 7r, which must be a multiple of 7. Only 28 works.',
    twin: {
      text: 'Soccer Twin Drill: A ball bag has only yellow, green, and blue soccer balls. There are half as many yellow as green, and three times as many blue as green. Which could be the total number of balls?',
      options: ['25', '27', '30', '32'],
      answer: 1,
      explain: 'Yellow = x, Green = 2x, Blue = 6x. Total = 9x. The only multiple of 9 is 27!',
    },
  },
  {
    id: '2024-10',
    source: '2024 AMC 8, Problem #10 (MAA)',
    topic: 'Algebra',
    difficulty: 'medium',
    text: 'In January 1980, the Mauna Loa Observatory recorded carbon dioxide (CO₂) levels of 338 ppm (parts per million). Over the years the average CO₂ reading has increased by about 1.515 ppm each year. What is the expected CO₂ level in ppm in January 2030? Round your answer to the nearest integer.',
    options: ['399', '414', '420', '444', '459'],
    answer: 1,
    hint: 'First find how many years pass from 1980 to 2030. Multiplying by 50 is super easy: multiply by 100, then cut in half!',
    wrongFeedback: {
      0: 'Did you use 40 years instead of 50 years? Check: 2030 − 1980 = 50 years!',
      2: "Close! Let's compute 50 × 1.515 carefully without estimating too high.",
      3: 'Check your decimal place when multiplying 1.515 × 50!',
      4: 'Way too high — remember 50 × 1.5 is only 75, so 338 + 75 is right around 413–414!',
    },
    steps: [
      {
        prompt: 'Step 1: How many years pass from January 1980 to January 2030?',
        choices: ['40 years', '50 years', '60 years'],
        correct: 1,
        explain: 'Correct! 2030 − 1980 = 50 years.',
      },
      {
        prompt:
          'Step 2 (Mental Math Trick!): To do 50 × 1.515 quickly, first do 100 × 1.515 = 151.5, then divide by 2! What is 151.5 ÷ 2?',
        choices: ['75.25', '75.75', '76.50'],
        correct: 1,
        explain: 'Clean footwork! Half of 150 is 75, and half of 1.5 is 0.75 → 75.75.',
      },
      {
        prompt:
          'Step 3: Add the increase to the starting level: 338 + 75.75 = 413.75. Rounded to the nearest integer, what is it?',
        choices: ['413', '414', '415'],
        correct: 1,
        explain: '413.75 rounds up to 414 ppm.',
      },
    ],
    fullExplanation:
      'There are 2030 − 1980 = 50 years. Total increase = 50 × 1.515 = 75.75. New level = 338 + 75.75 = 413.75 ≈ 414.',
    twin: {
      text: "Soccer Twin Drill: In 2000, a soccer stadium held 20,000 fans. Every year, capacity increased by 450 seats. What is the stadium's capacity in 2040?",
      options: ['34,000', '36,000', '38,000', '40,000'],
      answer: 2,
      explain: '40 years × 450 = 18,000 new seats. 20,000 + 18,000 = 38,000 seats!',
    },
  },
  {
    id: '2024-11',
    source: '2024 AMC 8, Problem #11 (MAA)',
    topic: 'Geometry',
    difficulty: 'medium',
    text: 'The coordinates of △ABC are A(5, 7), B(11, 7), and C(3, y), with y > 7. The area of △ABC is 12. What is the value of y?',
    diagramId: 'coord-triangle',
    options: ['8', '9', '10', '11', '12'],
    answer: 3,
    hint: 'Notice A(5, 7) and B(11, 7) have the EXACT same y-coordinate (7)! That means side AB is perfectly flat — use it as your base!',
    wrongFeedback: {
      0: 'Too low — remember the height is y − 7, and you need ½ × base × height = 12.',
      1: "Aha! Classic AMC trap: did you forget the ½ in Area = ½ × base × height? If you did 6 × h = 12, you'd get h = 2 → y = 9!",
      2: 'Check the length of base AB: 11 − 5 = 6. Now solve ½ × 6 × height = 12!',
      4: 'So close! Base = 6 gives height = 4, so y = 7 + 4 = 11 (not 12).',
    },
    steps: [
      {
        prompt:
          'Step 1 (Find the Flat Base): Since A(5, 7) and B(11, 7) are both on the line y = 7, what is the length of base AB?',
        choices: ['5', '6', '8'],
        correct: 1,
        explain: 'Nice! 11 − 5 = 6 units long.',
      },
      {
        prompt:
          'Step 2 (Find the Height): Area of a triangle = ½ × base × height. If ½ × 6 × h = 12, what is the height h?',
        choices: ['2', '4', '6'],
        correct: 1,
        explain: 'Awesome! ½ × 6 = 3, and 3 × 4 = 12, so height h = 4.',
      },
      {
        prompt:
          'Step 3 (Find y): Since base AB sits at height 7 and C is 4 units ABOVE it (y > 7), what is y?',
        choices: ['9', '11', '13'],
        correct: 1,
        explain: 'y = 7 + 4 = 11.',
      },
    ],
    fullExplanation:
      'Segment AB is horizontal at y = 7 with length 11 − 5 = 6. Using Area = ½ × 6 × (y − 7) = 12 gives 3(y − 7) = 12, so y − 7 = 4 and y = 11.',
    twin: {
      text: "Soccer Twin Drill: Three training cones are at A(2, 4), B(10, 4), and C(5, y) with y > 4. If the triangle's area is 20, what is y?",
      options: ['7', '8', '9', '10'],
      answer: 2,
      explain: 'Base AB = 10 − 2 = 8. ½ × 8 × (y − 4) = 20 → 4(y − 4) = 20 → y − 4 = 5 → y = 9!',
    },
  },
  {
    id: '2024-12',
    source: '2024 AMC 8, Problem #12 (MAA)',
    topic: 'Algebra',
    difficulty: 'medium',
    text: 'Rohan keeps a total of 90 guppies in 4 fish tanks. There is 1 more guppy in the 2nd tank than in the 1st tank. There are 2 more in the 3rd tank than in the 2nd tank. There are 3 more in the 4th tank than in the 3rd tank. How many guppies are in the 4th tank?',
    options: ['20', '21', '23', '24', '26'],
    answer: 4,
    hint: 'Read carefully! Each tank compares to the PREVIOUS tank — not all to the 1st tank!',
    wrongFeedback: {
      0: 'VAR Catch! 20 is the number of guppies in the 1st tank! You solved for x correctly — now read the final question: it asks for the 4th tank!',
      1: '21 is the 2nd tank (20 + 1). Keep going to the 4th tank!',
      2: '23 is the 3rd tank (21 + 2). Just one more step to the 4th tank!',
      3: 'Careful! Did you write x, x+1, x+2, x+3? Notice the 3rd tank has 2 more than the 2nd (so x+3), and the 4th has 3 more than the 3rd (so x+6)!',
    },
    steps: [
      {
        prompt:
          'Step 1 (Build Each Tank): Let Tank 1 = x. Tank 2 = x + 1. Tank 3 has 2 more than Tank 2, so Tank 3 = x + 3. What is Tank 4 (3 more than Tank 3)?',
        choices: ['x + 3', 'x + 5', 'x + 6'],
        correct: 2,
        explain: 'Sharp reading! (x + 3) + 3 = x + 6.',
      },
      {
        prompt:
          'Step 2 (Solve for x): Add all 4 tanks: x + (x+1) + (x+3) + (x+6) = 4x + 10 = 90. What is x?',
        choices: ['18', '20', '22'],
        correct: 1,
        explain: "Nice! 4x = 80, so x = 20 (that's Tank 1).",
      },
      {
        prompt:
          'Step 3 (Answer the Question Asked!): How many guppies are in the 4th tank (x + 6)?',
        choices: ['23', '25', '26'],
        correct: 2,
        explain: '20 + 6 = 26 guppies in the 4th tank!',
      },
    ],
    fullExplanation:
      'Let the 1st tank have x guppies. Then the four tanks have x, x+1, x+3, and x+6. Summing gives 4x + 10 = 90 → x = 20. The 4th tank has 20 + 6 = 26.',
    twin: {
      text: 'Soccer Twin Drill: A team scores 50 goals across 4 tournaments. Tournament 2 has 1 more goal than #1, #3 has 2 more than #2, and #4 has 3 more than #3. How many goals in Tournament #4?',
      options: ['10', '13', '16', '18'],
      answer: 2,
      explain: '4x + 10 = 50 → 4x = 40 → x = 10. Tournament #4 has 10 + 6 = 16 goals!',
    },
  },
  {
    id: '2017-17',
    source: '2017 AMC 8, Problem #17 (MAA)',
    topic: 'Algebra',
    difficulty: 'medium',
    text: 'Starting with some gold coins and some empty treasure chests, I tried to put 9 gold coins in each treasure chest, but that left 2 treasure chests empty. So instead I put 6 gold coins in each treasure chest, but then I had 3 gold coins left over. How many gold coins did I have?',
    options: ['9', '27', '45', '63', '81'],
    answer: 2,
    hint: 'Both ways count the SAME pile of gold coins! Let c be the number of chests, and write an equation setting the two coin counts equal.',
    wrongFeedback: {
      0: 'With 9 coins, putting 9 in a chest uses 1 chest, leaving 2 empty (3 chests total). But 6×3 + 3 = 21 ≠ 9!',
      1: "Check 27 coins: 27 ÷ 9 = 3 full chests + 2 empty = 5 chests. Putting 6 per chest gives 30 coins — doesn't leave 3 left over!",
      3: 'Check 63 coins: 63 ÷ 9 = 7 full chests + 2 empty = 9 chests. Putting 6 per chest uses 54 coins, leaving 9 left over (not 3)!',
      4: 'Check 81 coins: 81 ÷ 9 = 9 full + 2 empty = 11 chests. 6×11 = 66, leaving 15 left over (not 3)!',
    },
    steps: [
      {
        prompt:
          'Step 1: Let c be the number of treasure chests. Putting 9 coins in all chests EXCEPT 2 empty ones gives how many coins?',
        choices: ['9c − 2', '9(c − 2)', '9c + 2'],
        correct: 1,
        explain: 'Spot on! (c − 2) chests each hold 9 coins → 9(c − 2) = 9c − 18.',
      },
      {
        prompt:
          'Step 2: Putting 6 coins in all c chests with 3 left over gives 6c + 3. Solve 9c − 18 = 6c + 3 for the number of chests c!',
        choices: ['5 chests', '7 chests', '9 chests'],
        correct: 1,
        explain: 'Nice! Subtract 6c and add 18: 3c = 21, so c = 7 chests.',
      },
      {
        prompt: 'Step 3: Now find the total number of gold coins: 6(7) + 3 = ?',
        choices: ['42', '45', '63'],
        correct: 1,
        explain: '45 coins (Check: 45 ÷ 9 = 5 full chests, leaving 7 − 5 = 2 empty chests!).',
      },
    ],
    fullExplanation:
      'If there are c chests, total coins = 9(c − 2) = 6c + 3. Solving 9c − 18 = 6c + 3 gives 3c = 21 → c = 7. Total coins = 6(7) + 3 = 45.',
    twin: {
      text: 'Soccer Twin Drill: A coach puts 8 soccer balls in each bag, leaving 2 bags empty. Instead, she puts 5 balls in each bag and has 5 balls left over. How many soccer balls are there?',
      options: ['32', '40', '48', '56'],
      answer: 1,
      explain: '8(b − 2) = 5b + 5 → 3b = 21 → b = 7 bags. Total balls = 5(7) + 5 = 40!',
    },
  },
  {
    id: '2018-9',
    source: '2018 AMC 8, Problem #9 (MAA)',
    topic: 'Geometry',
    difficulty: 'medium',
    text: 'Bob is tiling the floor of his 12 foot by 16 foot living room. He plans to place 1-foot by 1-foot square tiles to form a 1-foot border along all four edges of the room, and to fill in the rest of the floor with 2-foot by 2-foot square tiles. How many tiles will he use in total?',
    diagramId: 'tiled-room',
    options: ['48', '87', '91', '96', '120'],
    answer: 1,
    hint: 'Be careful! A 1-foot border on ALL FOUR sides trims 2 feet off the length AND 2 feet off the width of the inner rectangle!',
    wrongFeedback: {
      0: '48 is how many 2×2 tiles would cover the WHOLE 12×16 floor without any border!',
      2: 'Watch the 4 corners of the border! Did you count 12+12+16+16 = 56 for the border? That double-counts the 4 corner tiles!',
      3: 'Check the inner rectangle size: removing 1 ft from BOTH left and right makes the width 12 − 2 = 10, not 11!',
      4: 'Way too many — remember each 2×2 tile covers 4 square feet of the inner area, not 1!',
    },
    steps: [
      {
        prompt:
          'Step 1 (Inner Rectangle): Removing a 1-ft border from top, bottom, left, AND right shrinks 12 × 16 down to what dimensions?',
        choices: ['11 ft × 15 ft', '10 ft × 14 ft', '10 ft × 15 ft'],
        correct: 1,
        explain: 'Yes! Subtract 2 from BOTH dimensions: (12−2) × (16−2) = 10 × 14.',
      },
      {
        prompt:
          'Step 2 (Big 2×2 Tiles): The inner 10 × 14 floor has area 140 sq ft. Each 2×2 tile has area 4 sq ft. How many 2×2 tiles fit inside?',
        choices: ['30', '35', '40'],
        correct: 1,
        explain: 'Clean! 140 ÷ 4 = 35 tiles (5 rows of 7).',
      },
      {
        prompt:
          'Step 3 (Border 1×1 Tiles): Border area = Whole room (12×16 = 192) minus Inner room (140) = 52 tiles. Total tiles = 52 + 35 = ?',
        choices: ['85', '87', '91'],
        correct: 1,
        explain: '52 border tiles + 35 big tiles = 87 tiles total.',
      },
    ],
    fullExplanation:
      'Inner rectangle is 10 × 14 = 140 sq ft, requiring 140 ÷ 4 = 35 tiles of size 2×2. The 1-ft border has area 12×16 − 140 = 192 − 140 = 52 sq ft, requiring 52 tiles of size 1×1. Total = 52 + 35 = 87.',
    twin: {
      text: 'Soccer Twin Drill: A 10 ft × 14 ft locker room gets a 1-ft border of 1×1 tiles around all four edges, and 2×2 tiles fill the inside. How many tiles in total?',
      options: ['64', '68', '72', '76'],
      answer: 1,
      explain:
        'Inner = 8 × 12 = 96 sq ft → 96 ÷ 4 = 24 big tiles. Border = 140 − 96 = 44 small tiles. Total = 44 + 24 = 68!',
    },
  },
  {
    id: '2024-17',
    source: '2024 AMC 8, Problem #17 (MAA)',
    topic: 'Counting & Probability',
    difficulty: 'hard',
    text: 'A chess king attacks all the squares one step away from it, horizontally, vertically, or diagonally. Suppose a white king and a black king are placed on different squares of a 3 × 3 grid so that they do not attack each other. In how many ways can this be done?',
    diagramId: 'chess-grid',
    options: ['20', '24', '27', '28', '32'],
    answer: 4,
    hint: 'Use Symmetry Casework! Place the White King first — there are only 3 types of squares on a 3×3 board: Center (1), Corners (4), and Edges (4).',
    wrongFeedback: {
      0: "20 is ONLY the corner case (4 corners × 5 safe spots = 20)! Don't forget the 4 edge squares!",
      1: 'Check how many safe squares remain when White is on an Edge (3 safe spots) vs. a Corner (5 safe spots)!',
      2: "Remember the White King and Black King are DIFFERENT colors, so don't divide by 2! Let's count Corners + Edges carefully.",
      3: 'Close! Check the Corner case again: a corner king occupies 1 square and attacks 3 neighbors, leaving 9 − 4 = 5 safe squares (not 4)!',
    },
    steps: [
      {
        prompt:
          'Step 1 (Center Square): If the White King sits in the red Center square, it attacks ALL 8 other squares! How many safe spots for the Black King?',
        choices: ['0', '2', '4'],
        correct: 0,
        explain: 'Zero! Neither king can ever go in the center.',
      },
      {
        prompt:
          'Step 2 (Blue Corners — 4 of them): Put White in the top-left corner. It sits on 1 square and attacks 3 neighbors (right, down, diagonal). How many of the 9 squares are left safe for Black?',
        choices: ['4', '5', '6'],
        correct: 1,
        explain:
          'Awesome! 9 − 1 − 3 = 5 safe squares. Since there are 4 corners, that is 4 × 5 = 20 ways!',
      },
      {
        prompt:
          'Step 3 (Yellow Edges — 4 of them): Put White on the top-middle edge. It sits on 1 square and attacks 5 neighbors, leaving ONLY the 3 bottom-row squares safe! Add Corners (20) + Edges (4 × 3 = 12):',
        choices: ['28', '32', '36'],
        correct: 1,
        explain: '20 + 12 = 32 ways!',
      },
    ],
    fullExplanation:
      'Place the White King first by symmetry: Center (1 square) → 0 safe spots. Corners (4 squares) → each leaves 9 − 4 = 5 safe spots → 4 × 5 = 20. Edges (4 squares) → each leaves 9 − 6 = 3 safe spots → 4 × 3 = 12. Total = 20 + 12 = 32.',
    twin: {
      text: 'Soccer Twin Drill: A red striker and a blue defender are placed on different squares of a 2 × 3 tactical grid so they do NOT share an edge or corner (not 1 king-move apart). In how many ways can this be done?',
      options: ['4', '6', '8', '12'],
      answer: 2,
      explain:
        'Middle-edge squares (2 of them) touch ALL 5 other squares → 0 ways. Each of the 4 corners leaves the 2 squares on the opposite end safe → 4 × 2 = 8 ways!',
    },
  },
  {
    id: '2024-18',
    source: '2024 AMC 8, Problem #18 (MAA)',
    topic: 'Geometry',
    difficulty: 'hard',
    text: 'Three concentric circles centered at O have radii of 1, 2, and 3. Points B and C lie on the largest circle. The region between the two smaller circles is shaded, as is the portion of the region between the two larger circles bounded by central angle ∠BOC, as shown. Suppose the shaded and unshaded regions are equal in area. What is the measure of ∠BOC in degrees?',
    diagramId: 'concentric-circles',
    options: ['108', '120', '135', '144', '150'],
    answer: 0,
    hint: 'Compute the area of each ring using πr²! The total circle is 9π, so HALF of it is 4.5π. See how much of 4.5π is already shaded in the middle ring!',
    wrongFeedback: {
      1: '120° is 1/3 of the outer ring (5π/3 ≈ 1.67π), which would push the total shaded area to 4.67π — slightly MORE than half (4.5π)!',
      2: '135° is 3/8 of the outer ring. Check the area of the outer ring: 3²π − 2²π = 5π!',
      3: '144° is 2/5 of the circle (2π from the outer ring). That gives 3π + 2π = 5π shaded — too big! We only want 4.5π!',
      4: 'Way too large — remember the shaded middle ring already gives us 3π out of the 4.5π we need!',
    },
    steps: [
      {
        prompt:
          'Step 1 (Target Area): The largest circle has radius 3, so total area = 3²π = 9π. For shaded and unshaded to be EQUAL, how much total shaded area do we need?',
        choices: ['3π', '4.5π', '5π'],
        correct: 1,
        explain: 'Yes! Half of 9π is 4.5π.',
      },
      {
        prompt:
          'Step 2 (Ring Areas): The shaded middle ring has area 2²π − 1²π = 3π. The outer ring has area 3²π − 2²π = 5π. How much MORE shaded area do we need from the outer ring to reach 4.5π?',
        choices: ['1π', '1.5π', '2π'],
        correct: 1,
        explain: 'Exact! 4.5π − 3π = 1.5π needed from the outer ring of 5π.',
      },
      {
        prompt:
          'Step 3 (Convert Fraction to Angle): 1.5π out of 5π is the fraction 1.5 / 5 = 3 / 10. What is (3 / 10) × 360°?',
        choices: ['108°', '120°', '144°'],
        correct: 0,
        explain: '(3/10) × 360° = 3 × 36° = 108°!',
      },
    ],
    fullExplanation:
      'Total area = 9π, so shaded area must be 4.5π. Middle ring = 4π − π = 3π. Outer ring = 9π − 4π = 5π. Needed from outer ring = 4.5π − 3π = 1.5π. Fraction = 1.5π / 5π = 3/10, so ∠BOC = (3/10) × 360° = 108°.',
    twin: {
      text: 'Soccer Twin Drill: Two concentric circles at O have radii 1 and 2. The entire inner circle (radius 1) is shaded, PLUS a slice ∠BOC of the outer ring. If shaded and unshaded areas are equal, what is ∠BOC?',
      options: ['90°', '108°', '120°', '150°'],
      answer: 2,
      explain:
        'Total = 4π → half = 2π. Inner circle = 1π, outer ring = 3π. Need 1π more from 3π → 1/3 of 360° = 120°!',
    },
  },
  {
    id: '2024-19',
    source: '2024 AMC 8, Problem #19 (MAA)',
    topic: 'Counting & Probability',
    difficulty: 'hard',
    text: 'Jordan owns 15 pairs of sneakers. Three-fifths of the pairs are red and the rest are white. Two-thirds of the pairs are high-top and the rest are low-top. The red high-top sneakers make up a fraction of the collection. What is the least possible value of this fraction?',
    options: ['0', '1/5', '4/15', '1/3', '2/5'],
    answer: 2,
    hint: 'Turn the fractions into actual counts out of 15! To MINIMIZE red high-tops, make as many high-tops WHITE as possible!',
    wrongFeedback: {
      0: "Can there be 0 red high-tops? There are 10 high-tops, but ONLY 6 white sneakers! So you can't make all 10 high-tops white!",
      1: '1/5 is 3 pairs out of 15. Check again: 10 high-tops minus 6 white sneakers leaves how many that MUST be red?',
      3: '1/3 is 5 pairs out of 15 — we can push the overlap even lower! Put ALL 6 white sneakers into the high-top group.',
      4: '2/5 is 6 pairs (the total number of white sneakers), not the minimum red high-tops!',
    },
    steps: [
      {
        prompt:
          'Step 1 (Actual Counts): Out of 15 pairs, 3/5 are red and 2/3 are high-top. How many pairs are RED, and how many are HIGH-TOP?',
        choices: ['6 red, 10 high-top', '9 red, 10 high-top', '9 red, 12 high-top'],
        correct: 1,
        explain: 'Nice! (3/5)×15 = 9 red (so 6 white). (2/3)×15 = 10 high-top (so 5 low-top).',
      },
      {
        prompt:
          'Step 2 (Minimize Overlap): We have 10 high-tops and want as FEW red ones as possible. If ALL 6 white pairs are high-tops, how many high-tops MUST still be red?',
        choices: ['3', '4', '5'],
        correct: 1,
        explain: '10 − 6 = 4 (same as the overlap formula: 9 + 10 − 15 = 4!).',
      },
      {
        prompt:
          'Step 3 (Write as Fraction): 4 red high-tops out of 15 total pairs is what fraction?',
        choices: ['1/5', '4/15', '1/3'],
        correct: 1,
        explain: 'Minimum fraction = 4/15!',
      },
    ],
    fullExplanation:
      'Jordan has (3/5)×15 = 9 red pairs (6 white) and (2/3)×15 = 10 high-tops. By minimum overlap (Pigeonhole Principle), at least 9 + 10 − 15 = 4 pairs must be BOTH red and high-top → 4/15.',
    twin: {
      text: 'Soccer Twin Drill: A squad has 20 players. 3/4 are right-footed and 4/5 wear high-top cleats. What is the LEAST possible fraction of the squad that are BOTH right-footed and wear high-top cleats?',
      options: ['9/20', '1/2', '11/20', '3/5'],
      answer: 2,
      explain:
        'Right-footed = 15. High-top = 16. Minimum overlap = 15 + 16 − 20 = 11 players → 11/20!',
    },
  },
  {
    id: '2024-25',
    source: '2024 AMC 8, Problem #25 (MAA — Final Boss)',
    topic: 'Counting & Probability',
    difficulty: 'hard',
    text: 'A small airplane has 4 rows of seats with 3 seats in each row. Eight passengers have boarded the plane and are distributed randomly among the seats. A married couple is next to board. What is the probability there will be 2 adjacent seats in the same row for the couple?',
    diagramId: 'airplane-seats',
    options: ['8/15', '32/55', '20/33', '34/55', '8/11'],
    answer: 2,
    hint: 'Problem #25 Super-Move: Focus on the 4 EMPTY seats instead of the 8 passengers, and use COMPLEMENTARY COUNTING (Good = Total − Bad)!',
    wrongFeedback: {
      0: "Close, you're in the right neighborhood! Remember total ways to pick 4 empty seats is C(12,4) = 495. Let's carefully count all 3 'Bad' cases!",
      1: 'Check the Bad case (2, 1, 1, 0): 4 rows can hold the 2 ends, C(3,2)=3 pairs of rows hold the 1s, and each 1-seat row has 3 seat options!',
      3: 'Almost! Did you miss one of the 3 Bad row-patterns? They are (2,2,0,0), (2,1,1,0), and (1,1,1,1).',
      4: "8/11 = 24/33 is too high — let's count the Bad arrangements where NO two empty seats touch!",
    },
    steps: [
      {
        prompt:
          'Step 1 (Flip the Perspective!): 8 passengers fill 8 of the 12 seats, leaving 4 EMPTY seats. How many total ways can 4 empty seats be chosen from 12 seats: C(12, 4) = (12×11×10×9) ÷ (4×3×2×1)?',
        choices: ['330', '495', '660'],
        correct: 1,
        explain: 'Boss-level arithmetic! 12÷(4×3)=1, 10÷2=5 → 11 × 5 × 9 = 495 total layouts.',
      },
      {
        prompt:
          "Step 2 (Count BAD layouts — NO adjacent empty seats!): In a 3-seat row, the only way to have 2 non-adjacent empty seats is seats #1 & #3 (1 way). For 1 empty seat, there are 3 ways. Check the 3 Bad row patterns:\n• (2,2,0,0): 6 ways\n• (1,1,1,1): 3⁴ = 81 ways\n• (2,1,1,0): 4 ways for the '2'-row × 3 ways to pick the two '1'-rows × 3 × 3 = ?",
        choices: ['72', '108', '144'],
        correct: 1,
        explain: 'YES! 4 × 3 × 3 × 3 = 108 ways. So total BAD layouts = 6 + 81 + 108 = 195!',
      },
      {
        prompt:
          'Step 3 (Final Strike!): GOOD layouts = 495 − 195 = 300. Simplify the fraction 300 / 495 (divide top & bottom by 15)!',
        choices: ['18/33', '20/33', '22/33'],
        correct: 1,
        explain: 'You beat AMC 8 Problem #25! 300/495 = 20/33!',
      },
    ],
    fullExplanation:
      'There are 4 empty seats out of 12, giving C(12,4) = 495 equally likely arrangements. Count BAD arrangements (no 2 adjacent empty seats in any row): Case (2,2,0,0) has C(4,2)×1 = 6; Case (2,1,1,0) has 4×C(3,2)×1×3×3 = 108; Case (1,1,1,1) has 3⁴ = 81. Total bad = 195, so good = 495 − 195 = 300. Probability = 300/495 = 20/33.',
    twin: {
      text: 'Soccer Twin Drill: A team bench has 2 rows of 3 seats (6 seats total). 4 players sit randomly, leaving 2 empty seats. What is the probability the 2 empty seats are adjacent in the same row?',
      options: ['1/5', '4/15', '1/3', '2/5'],
      answer: 1,
      explain:
        'Total pairs of empty seats = C(6,2) = 15. Adjacent pairs: 2 in Row 1 + 2 in Row 2 = 4. Probability = 4/15!',
    },
  },
];

export const QUESTIONS: AMCQuestion[] = [
  ...PAST_AMC8_QUESTIONS,
  ...HONOR_ROLL_CURATED,
  ...generateHonorRollBank(),
  ...generateExpandedAmc8Bank(),
];

export interface PlaybookSection {
  title: string;
  category: string;
  formulas: { label: string; expression: string; note: string }[];
}

export const PLAYBOOK_SECTIONS: PlaybookSection[] = [
  {
    title: 'Number Theory & Sense',
    category: '01',
    formulas: [
      {
        label: 'Sum of 1 to n',
        expression: 'n × (n + 1) ÷ 2',
        note: 'Pair the ends (e.g., 1 + 9 = 10) for instant sums.',
      },
      {
        label: 'Units Digit Trick',
        expression: 'Track ones digits only',
        note: 'Only ones digits affect the final ones digit when adding, subtracting, or multiplying.',
      },
      {
        label: 'Divisibility by 6',
        expression: 'Even AND digit sum ÷ 3',
        note: 'Must satisfy both the rule for 2 and the rule for 3.',
      },
      {
        label: 'Perfect Squares to Know',
        expression: '1, 4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144, 169, 196, 225',
        note: 'Memorizing up to 15² saves precious minutes.',
      },
    ],
  },
  {
    title: 'Geometry Sniper Moves',
    category: '02',
    formulas: [
      {
        label: 'Triangle Area',
        expression: '½ × base × height',
        note: 'Always look for horizontal or vertical bases on coordinate grids.',
      },
      {
        label: 'Circle & Sector Area',
        expression: 'A = πr²  ·  Slice = (θ / 360) × πr²',
        note: 'A central angle θ° takes θ / 360 of the full circle.',
      },
      {
        label: 'Cut & Subtract',
        expression: 'Shaded = Big Shape − Unshaded Holes',
        note: 'Ideal for nested squares, borders, and composite shapes.',
      },
      {
        label: 'Ring (Annulus) Area',
        expression: 'π(R² − r²)',
        note: 'Compute concentric ring areas cleanly without decimal π.',
      },
    ],
  },
  {
    title: 'Counting & Probability',
    category: '03',
    formulas: [
      {
        label: 'Complementary Counting',
        expression: 'Good = Total − Bad',
        note: 'Massive time-saver on late-exam questions like #25.',
      },
      {
        label: 'Choose 2 Formula',
        expression: 'C(n, 2) = n(n − 1) ÷ 2',
        note: 'Number of unordered pairs from n items.',
      },
      {
        label: 'Minimum Overlap (Pigeonhole)',
        expression: 'Min Both = Group A + Group B − Total',
        note: 'Guaranteed overlap when two groups exceed the total size.',
      },
      {
        label: 'Symmetry Casework',
        expression: 'Corners · Edges · Center',
        note: 'Split grids by symmetric cell types to avoid double counting.',
      },
    ],
  },
  {
    title: 'Algebra & Match Pacing',
    category: '04',
    formulas: [
      {
        label: 'Name the Smallest Variable x',
        expression: 'Smallest = x (or 2x with halves)',
        note: 'Eliminates messy fractions from ratio word problems.',
      },
      {
        label: 'Official AMC 8 Format',
        expression: '25 Questions · 40 Minutes · No Calculators',
        note: 'Zero penalty for wrong answers — never leave a blank.',
      },
      {
        label: '40-Minute Pacing Plan',
        expression: '~10m (#1–10) · ~15m (#11–20) · ~15m (#21–25)',
        note: 'Bank clean early goals to earn deep thinking time on bosses.',
      },
    ],
  },
];

export interface StudyResource {
  name: string;
  description: string;
  url: string;
  host: string;
}

export const STUDY_RESOURCES: StudyResource[] = [
  {
    name: 'AoPS Wiki — Full AMC 8 Archive (1985–2026)',
    description: 'Every official past AMC 8 exam with multiple community-written step-by-step solutions.',
    url: 'https://artofproblemsolving.com/wiki/index.php/AMC_8_Problems_and_Solutions',
    host: 'artofproblemsolving.com',
  },
  {
    name: 'LIVE by Po-Shen Loh — Free Timed Past Contests',
    description: 'Official MAA AMC 8 exams formatted as timed online tests with Small Hint & Big Hint scaffolding.',
    url: 'https://live.poshenloh.com/past-contests/amc8',
    host: 'live.poshenloh.com',
  },
  {
    name: 'OmegaLearn — Mastering AMC 8 (Free Book + Videos)',
    description: 'Comprehensive middle-school competition math textbook covering Algebra, Geometry, Number Theory, and Counting.',
    url: 'https://www.omegalearn.org/mastering-amc8',
    host: 'omegalearn.org',
  },
  {
    name: 'AoPS Alcumus — Adaptive Problem Trainer',
    description: 'Free interactive problem-solving trainer that dynamically adjusts difficulty by topic.',
    url: 'https://artofproblemsolving.com/alcumus',
    host: 'artofproblemsolving.com',
  },
  {
    name: 'MAA Official AMC 8 Website',
    description: 'Official contest rules, dates, scoring guidelines, and sample competitions.',
    url: 'https://maa.org/math-competitions/amc-8',
    host: 'maa.org',
  },
];
