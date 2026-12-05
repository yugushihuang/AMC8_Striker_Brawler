import { AMCQuestion, DIFFICULTY_LABELS, Topic } from '../data/questions';

export interface WorkedStage {
  stepNumber: number;
  title: string;
  keyQuestion: string;
  keyResult: string;
  detail: string;
}

export interface OtherTrapNote {
  letter: string;
  optionText: string;
  reason: string;
}

export interface BigExplanationData {
  source: string;
  topic: Topic;
  tierLabel: string;
  yourPickLetter: string;
  yourPickText: string;
  correctLetter: string;
  correctText: string;
  trapDiagnosis: string;
  coreConceptTitle: string;
  keyFormula: string;
  examShortcut: string;
  workedStages: WorkedStage[];
  finalSynthesis: string;
  otherTraps: OtherTrapNote[];
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

interface TopicPlaybookEntry {
  conceptTitle: string;
  keyFormula: string;
  examShortcut: string;
}

const TOPIC_PLAYBOOK: Record<Topic, TopicPlaybookEntry> = {
  'Number Sense': {
    conceptTitle: 'Rate, Percentage & Structure Sense',
    keyFormula:
      'Original = New ÷ (1 ± r)  |  Average Speed = Total Distance ÷ Total Time  |  Check units & remainders first',
    examShortcut:
      'AMC 8 Shortcut: Never add percentages or average two speeds directly! Test with a clean number like 100 or the LCM of the speeds to verify your answer in 15 seconds.',
  },
  Algebra: {
    conceptTitle: 'Define Variables, Balance Equations & Spot Patterns',
    keyFormula:
      'Sum of Arithmetic Sequence = n · (first + last) / 2  |  Elimination: add or subtract two equations to kill one variable fast',
    examShortcut:
      'AMC 8 Shortcut: Before solving for x, re-read the final question! AMC 8 loves asking for 2x, x + y, or the 4th item instead of x itself.',
  },
  Geometry: {
    conceptTitle: 'Area Ratios, Right Triangles & Complementary Decomposition',
    keyFormula:
      'Triangle Area = ½·b·h  |  Similar Figures: Area Ratio = (Scale Factor)²  |  Right Triangle Altitude: h = (a·b)/c',
    examShortcut:
      'AMC 8 Shortcut: Split weird shaded regions into "Big Shape − White Pieces", and memorize Pythagorean triples (3-4-5, 5-12-13, 8-15-17) so you skip heavy square roots.',
  },
  'Counting & Probability': {
    conceptTitle: 'Complementary Counting, Combinations & Systematic Casework',
    keyFormula:
      'P(at least one) = 1 − P(none)  |  C(n, k) = n! / (k!(n−k)!)  |  Grid Paths = C(right + up, up)',
    examShortcut:
      'AMC 8 Shortcut: Whenever you see "at least one" or "avoid a square", subtract the BAD cases from the TOTAL cases—it cuts 10 cases down to 1!',
  },
  'Number Theory': {
    conceptTitle: 'Prime Factorization, Divisibility Rules & Modular Cycles',
    keyFormula:
      'Divisors of pᵃqᵇ = (a+1)(b+1)  |  Trailing Zeros in n! = ⌊n/5⌋ + ⌊n/25⌋  |  Units digits repeat in cycles of 1, 2, or 4',
    examShortcut:
      'AMC 8 Shortcut: Prime-factorize big numbers immediately, and for huge exponents (like 7²⁰²⁵), write the first 4 powers to catch the repeating cycle!',
  },
};

function cleanStagePrompt(rawPrompt: string): { title: string; keyQuestion: string } {
  const cleaned = rawPrompt.replace(/^Step\s*\d+\s*[:—-]\s*/i, '').trim();
  const lines = cleaned.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length >= 2) {
    return { title: lines[0], keyQuestion: lines.slice(1).join(' ') };
  }
  return { title: cleaned, keyQuestion: cleaned };
}

export function buildBigExplanation(
  question: AMCQuestion,
  selectedIndex: number
): BigExplanationData {
  const safeSelected =
    selectedIndex >= 0 && selectedIndex < question.options.length ? selectedIndex : 0;
  const playbook = TOPIC_PLAYBOOK[question.topic];

  const workedStages: WorkedStage[] = question.steps.map((step, idx) => {
    const parsed = cleanStagePrompt(step.prompt);
    return {
      stepNumber: idx + 1,
      title: parsed.title,
      keyQuestion: parsed.keyQuestion,
      keyResult: step.choices[step.correct] ?? '',
      detail: step.explain,
    };
  });

  const otherTraps: OtherTrapNote[] = [];
  for (let i = 0; i < question.options.length; i++) {
    if (i === question.answer || i === safeSelected) continue;
    const reason = question.wrongFeedback[i];
    if (reason) {
      otherTraps.push({
        letter: OPTION_LETTERS[i],
        optionText: question.options[i],
        reason,
      });
    }
  }

  return {
    source: question.source,
    topic: question.topic,
    tierLabel: DIFFICULTY_LABELS[question.difficulty],
    yourPickLetter: OPTION_LETTERS[safeSelected],
    yourPickText: question.options[safeSelected],
    correctLetter: OPTION_LETTERS[question.answer],
    correctText: question.options[question.answer],
    trapDiagnosis:
      question.wrongFeedback[safeSelected] ??
      'This choice comes from a classic AMC 8 setup trap. Follow the step-by-step breakdown below.',
    coreConceptTitle: playbook.conceptTitle,
    keyFormula: playbook.keyFormula,
    examShortcut: `${playbook.examShortcut} Coach Hint for this exact problem: ${question.hint}`,
    workedStages,
    finalSynthesis: question.fullExplanation,
    otherTraps: otherTraps.slice(0, 3),
  };
}
