import { AMCQuestion, CoachStep, Difficulty, Topic } from './questions';

/**
 * Deterministic parametric AMC 8 Honor Roll Question Generator.
 * Generates 120 mathematically verified, unique AMC 8 problems spanning
 * all 5 official AMC 8 domains and 3 difficulty tiers (#1-10, #11-18, #19-25).
 * Every option set has 5 guaranteed-distinct choices with choice-specific VAR feedback.
 */

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function lcm(a: number, b: number): number {
  return (a / gcd(a, b)) * b;
}

function comb(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= Math.min(k, n - k); i++) {
    r = (r * (n - i + 1)) / i;
  }
  return Math.round(r);
}

function fracStr(num: number, den: number): string {
  const g = gcd(num, den);
  const n = num / g;
  const d = den / g;
  return d === 1 ? `${n}` : `${n}/${d}`;
}

interface OptionCandidate {
  label: string;
  feedback: string;
}

function buildFiveOptions(
  correctLabel: string,
  distractors: OptionCandidate[],
  seed: number
): {
  options: [string, string, string, string, string];
  answer: number;
  wrongFeedback: Record<number, string>;
} {
  const seen = new Set<string>([correctLabel]);
  const picked: OptionCandidate[] = [];

  for (const d of distractors) {
    if (!seen.has(d.label) && picked.length < 4) {
      seen.add(d.label);
      picked.push(d);
    }
  }

  // Fallback distinct numeric offsets if any distractor collided
  let bump = 1;
  let guard = 0;
  while (picked.length < 4 && guard < 40) {
    guard += 1;
    let label = '';
    const fracMatch = /^(\d+)\/(\d+)$/.exec(correctLabel);
    const unitMatch = /^(\$?)(\d+(?:\.\d+)?)(.*)$/.exec(correctLabel);

    if (fracMatch) {
      const n = Number(fracMatch[1]);
      const d = Number(fracMatch[2]);
      const nextN = Math.max(1, Math.min(d - 1, n + bump));
      const nextD = nextN === n ? d + Math.abs(bump) : d;
      label = fracStr(nextN, nextD);
    } else if (unitMatch) {
      const prefix = unitMatch[1];
      const baseNum = Number(unitMatch[2]);
      const suffix = unitMatch[3];
      const step = prefix === '$' ? 4 : 1;
      const candidate = Math.max(1, baseNum + bump * step);
      const formatted = Number.isInteger(baseNum) ? `${Math.round(candidate)}` : candidate.toFixed(1);
      label = `${prefix}${formatted}${suffix}`;
    } else {
      label = `${Math.abs(bump) + 2}`;
    }

    if (!seen.has(label)) {
      seen.add(label);
      picked.push({
        label,
        feedback: `Double-check your arithmetic — ${label} does not satisfy the exact condition.`,
      });
    }
    bump = bump > 0 ? -bump : -bump + 1;
  }

  // Deterministic placement of the correct answer across indices 0..4
  const items: Array<{ label: string; isCorrect: boolean; feedback: string }> = [
    { label: correctLabel, isCorrect: true, feedback: '' },
    ...picked.map((d) => ({ label: d.label, isCorrect: false, feedback: d.feedback })),
  ];

  // Deterministic Fisher-Yates shuffle based on seed
  let s = (seed * 2654435761) >>> 0;
  for (let i = items.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }

  const answer = items.findIndex((it) => it.isCorrect);
  const wrongFeedback: Record<number, string> = {};
  items.forEach((it, idx) => {
    if (!it.isCorrect) wrongFeedback[idx] = it.feedback;
  });

  return {
    options: [
      items[0].label,
      items[1].label,
      items[2].label,
      items[3].label,
      items[4].label,
    ],
    answer,
    wrongFeedback,
  };
}

function makeUniqueAlt(base: string, seen: Set<string>): string {
  const fracMatch = /^(\d+)\/(\d+)$/.exec(base);
  const unitMatch = /^(\$?)(\d+(?:\.\d+)?)(.*)$/.exec(base);
  let bump = 1;
  while (bump < 40) {
    let cand = '';
    if (fracMatch) {
      const n = Number(fracMatch[1]);
      const d = Number(fracMatch[2]);
      cand = fracStr(Math.max(1, n + bump), d + (n + bump >= d ? bump + 1 : 0));
    } else if (unitMatch) {
      const num = Number(unitMatch[2]);
      const next = Math.max(1, num + bump * (unitMatch[1] === '$' ? 3 : 2));
      cand = `${unitMatch[1]}${Number.isInteger(num) ? Math.round(next) : next.toFixed(1)}${unitMatch[3]}`;
    } else {
      cand = `${bump + 5}`;
    }
    if (!seen.has(cand)) return cand;
    bump++;
  }
  return `${seen.size + 11}`;
}

function makeTwinOptions(correct: string, wrongs: [string, string, string], seed: number): {
  options: string[];
  answer: number;
} {
  const seen = new Set<string>([correct]);
  const uniq = [correct];
  for (const w of wrongs) {
    if (w && !seen.has(w)) {
      seen.add(w);
      uniq.push(w);
    }
  }
  while (uniq.length < 4) {
    const alt = makeUniqueAlt(correct, seen);
    seen.add(alt);
    uniq.push(alt);
  }
  const arr = uniq.slice(0, 4).map((v, i) => ({ v, ok: i === 0 }));
  const rot = seed % 4;
  const rotated = [...arr.slice(rot), ...arr.slice(0, rot)];
  return {
    options: rotated.map((x) => x.v),
    answer: rotated.findIndex((x) => x.ok),
  };
}

function deduplicateSteps(steps: CoachStep[]): CoachStep[] {
  return steps.map((step) => {
    const correctVal = step.choices[step.correct];
    const seen = new Set<string>([correctVal]);
    const cleaned = step.choices.map((ch, idx) => {
      if (idx === step.correct) return ch;
      if (!seen.has(ch)) {
        seen.add(ch);
        return ch;
      }
      const alt = makeUniqueAlt(correctVal, seen);
      seen.add(alt);
      return alt;
    });
    return { ...step, choices: cleaned };
  });
}

function makeQ(
  id: string,
  source: string,
  topic: Topic,
  difficulty: Difficulty,
  text: string,
  correctLabel: string,
  distractors: OptionCandidate[],
  hint: string,
  steps: CoachStep[],
  fullExplanation: string,
  twinText: string,
  twinCorrect: string,
  twinWrongs: [string, string, string],
  twinExplain: string,
  seed: number
): AMCQuestion {
  const { options, answer, wrongFeedback } = buildFiveOptions(correctLabel, distractors, seed);
  const twinPack = makeTwinOptions(twinCorrect, twinWrongs, seed + 7);
  return {
    id,
    source,
    topic,
    difficulty,
    text,
    options,
    answer,
    hint,
    wrongFeedback,
    steps: deduplicateSteps(steps),
    fullExplanation,
    twin: {
      text: twinText,
      options: twinPack.options,
      answer: twinPack.answer,
      explain: twinExplain,
    },
  };
}

export function generateHonorRollBank(): AMCQuestion[] {
  const out: AMCQuestion[] = [];
  let seed = 101;

  // 1. [EASY #1-10] LCM Training Schedule Alignment (10 problems)
  const lcmPairs: Array<[number, number, number]> = [
    [4, 6, 3], [6, 8, 5], [5, 8, 4], [6, 9, 4], [8, 12, 6],
    [9, 12, 4], [4, 10, 5], [6, 15, 5], [10, 12, 4], [8, 14, 7],
  ];
  lcmPairs.forEach(([a, b, c], idx) => {
    const ans = lcm(lcm(a, b), c);
    const tA = a + 2;
    const tB = b + 2;
    const tAns = lcm(tA, tB);
    out.push(
      makeQ(
        `hr-lcm-${idx + 1}`,
        `AMC 8 Practice #${4 + (idx % 6)} · Multiples & LCM`,
        'Number Theory',
        'easy',
        `Three stadium sprinklers run on cycles: Sprinkler A every ${a} minutes, Sprinkler B every ${b} minutes, and Sprinkler C every ${c} minutes. If all three start together now, in how many minutes will all three next turn on together?`,
        `${ans}`,
        [
          { label: `${a + b + c}`, feedback: `You added ${a} + ${b} + ${c} instead of finding the Least Common Multiple (LCM)!` },
          { label: `${a * b}`, feedback: `${a * b} is just ${a} × ${b} — check whether it is divisible by ${c} and whether a smaller common multiple exists.` },
          { label: `${lcm(a, b)}`, feedback: `${lcm(a, b)} works for A and B, but check if it is also a multiple of ${c}!` },
          { label: `${ans * 2}`, feedback: `${ans * 2} is a common multiple, but we want the FIRST (least) time they align: ${ans}.` },
        ],
        `Find the Least Common Multiple LCM(${a}, ${b}, ${c}) using prime factorizations!`,
        [
          {
            prompt: `Step 1: First find LCM(${a}, ${b}) — the smallest positive number divisible by both ${a} and ${b}:`,
            choices: [`${lcm(a, b)}`, `${a + b}`, `${gcd(a, b)}`],
            correct: 0,
            explain: `Great! LCM(${a}, ${b}) = ${lcm(a, b)}.`,
          },
          {
            prompt: `Step 2: Now find the LCM of ${lcm(a, b)} and ${c}:`,
            choices: [`${ans}`, `${lcm(a, b) + c}`, `${ans * 2}`],
            correct: 0,
            explain: `All three align every ${ans} minutes!`,
          },
        ],
        `All three sprinklers turn on together at LCM(${a}, ${b}, ${c}) = ${ans} minutes.`,
        `Soccer Twin Drill: Whistle A blows every ${tA} minutes and Whistle B every ${tB} minutes. When do they next blow together?`,
        `${tAns}`,
        [`${tA + tB}`, `${tAns * 2}`, `${Math.max(tA, tB)}`],
        `LCM(${tA}, ${tB}) = ${tAns} minutes!`,
        seed++
      )
    );
  });

  // 2. [EASY #1-10] Reverse Percentage / Original Price (10 problems)
  const pctCases: Array<[number, number]> = [
    [20, 60], [25, 75], [20, 96], [30, 56], [40, 54],
    [15, 85], [25, 90], [10, 72], [20, 64], [30, 84],
  ];
  pctCases.forEach(([disc, sale], idx) => {
    const orig = Math.round((sale * 100) / (100 - disc));
    const trapAdd = Math.round(sale * (1 + disc / 100));
    const tOrig = orig + 20;
    const tSale = Math.round(tOrig * (1 - disc / 100));
    out.push(
      makeQ(
        `hr-pct-${idx + 1}`,
        `AMC 8 Practice #${5 + (idx % 6)} · Reverse Percent`,
        'Number Sense',
        'easy',
        `After a ${disc}% discount, a soccer jersey sells for $${sale}. What was the original price before the discount?`,
        `$${orig}`,
        [
          { label: `$${trapAdd}`, feedback: `Trap! Taking ${disc}% of the SALE price ($${sale}) and adding it back does NOT undo a ${disc}% discount on the original price.` },
          { label: `$${sale + disc}`, feedback: `You added ${disc} dollars instead of dividing by ${100 - disc}%!` },
          { label: `$${orig - 5}`, feedback: `Close — solve ${(100 - disc) / 100} × P = ${sale}.` },
          { label: `$${orig + 10}`, feedback: `Check: ${100 - disc}% of $${orig + 10} is greater than $${sale}.` },
        ],
        `If ${disc}% is taken off, you are paying ${100 - disc}% of the original price P. Solve ${100 - disc}% of P = ${sale}!`,
        [
          {
            prompt: `Step 1: A ${disc}% discount means $${sale} represents what percent of the original price?`,
            choices: [`${100 - disc}%`, `${disc}%`, `${100 + disc}%`],
            correct: 0,
            explain: `100% − ${disc}% = ${100 - disc}%.`,
          },
          {
            prompt: `Step 2: Divide $${sale} by ${(100 - disc) / 100} to recover the original price:`,
            choices: [`$${orig}`, `$${trapAdd}`, `$${sale + disc}`],
            correct: 0,
            explain: `${sale} ÷ ${(100 - disc) / 100} = $${orig}!`,
          },
        ],
        `Since ${100 - disc}% of the original price equals $${sale}, original price = ${sale} / ${(100 - disc) / 100} = $${orig}.`,
        `Soccer Twin Drill: After a ${disc}% discount, cleats cost $${tSale}. What was the original price?`,
        `$${tOrig}`,
        [`$${Math.round(tSale * (1 + disc / 100))}`, `$${tSale + disc}`, `$${tOrig + 10}`],
        `${tSale} ÷ ${(100 - disc) / 100} = $${tOrig}!`,
        seed++
      )
    );
  });

  // 3. [EASY #1-10] Composite Rectangle Perimeter / Area (10 problems)
  const rectCases: Array<[number, number, number]> = [
    [14, 10, 2], [18, 12, 3], [16, 10, 2], [20, 14, 2], [22, 12, 3],
    [15, 11, 2], [24, 16, 2], [18, 14, 2], [20, 12, 3], [16, 14, 2],
  ];
  rectCases.forEach(([w, h, b], idx) => {
    const innerW = w - 2 * b;
    const innerH = h - 2 * b;
    const borderArea = w * h - innerW * innerH;
    const wrongOneSide = w * h - (w - b) * (h - b);
    out.push(
      makeQ(
        `hr-rect-${idx + 1}`,
        `AMC 8 Practice #${7 + (idx % 4)} · Border Geometry`,
        'Geometry',
        'easy',
        `A rectangular training turf measures ${w} m by ${h} m. A gravel track of uniform width ${b} m runs inside along all four edges. What is the area of the gravel track in square meters?`,
        `${borderArea}`,
        [
          { label: `${innerW * innerH}`, feedback: `${innerW * innerH} is the INNER grass area — subtract it from the outer ${w} × ${h} = ${w * h} rectangle!` },
          { label: `${wrongOneSide}`, feedback: `Watch out! A ${b} m track on ALL FOUR edges trims ${2 * b} m off both length and width, not just ${b} m!` },
          { label: `${2 * b * (w + h)}`, feedback: `2×${b}×(${w}+${h}) double-counts the four ${b}×${b} corners! Subtract 4 × ${b * b}.` },
          { label: `${w * h}`, feedback: `${w * h} is the total rectangle including the inner grass.` },
        ],
        `Subtract the inner rectangle (${w} − ${2 * b}) × (${h} − ${2 * b}) from the outer ${w} × ${h} rectangle!`,
        [
          {
            prompt: `Step 1: Because the ${b} m border sits on BOTH sides, what are the inner turf’s dimensions?`,
            choices: [`${innerW} m by ${innerH} m`, `${w - b} m by ${h - b} m`, `${w} m by ${h} m`],
            correct: 0,
            explain: `Trim ${b} from left & right (${w} − ${2 * b} = ${innerW}) and top & bottom (${h} − ${2 * b} = ${innerH}).`,
          },
          {
            prompt: `Step 2: Subtract inner area (${innerW * innerH}) from outer area (${w * h}):`,
            choices: [`${borderArea}`, `${wrongOneSide}`, `${innerW * innerH}`],
            correct: 0,
            explain: `${w * h} − ${innerW * innerH} = ${borderArea} m²!`,
          },
        ],
        `Outer area = ${w} × ${h} = ${w * h}. Inner area = (${w} − ${2 * b})(${h} − ${2 * b}) = ${innerW} × ${innerH} = ${innerW * innerH}. Track area = ${w * h} − ${innerW * innerH} = ${borderArea}.`,
        `Soccer Twin Drill: A ${w - 2} × ${h - 2} m field has a 1 m border inside all 4 sides. What is the border’s area?`,
        `${(w - 2) * (h - 2) - (w - 4) * (h - 4)}`,
        [`${(w - 4) * (h - 4)}`, `${(w - 2) * (h - 2) - (w - 3) * (h - 3)}`, `${2 * (w - 2 + h - 2)}`],
        `Outer ${(w - 2) * (h - 2)} − inner ${(w - 4) * (h - 4)} = ${(w - 2) * (h - 2) - (w - 4) * (h - 4)} m²!`,
        seed++
      )
    );
  });

  // 4. [EASY #1-10] Mean / Missing Test Score (10 problems)
  const meanCases: Array<[number, number, number]> = [
    [4, 82, 85], [5, 78, 80], [4, 86, 88], [5, 84, 86], [6, 80, 82],
    [3, 88, 90], [4, 75, 79], [5, 90, 91], [6, 85, 87], [4, 91, 92],
  ];
  meanCases.forEach(([n, curAvg, targetAvg], idx) => {
    const need = (n + 1) * targetAvg - n * curAvg;
    out.push(
      makeQ(
        `hr-mean-${idx + 1}`,
        `AMC 8 Practice #${6 + (idx % 5)} · Averages & Totals`,
        'Algebra',
        'easy',
        `After ${n} AMC 8 practice quizzes, Leo’s average score is ${curAvg}. What score must he earn on quiz #${n + 1} to raise his average to ${targetAvg}?`,
        `${need}`,
        [
          { label: `${targetAvg + (targetAvg - curAvg)}`, feedback: `You only balanced 1 previous quiz instead of all ${n} previous quizzes!` },
          { label: `${targetAvg}`, feedback: `Scoring ${targetAvg} only pulls the average partway up — you also need to lift the first ${n} quizzes by ${targetAvg - curAvg} points each!` },
          { label: `${need - (targetAvg - curAvg)}`, feedback: `Almost! You need ${targetAvg} + ${n} × (${targetAvg} − ${curAvg}) = ${need}.` },
          { label: `${need + 2}`, feedback: `Check totals: ${n + 1} × ${targetAvg} − ${n} × ${curAvg} = ${need}.` },
        ],
        `Compare TOTAL points! Current total = ${n} × ${curAvg}; needed total = ${n + 1} × ${targetAvg}.`,
        [
          {
            prompt: `Step 1: What is Leo’s total across the first ${n} quizzes (${n} × ${curAvg})?`,
            choices: [`${n * curAvg}`, `${(n + 1) * curAvg}`, `${curAvg + n}`],
            correct: 0,
            explain: `${n} × ${curAvg} = ${n * curAvg} points.`,
          },
          {
            prompt: `Step 2: For an average of ${targetAvg} across ${n + 1} quizzes, he needs ${(n + 1) * targetAvg} total points. Subtract ${n * curAvg}:`,
            choices: [`${need}`, `${targetAvg}`, `${need - 4}`],
            correct: 0,
            explain: `${(n + 1) * targetAvg} − ${n * curAvg} = ${need}!`,
          },
        ],
        `Needed total = ${n + 1} × ${targetAvg} = ${(n + 1) * targetAvg}. Current total = ${n} × ${curAvg} = ${n * curAvg}. Score needed = ${(n + 1) * targetAvg} − ${n * curAvg} = ${need}.`,
        `Soccer Twin Drill: After 4 games averaging ${curAvg} passes, what count in game 5 raises the average to ${curAvg + 2}?`,
        `${curAvg + 10}`,
        [`${curAvg + 4}`, `${curAvg + 8}`, `${curAvg + 12}`],
        `Need ${curAvg + 2} + 4 × 2 = ${curAvg + 10}!`,
        seed++
      )
    );
  });

  // 5. [MEDIUM #11-18] Linear Systems (Tickets / Goals) (10 problems)
  const sysCases: Array<[number, number, number, number]> = [
    [3, 1, 14, 30], [5, 2, 12, 42], [4, 1, 15, 36], [3, 2, 16, 39], [5, 1, 13, 41],
    [4, 2, 14, 42], [6, 2, 11, 46], [3, 1, 18, 38], [5, 3, 12, 46], [4, 1, 17, 44],
  ];
  sysCases.forEach(([pA, pB, totalItems, totalPts], idx) => {
    const aCount = Math.round((totalPts - pB * totalItems) / (pA - pB));
    const bCount = totalItems - aCount;
    out.push(
      makeQ(
        `hr-sys-${idx + 1}`,
        `AMC 8 Mid-Tier #${12 + (idx % 6)} · Systems of Equations`,
        'Algebra',
        'medium',
        `In a Brawl Ball skills challenge, a Super Goal earns ${pA} points and a Normal Assist earns ${pB} point${pB === 1 ? '' : 's'}. Mia records ${totalItems} total scoring plays worth ${totalPts} points altogether. How many Super Goals did she score?`,
        `${aCount}`,
        [
          { label: `${bCount}`, feedback: `${bCount} is the number of Normal Assists, NOT Super Goals! Always re-read which variable is asked.` },
          { label: `${aCount + 1}`, feedback: `Plug in ${aCount + 1} Super Goals: ${(aCount + 1) * pA + (bCount - 1) * pB} points (doesn't equal ${totalPts}).` },
          { label: `${Math.max(1, aCount - 1)}`, feedback: `Plug in ${Math.max(1, aCount - 1)} Super Goals: too few points!` },
          { label: `${Math.round(totalPts / pA)}`, feedback: `Dividing ${totalPts} by ${pA} forgets that the remaining plays still earned ${pB} pts each.` },
        ],
        `Pretend ALL ${totalItems} plays were ${pB}-point assists (${totalItems * pB} pts). Each swap to a ${pA}-point Super Goal adds ${pA - pB} extra points!`,
        [
          {
            prompt: `Step 1 (All-Assist Shortcut): If all ${totalItems} plays were ${pB}-point assists, how many points would that be?`,
            choices: [`${totalItems * pB}`, `${totalItems * pA}`, `${totalPts - totalItems}`],
            correct: 0,
            explain: `${totalItems} × ${pB} = ${totalItems * pB} points. We are short by ${totalPts - totalItems * pB} points!`,
          },
          {
            prompt: `Step 2: Swapping one assist for a Super Goal gains ${pA} − ${pB} = ${pA - pB} points. Divide the gap (${totalPts - totalItems * pB}) by ${pA - pB}:`,
            choices: [`${aCount}`, `${bCount}`, `${aCount + 2}`],
            correct: 0,
            explain: `${totalPts - totalItems * pB} ÷ ${pA - pB} = ${aCount} Super Goals!`,
          },
        ],
        `Let S = Super Goals and A = Assists. S + A = ${totalItems} and ${pA}S + ${pB}A = ${totalPts}. Subtracting ${pB}(S + A) gives ${pA - pB}S = ${totalPts - pB * totalItems} ⇒ S = ${aCount}.`,
        `Soccer Twin Drill: ${totalItems} shots worth ${pA} or ${pB} pts total ${totalPts + (pA - pB)} pts. How many ${pA}-point shots?`,
        `${aCount + 1}`,
        [`${aCount}`, `${bCount - 1}`, `${aCount + 2}`],
        `Adding ${pA - pB} extra points increases the count by 1 → ${aCount + 1}!`,
        seed++
      )
    );
  });

  // 6. [MEDIUM #11-18] Arithmetic Series Sum (10 problems)
  const arithCases: Array<[number, number, number]> = [
    [3, 4, 10], [5, 3, 12], [2, 5, 11], [7, 2, 15], [4, 6, 10],
    [1, 3, 14], [6, 4, 12], [8, 3, 10], [5, 5, 13], [3, 6, 11],
  ];
  arithCases.forEach(([first, diff, count], idx) => {
    const last = first + (count - 1) * diff;
    const sum = ((first + last) * count) / 2;
    out.push(
      makeQ(
        `hr-arith-${idx + 1}`,
        `AMC 8 Mid-Tier #${13 + (idx % 5)} · Arithmetic Series`,
        'Algebra',
        'medium',
        `Find the sum of the arithmetic sequence:  ${first} + ${first + diff} + ${first + 2 * diff} + … + ${last}.`,
        `${sum}`,
        [
          { label: `${sum - last}`, feedback: `You miscounted the number of terms as ${count - 1} instead of ${count}! Remember: (last − first)/diff + 1.` },
          { label: `${sum + first}`, feedback: `Check the term count carefully: (${last} − ${first})/${diff} + 1 = ${count} terms.` },
          { label: `${(first + last) * count}`, feedback: `You forgot to divide by 2 in Gauss’s formula (first + last) × n / 2!` },
          { label: `${last * count}`, feedback: `You multiplied the last term by n instead of using the average (first + last)/2.` },
        ],
        `Count terms with n = (${last} − ${first})/${diff} + 1, then apply Gauss’s formula: Sum = n × (first + last) / 2!`,
        [
          {
            prompt: `Step 1 (Count Terms): With step size ${diff}, how many terms are in ${first}, ${first + diff}, …, ${last}?`,
            choices: [`${count}`, `${count - 1}`, `${count + 1}`],
            correct: 0,
            explain: `(${last} − ${first}) ÷ ${diff} + 1 = ${count} terms!`,
          },
          {
            prompt: `Step 2 (Gauss Pairing): Multiply ${count} × (${first} + ${last}) / 2:`,
            choices: [`${sum}`, `${(first + last) * count}`, `${sum - last}`],
            correct: 0,
            explain: `${count} × ${first + last} / 2 = ${sum}!`,
          },
        ],
        `There are n = (${last} − ${first})/${diff} + 1 = ${count} terms. Sum = n(first + last)/2 = ${count}(${first} + ${last})/2 = ${sum}.`,
        `Soccer Twin Drill: What is the sum 2 + 4 + 6 + … + ${2 * count}?`,
        `${count * (count + 1)}`,
        [`${count * count}`, `${2 * count * (count + 1)}`, `${(count - 1) * count}`],
        `${count} terms × (2 + ${2 * count})/2 = ${count * (count + 1)}!`,
        seed++
      )
    );
  });

  // 7. [MEDIUM #11-18] Harmonic Average Speed (10 problems)
  const speedCases: Array<[number, number]> = [
    [6, 12], [12, 24], [15, 30], [20, 30], [12, 36],
    [10, 40], [14, 42], [18, 36], [24, 40], [30, 60],
  ];
  speedCases.forEach(([v1, v2], idx) => {
    const avg = Math.round((2 * v1 * v2) / (v1 + v2));
    const trapArith = (v1 + v2) / 2;
    const dist = lcm(v1, v2);
    out.push(
      makeQ(
        `hr-spd-${idx + 1}`,
        `AMC 8 Mid-Tier #${14 + (idx % 5)} · Rate & Speed`,
        'Algebra',
        'medium',
        `A team bus drives to an away tournament at ${v1} mph and returns along the exact same highway at ${v2} mph. What is its average speed for the entire round trip?`,
        `${avg} mph`,
        [
          { label: `${trapArith} mph`, feedback: `Classic AMC 8 trap! ${trapArith} is the simple average (${v1}+${v2})/2, which ignores that the bus spends MORE TIME at the slower speed ${v1} mph.` },
          { label: `${avg - 2} mph`, feedback: `Check Total Distance ÷ Total Time using ${dist} miles each way!` },
          { label: `${avg + 2} mph`, feedback: `Use the harmonic mean: 2(${v1})(${v2}) / (${v1} + ${v2}) = ${avg} mph.` },
          { label: `${v1 + v2} mph`, feedback: `You added the two speeds — average speed must lie strictly between ${v1} and ${v2}.` },
        ],
        `Pick a smart one-way distance (${dist} miles), find both times, and compute Total Distance ÷ Total Time!`,
        [
          {
            prompt: `Step 1: Let the one-way distance be ${dist} miles. Outbound takes ${dist}/${v1} = ${dist / v1} hr and return takes ${dist}/${v2} = ${dist / v2} hr. What is the TOTAL round-trip time?`,
            choices: [`${dist / v1 + dist / v2} hours`, `${dist / v1} hours`, `${2 * dist} hours`],
            correct: 0,
            explain: `Total time = ${dist / v1} + ${dist / v2} = ${dist / v1 + dist / v2} hours for ${2 * dist} total miles.`,
          },
          {
            prompt: `Step 2: Divide total distance (${2 * dist} mi) by total time (${dist / v1 + dist / v2} hr):`,
            choices: [`${avg} mph`, `${trapArith} mph`, `${avg + 2} mph`],
            correct: 0,
            explain: `${2 * dist} ÷ ${dist / v1 + dist / v2} = ${avg} mph!`,
          },
        ],
        `Using harmonic mean 2ab/(a+b) = 2(${v1})(${v2})/(${v1}+${v2}) = ${avg} mph.`,
        `Soccer Twin Drill: Run out at ${v1} km/h and jog back the same path at ${v2} km/h. Is your average speed LESS than, EQUAL to, or GREATER than ${trapArith} km/h?`,
        `Less (${avg} km/h)`,
        [`Equal (${trapArith} km/h)`, `Greater (${trapArith + 2} km/h)`, `Cannot tell`],
        `Always less than the arithmetic mean! Exact harmonic mean = ${avg} km/h.`,
        seed++
      )
    );
  });

  // 8. [MEDIUM #11-18] Divisor Counting via Prime Factorization (10 problems)
  const divNums: Array<[number, string, number]> = [
    [48, '2⁴ × 3¹', 10], [60, '2² × 3¹ × 5¹', 12], [84, '2² × 3¹ × 7¹', 12],
    [90, '2¹ × 3² × 5¹', 12], [96, '2⁵ × 3¹', 12], [108, '2² × 3³', 12],
    [120, '2³ × 3¹ × 5¹', 16], [144, '2⁴ × 3²', 15], [180, '2² × 3² × 5¹', 18],
    [240, '2⁴ × 3¹ × 5¹', 20],
  ];
  divNums.forEach(([num, fact, ans], idx) => {
    out.push(
      makeQ(
        `hr-div-${idx + 1}`,
        `AMC 8 Mid-Tier #${15 + (idx % 4)} · Counting Divisors`,
        'Number Theory',
        'medium',
        `How many positive integer divisors does ${num} have?`,
        `${ans}`,
        [
          { label: `${ans - 2}`, feedback: `You missed 2 divisors — did you forget to include 1 and ${num}, or forget to add +1 to an exponent?` },
          { label: `${ans + 2}`, feedback: `Check the prime factorization ${num} = ${fact} and multiply (exponent + 1).` },
          { label: `${Math.max(4, ans - 4)}`, feedback: `Multiply (e₁ + 1)(e₂ + 1)… after writing ${num} = ${fact}.` },
          { label: `${ans + 4}`, feedback: `Too high — recheck the exponents in ${num} = ${fact}.` },
        ],
        `Prime-factorize ${num} first, then add 1 to each exponent and multiply!`,
        [
          {
            prompt: `Step 1: What is the prime factorization of ${num}?`,
            choices: [fact, `2 × 3 × ${Math.round(num / 6)}`, `${num} is prime`],
            correct: 0,
            explain: `Yes! ${num} = ${fact}.`,
          },
          {
            prompt: `Step 2: Add 1 to each prime exponent in ${fact} and multiply them together:`,
            choices: [`${ans}`, `${ans - 2}`, `${ans + 2}`],
            correct: 0,
            explain: `Total positive divisors = ${ans}!`,
          },
        ],
        `Factoring ${num} = ${fact}, adding 1 to each exponent and multiplying yields ${ans} positive divisors.`,
        `Soccer Twin Drill: How many positive divisors does ${num / 2} have?`,
        `${divCount(num / 2)}`,
        [`${divCount(num / 2) - 2}`, `${divCount(num / 2) + 2}`, `${ans}`],
        `Counting factors of ${num / 2} gives ${divCount(num / 2)} positive divisors!`,
        seed++
      )
    );
  });

  // 9. [HARD #19-25] Modular Power Last-Digit Cycles (10 problems)
  const modCases: Array<[number, number]> = [
    [2, 2025], [3, 2027], [7, 2026], [8, 2025], [2, 2026],
    [3, 2025], [7, 2028], [8, 2026], [9, 2025], [4, 2027],
  ];
  modCases.forEach(([base, exp], idx) => {
    const cycle: number[] = [];
    let cur = base % 10;
    while (!cycle.includes(cur)) {
      cycle.push(cur);
      cur = (cur * base) % 10;
    }
    const rem = exp % cycle.length;
    const ans = cycle[(rem === 0 ? cycle.length : rem) - 1];
    const alt1 = cycle[(rem + 1) % cycle.length];
    const alt2 = cycle[(rem + 2) % cycle.length];
    out.push(
      makeQ(
        `hr-mod-${idx + 1}`,
        `AMC 8 Honor Roll #${19 + (idx % 5)} · Modular Cycles`,
        'Number Theory',
        'hard',
        `What is the ones (units) digit of  ${base}^${exp} ?`,
        `${ans}`,
        [
          { label: `${alt1}`, feedback: `Check the remainder of ${exp} divided by the cycle length ${cycle.length}!` },
          { label: `${alt2}`, feedback: `The cycle for ${base} is [${cycle.join(', ')}] (length ${cycle.length}). Recheck position ${rem === 0 ? cycle.length : rem}.` },
          { label: `${(ans + 2) % 10}`, feedback: `Powers of ${base} only end in digits from {${cycle.join(', ')}}!` },
          { label: `${(ans + 5) % 10}`, feedback: `Look at the repeating pattern of ${base}¹, ${base}², ${base}³…` },
        ],
        `Find the repeating cycle of units digits for powers of ${base}, then divide ${exp} by the cycle length!`,
        [
          {
            prompt: `Step 1: What is the repeating units-digit cycle for powers of ${base}?`,
            choices: [`${cycle.join(', ')} (length ${cycle.length})`, `1, 2, 3, 4 (length 4)`, `${base} forever (length 1)`],
            correct: 0,
            explain: `Spot on! Cycle length is ${cycle.length}.`,
          },
          {
            prompt: `Step 2: Divide ${exp} by ${cycle.length}. Remainder is ${rem} (position ${rem === 0 ? cycle.length : rem} in the cycle). That digit is:`,
            choices: [`${ans}`, `${alt1}`, `${alt2}`],
            correct: 0,
            explain: `${base}^${exp} ends in ${ans}!`,
          },
        ],
        `Units digits of ${base}ⁿ repeat in [${cycle.join(', ')}] with period ${cycle.length}. Since ${exp} leaves remainder ${rem} mod ${cycle.length}, the units digit is ${ans}.`,
        `Soccer Twin Drill: What is the ones digit of ${base}^${exp + 1} ?`,
        `${(ans * base) % 10}`,
        [`${ans}`, `${alt2}`, `${(ans + 3) % 10}`],
        `Multiply the previous ones digit ${ans} by ${base} → ${(ans * base) % 10}!`,
        seed++
      )
    );
  });

  // 10. [HARD #19-25] Similar Triangles & Area Ratio Scaling (10 problems)
  const simCases: Array<[number, number, number]> = [
    [2, 3, 12], [3, 2, 18], [2, 4, 8], [3, 6, 9], [4, 2, 32],
    [1, 3, 5], [2, 6, 7], [3, 9, 6], [5, 5, 25], [2, 8, 4],
  ];
  simCases.forEach(([ad, db, areaSmall], idx) => {
    const ab = ad + db;
    // Scale small area cleanly so full area is always an exact integer
    const scaledSmall = areaSmall * ad * ad;
    const areaFull = areaSmall * ab * ab;
    const areaTrap = areaFull - scaledSmall;
    const linearTrap = Math.round((scaledSmall * db) / ad);
    out.push(
      makeQ(
        `hr-sim-${idx + 1}`,
        `AMC 8 Honor Roll #${20 + (idx % 5)} · Area Ratios`,
        'Geometry',
        'hard',
        `In △ABC, segment DE is parallel to BC with D on AB and E on AC. Given AD = ${ad}, DB = ${db}, and Area(△ADE) = ${scaledSmall}, what is the area of trapezoid DBCE?`,
        `${areaTrap}`,
        [
          { label: `${areaFull}`, feedback: `${areaFull} is the ENTIRE triangle △ABC! Subtract Area(△ADE) = ${scaledSmall} to get trapezoid DBCE.` },
          { label: `${linearTrap}`, feedback: `Honor Roll trap! Areas scale by the SQUARE of the side ratio (${ab}/${ad})², not linearly!` },
          { label: `${areaTrap - scaledSmall}`, feedback: `Check: Area(△ABC) = ${scaledSmall} × (${ab}/${ad})² = ${areaFull}, then subtract ${scaledSmall}.` },
          { label: `${scaledSmall * 2}`, feedback: `Remember to use AB = AD + DB = ${ab} and square the ratio (${ab}/${ad})².` },
        ],
        `Find the full side AB = ${ad} + ${db} = ${ab}, square the ratio (${ab}/${ad})² to get Area(△ABC), then subtract ${scaledSmall}!`,
        [
          {
            prompt: `Step 1: What is the linear scale factor from △ADE to the full triangle △ABC?`,
            choices: [`${ab} / ${ad}`, `${db} / ${ad}`, `${ad} / ${db}`],
            correct: 0,
            explain: `Full side AB = ${ad} + ${db} = ${ab}, so the scale factor is ${ab}/${ad}.`,
          },
          {
            prompt: `Step 2: Square the scale factor: (${ab}/${ad})² = ${ab * ab}/${ad * ad}. Multiply by ${scaledSmall} to get Area(△ABC) = ${areaFull}, then subtract ${scaledSmall}:`,
            choices: [`${areaTrap}`, `${areaFull}`, `${linearTrap}`],
            correct: 0,
            explain: `Area(DBCE) = ${areaFull} − ${scaledSmall} = ${areaTrap}!`,
          },
        ],
        `△ADE ~ △ABC with side ratio ${ad}:${ab}, so area ratio is ${ad * ad}:${ab * ab}. Area(△ABC) = ${areaFull}, leaving trapezoid DBCE = ${areaFull} − ${scaledSmall} = ${areaTrap}.`,
        `Soccer Twin Drill: Two similar soccer pennants have side lengths in ratio 1 : 4. If the small pennant has area 7, what is the large pennant’s area?`,
        `112`,
        [`28`, `56`, `64`],
        `Area scales by 4² = 16, so 7 × 16 = 112!`,
        seed++
      )
    );
  });

  // 11. [HARD #19-25] Lattice Grid Shortest Paths & Combinations (10 problems)
  const pathCases: Array<[number, number]> = [
    [2, 2], [3, 2], [3, 3], [4, 2], [4, 3],
    [5, 2], [4, 4], [5, 3], [6, 2], [3, 5],
  ];
  pathCases.forEach(([r, u], idx) => {
    const total = comb(r + u, r);
    const via11 = comb(2, 1) * comb(r + u - 2, r - 1);
    const avoid11 = total - via11;
    out.push(
      makeQ(
        `hr-path-${idx + 1}`,
        `AMC 8 Honor Roll #${21 + (idx % 5)} · Lattice Paths`,
        'Counting & Probability',
        'hard',
        `Starting at (0, 0), you take ${r} steps Right and ${u} steps Up to reach (${r}, ${u}). How many shortest paths DO NOT pass through the wet mud patch at (1, 1)?`,
        `${avoid11}`,
        [
          { label: `${total}`, feedback: `${total} is ALL shortest paths — you forgot to subtract the ${via11} paths that step through (1, 1)!` },
          { label: `${via11}`, feedback: `${via11} is the count of paths that DO step through (1, 1). Subtract it from ${total}!` },
          { label: `${Math.max(1, avoid11 - 2)}`, feedback: `Recheck C(${r + u}, ${r}) = ${total} minus 2 × C(${r + u - 2}, ${r - 1}) = ${via11}.` },
          { label: `${r * u}`, feedback: `Grid path counting uses binomial coefficients C(${r + u}, ${r}), not ${r} × ${u}!` },
        ],
        `Compute Total Paths C(${r + u}, ${r}) minus Bad Paths through (1,1) = C(2,1) × C(${r + u - 2}, ${r - 1})!`,
        [
          {
            prompt: `Step 1: Total shortest paths from (0,0) to (${r},${u}) is C(${r + u}, ${r}) = ?`,
            choices: [`${total}`, `${r * u}`, `${r + u}`],
            correct: 0,
            explain: `There are ${total} total shortest paths.`,
          },
          {
            prompt: `Step 2: Bad paths through (1,1) equal 2 × C(${r + u - 2}, ${r - 1}) = ${via11}. Subtract from ${total}:`,
            choices: [`${avoid11}`, `${via11}`, `${total - 2}`],
            correct: 0,
            explain: `${total} − ${via11} = ${avoid11} clean paths!`,
          },
        ],
        `Total paths = C(${r + u}, ${r}) = ${total}. Paths through (1,1) = C(2,1) × C(${r + u - 2}, ${r - 1}) = ${via11}. Clean paths = ${total} − ${via11} = ${avoid11}.`,
        `Soccer Twin Drill: How many total shortest paths lead from (0,0) to (4, 1)?`,
        `5`,
        [`4`, `8`, `10`],
        `C(5, 1) = 5 choices for where to place the single Up step!`,
        seed++
      )
    );
  });

  // 12. [HARD #19-25] Complementary / Without-Replacement Probability (10 problems)
  const probCases: Array<[number, number]> = [
    [3, 2], [4, 3], [5, 2], [4, 4], [5, 3],
    [6, 2], [5, 4], [6, 3], [3, 3], [6, 4],
  ];
  probCases.forEach(([gold, silver], idx) => {
    const n = gold + silver;
    const totalPairs = comb(n, 2);
    const samePairs = comb(gold, 2) + comb(silver, 2);
    const diffPairs = gold * silver;
    const ans = fracStr(samePairs, totalPairs);
    const diffStr = fracStr(diffPairs, totalPairs);
    const onlyGold = fracStr(comb(gold, 2), totalPairs);
    const withReplace = fracStr(gold * gold + silver * silver, n * n);
    out.push(
      makeQ(
        `hr-prob-${idx + 1}`,
        `AMC 8 Honor Roll #${22 + (idx % 4)} · Probability Pairs`,
        'Counting & Probability',
        'hard',
        `A Star Drop chest contains ${gold} gold balls and ${silver} silver balls. You draw 2 balls at random WITHOUT replacement. What is the probability that both balls are the SAME color?`,
        ans,
        [
          { label: diffStr, feedback: `${diffStr} is the probability of drawing DIFFERENT colors (one gold, one silver)!` },
          { label: onlyGold, feedback: `${onlyGold} only counts two GOLD balls — don't forget the ${comb(silver, 2)} silver-silver pairs!` },
          { label: withReplace, feedback: `Watch out! ${withReplace} assumes you put the first ball BACK (with replacement).` },
          { label: fracStr(samePairs + 1, totalPairs), feedback: `Check C(${gold},2) + C(${silver},2) = ${samePairs} out of C(${n},2) = ${totalPairs}.` },
        ],
        `Count pairs: Total = C(${n}, 2) = ${totalPairs}. Same-color pairs = C(${gold}, 2) + C(${silver}, 2)!`,
        [
          {
            prompt: `Step 1: How many total ways can you choose 2 balls from ${n}? C(${n}, 2) = ?`,
            choices: [`${totalPairs}`, `${n * n}`, `${n * (n - 1)}`],
            correct: 0,
            explain: `C(${n}, 2) = (${n} × ${n - 1}) / 2 = ${totalPairs}.`,
          },
          {
            prompt: `Step 2: Add gold pairs (${comb(gold, 2)}) + silver pairs (${comb(silver, 2)}) = ${samePairs}, then simplify ${samePairs}/${totalPairs}:`,
            choices: [ans, diffStr, onlyGold],
            correct: 0,
            explain: `${samePairs}/${totalPairs} simplifies to ${ans}!`,
          },
        ],
        `Total pairs = C(${n}, 2) = ${totalPairs}. Same color = C(${gold}, 2) + C(${silver}, 2) = ${samePairs}. Probability = ${samePairs}/${totalPairs} = ${ans}.`,
        `Soccer Twin Drill: With ${gold} gold and ${silver} silver balls, what is the probability of drawing DIFFERENT colors (2 draws without replacement)?`,
        diffStr,
        [ans, onlyGold, withReplace],
        `1 − ${ans} = ${diffStr} (or ${gold}×${silver}/${totalPairs} = ${diffStr})!`,
        seed++
      )
    );
  });

  // 13. [MEDIUM #11-18] Number Sense — Weighted Squad Averages (6 problems)
  const weightedCases: Array<[number, number, number, number, number]> = [
    [4, 80, 6, 90, 86],
    [3, 70, 7, 90, 84],
    [5, 76, 5, 88, 82],
    [4, 75, 6, 85, 81],
    [2, 65, 8, 90, 85],
    [3, 72, 9, 88, 84],
  ];
  weightedCases.forEach(([n1, a1, n2, a2, ans], idx) => {
    const naiveAvg = Math.round((a1 + a2) / 2);
    const totalCount = n1 + n2;
    const totalSum = n1 * a1 + n2 * a2;
    out.push(
      makeQ(
        `hr-wavg-${idx + 1}`,
        `AMC 8 Mid-Tier #${12 + (idx % 5)} · Weighted Mean`,
        'Number Sense',
        'medium',
        `On an AMC 8 practice test, ${n1} defenders averaged ${a1} points and ${n2} strikers averaged ${a2} points. What was the combined average score of all ${totalCount} players?`,
        `${ans}`,
        [
          { label: `${naiveAvg === ans ? ans - 1 : naiveAvg}`, feedback: `Careful! You cannot just average ${a1} and ${a2} because the two groups have different sizes (${n1} vs ${n2})!` },
          { label: `${ans - 2}`, feedback: `Multiply each group's size by its average: ${n1}×${a1} + ${n2}×${a2} = ${totalSum}, then divide by ${totalCount}.` },
          { label: `${ans + 2}`, feedback: `Check your total sum: ${n1 * a1} + ${n2 * a2} = ${totalSum}, divided by ${totalCount} = ${ans}.` },
          { label: `${ans + 4}`, feedback: `The combined mean must lie closer to ${a2} (the larger group) than ${a1}, right at ${ans}.` },
        ],
        `Compute Total Points = (${n1} × ${a1}) + (${n2} × ${a2}), then divide by total players (${totalCount})!`,
        [
          {
            prompt: `Step 1: What is the sum of ALL ${totalCount} scores? (${n1}×${a1} + ${n2}×${a2})`,
            choices: [`${totalSum}`, `${a1 + a2}`, `${totalCount * naiveAvg}`],
            correct: 0,
            explain: `${n1 * a1} + ${n2 * a2} = ${totalSum} total points.`,
          },
          {
            prompt: `Step 2: Divide ${totalSum} by ${totalCount} players:`,
            choices: [`${ans}`, `${naiveAvg === ans ? ans - 1 : naiveAvg}`, `${ans + 2}`],
            correct: 0,
            explain: `${totalSum} ÷ ${totalCount} = ${ans}!`,
          },
        ],
        `Weighted average = (${n1}×${a1} + ${n2}×${a2}) / (${n1} + ${n2}) = ${totalSum} / ${totalCount} = ${ans}.`,
        `Soccer Twin Drill: ${n1} players scored ${a1 - 10} and ${n2} players scored ${a2 - 10}. What is the combined average?`,
        `${ans - 10}`,
        [`${ans - 12}`, `${ans - 8}`, `${naiveAvg - 10 === ans - 10 ? ans - 6 : naiveAvg - 10}`],
        `Shifting every score down by 10 shifts the weighted average down by 10: ${ans} − 10 = ${ans - 10}!`,
        seed++
      )
    );
  });

  // 14. [HARD #19-25] Number Sense — Telescoping Fraction Products & Chained Percentages (6 problems)
  const teleCases: Array<[number, number]> = [
    [2, 20],
    [3, 24],
    [2, 25],
    [4, 28],
    [5, 30],
    [3, 36],
  ];
  teleCases.forEach(([start, end], idx) => {
    const ans = fracStr(start, end + 1);
    const trap1 = fracStr(start, end);
    const trap2 = fracStr(start + 1, end + 1);
    const trap3 = fracStr(1, end + 1);
    const trap4 = fracStr(start, end + 2);
    out.push(
      makeQ(
        `hr-tele-${idx + 1}`,
        `AMC 8 Honor Roll #${19 + (idx % 5)} · Telescoping Product`,
        'Number Sense',
        'hard',
        `Evaluate the exact simplified product: (${start}/${start + 1}) × (${start + 1}/${start + 2}) × (${start + 2}/${start + 3}) × … × (${end}/${end + 1}).`,
        ans,
        [
          { label: trap1, feedback: `Look closely at the very LAST denominator: it is ${end + 1}, not ${end}!` },
          { label: trap2, feedback: `Look at the very FIRST numerator: it is ${start}, which survives cancellation!` },
          { label: trap3, feedback: `Only the inner numbers cancel diagonally — the opening numerator ${start} stays!` },
          { label: trap4, feedback: `The final fraction ends at ${end}/${end + 1}, so the surviving denominator is ${end + 1}.` },
        ],
        `Write out the first 3 and last 2 fractions — every diagonal denominator cancels the next numerator!`,
        [
          {
            prompt: `Step 1: When (${start}/${start + 1})×(${start + 1}/${start + 2})×…×(${end}/${end + 1}) cancels diagonally, what survives?`,
            choices: [`${start} / ${end + 1}`, `${start} / ${end}`, `1 / ${end + 1}`],
            correct: 0,
            explain: `Every number from ${start + 1} through ${end} appears once on top and once on bottom, leaving ${start}/${end + 1}.`,
          },
          {
            prompt: `Step 2: Simplify ${start}/${end + 1} to lowest terms:`,
            choices: [ans, trap1, trap2],
            correct: 0,
            explain: `${start}/${end + 1} simplifies to ${ans}!`,
          },
        ],
        `All intermediate numerators and denominators (${start + 1} through ${end}) cancel diagonally, leaving ${start}/${end + 1} = ${ans}.`,
        `Soccer Twin Drill: What is (1 − 1/3) × (1 − 1/4) × (1 − 1/5) × (1 − 1/6)?`,
        `1/3`,
        [`1/6`, `2/5`, `1/2`],
        `(2/3)×(3/4)×(4/5)×(5/6) = 2/6 = 1/3!`,
        seed++
      )
    );
  });

  // 15. [HARD #19-25] Algebra — 3-Variable Cyclic Pairwise Systems (6 problems)
  const cyclicCases: Array<[number, number, number]> = [
    [7, 11, 16],
    [9, 13, 18],
    [8, 14, 20],
    [10, 15, 21],
    [6, 12, 19],
    [11, 17, 24],
  ];
  cyclicCases.forEach(([a, b, c], idx) => {
    const s1 = a + b;
    const s2 = b + c;
    const s3 = c + a;
    const total = a + b + c;
    out.push(
      makeQ(
        `hr-cyc-${idx + 1}`,
        `AMC 8 Honor Roll #${20 + (idx % 5)} · Cyclic System`,
        'Algebra',
        'hard',
        `Three soccer stars scored a, b, and c goals this season. Together, a + b = ${s1}, b + c = ${s2}, and c + a = ${s3}. How many goals did player c score?`,
        `${c}`,
        [
          { label: `${total}`, feedback: `${total} is the TOTAL a + b + c! Subtract (a + b = ${s1}) to isolate c.` },
          { label: `${b}`, feedback: `${b} is player b! To find c, subtract (a + b = ${s1}) from (a + b + c = ${total}).` },
          { label: `${a}`, feedback: `${a} is player a! Remember c = (a + b + c) − (a + b).` },
          { label: `${c + 2}`, feedback: `Add all three equations: 2(a + b + c) = ${2 * total}, so a + b + c = ${total}.` },
        ],
        `Don't guess one variable at a time! Add ALL THREE equations together to get 2(a + b + c)!`,
        [
          {
            prompt: `Step 1: Add all three equations: (a+b) + (b+c) + (c+a) = ${s1} + ${s2} + ${s3} = ${2 * total}. So a + b + c = ?`,
            choices: [`${total}`, `${2 * total}`, `${total - 2}`],
            correct: 0,
            explain: `Dividing ${2 * total} by 2 gives a + b + c = ${total}.`,
          },
          {
            prompt: `Step 2: Subtract (a + b = ${s1}) from (a + b + c = ${total}) to find c:`,
            choices: [`${c}`, `${b}`, `${a}`],
            correct: 0,
            explain: `c = ${total} − ${s1} = ${c}!`,
          },
        ],
        `Adding all three equations gives 2(a+b+c) = ${2 * total} ⇒ a+b+c = ${total}. Then c = ${total} − (a+b) = ${total} − ${s1} = ${c}.`,
        `Soccer Twin Drill: Using the same equations (a+b=${s1}, b+c=${s2}, c+a=${s3}), what is a + b + c?`,
        `${total}`,
        [`${2 * total}`, `${s1 + s2}`, `${c}`],
        `(${s1} + ${s2} + ${s3}) ÷ 2 = ${total}!`,
        seed++
      )
    );
  });

  // 16. [MEDIUM #11-18] Geometry — Trapezoid & Similar-Triangle Area (6 problems)
  const trapCases: Array<[number, number, number]> = [
    [6, 14, 8],
    [8, 16, 10],
    [10, 18, 9],
    [7, 15, 12],
    [9, 17, 6],
    [12, 20, 11],
  ];
  trapCases.forEach(([b1, b2, h], idx) => {
    const area = ((b1 + b2) * h) / 2;
    const trapNoHalf = (b1 + b2) * h;
    const trapRect = b2 * h;
    out.push(
      makeQ(
        `hr-trap-${idx + 1}`,
        `AMC 8 Mid-Tier #${13 + (idx % 5)} · Trapezoid Area`,
        'Geometry',
        'medium',
        `A stadium scoreboard panel is a trapezoid with parallel bases of length ${b1} m and ${b2} m, and perpendicular height ${h} m. What is its area in square meters?`,
        `${area}`,
        [
          { label: `${trapNoHalf}`, feedback: `You forgot the 1/2! Trapezoid area is ½(b₁ + b₂)h, not (b₁ + b₂)h.` },
          { label: `${trapRect}`, feedback: `${trapRect} is a full ${b2}×${h} rectangle — the top base is shorter (${b1} m)!` },
          { label: `${b1 * h}`, feedback: `${b1 * h} only counts the inner ${b1}×${h} rectangle and ignores the slanted wings.` },
          { label: `${area + h}`, feedback: `Average the two bases first: (${b1} + ${b2})/2 = ${(b1 + b2) / 2}, then multiply by ${h}.` },
        ],
        `Use Trapezoid Area = average of parallel bases × height = ½(${b1} + ${b2}) × ${h}!`,
        [
          {
            prompt: `Step 1: What is the average of the two parallel bases (${b1} and ${b2})?`,
            choices: [`${(b1 + b2) / 2}`, `${b1 + b2}`, `${b2 - b1}`],
            correct: 0,
            explain: `(${b1} + ${b2}) ÷ 2 = ${(b1 + b2) / 2} m.`,
          },
          {
            prompt: `Step 2: Multiply the average base (${(b1 + b2) / 2}) by the height (${h}):`,
            choices: [`${area}`, `${trapNoHalf}`, `${trapRect}`],
            correct: 0,
            explain: `${(b1 + b2) / 2} × ${h} = ${area} square meters!`,
          },
        ],
        `Area = ½(b₁ + b₂)h = ½(${b1} + ${b2})(${h}) = ${(b1 + b2) / 2} × ${h} = ${area}.`,
        `Soccer Twin Drill: If the height doubles from ${h} m to ${2 * h} m (same bases ${b1} and ${b2}), what is the new trapezoid area?`,
        `${area * 2}`,
        [`${area * 4}`, `${area + h}`, `${trapRect}`],
        `Doubling height doubles the area: 2 × ${area} = ${area * 2}!`,
        seed++
      )
    );
  });

  // 17. [EASY #1-10] Counting & Probability — Kit Combinations & Multiplication Principle (6 problems)
  const kitCases: Array<[number, number, number]> = [
    [3, 4, 2],
    [4, 3, 3],
    [5, 2, 3],
    [4, 5, 2],
    [3, 5, 3],
    [6, 3, 2],
  ];
  kitCases.forEach(([jerseys, shorts, cleats], idx) => {
    const ans = jerseys * shorts * cleats;
    const sumTrap = jerseys + shorts + cleats;
    out.push(
      makeQ(
        `hr-kit-${idx + 1}`,
        `AMC 8 Practice #${5 + (idx % 5)} · Multiplication Principle`,
        'Counting & Probability',
        'easy',
        `A striker has ${jerseys} different jerseys, ${shorts} pairs of shorts, and ${cleats} pairs of cleats. How many distinct match-day outfits (1 jersey, 1 shorts, 1 cleats) can the striker wear?`,
        `${ans}`,
        [
          { label: `${sumTrap}`, feedback: `You added ${jerseys} + ${shorts} + ${cleats}! When choices happen one after another, MULTIPLY them.` },
          { label: `${jerseys * shorts}`, feedback: `Don't forget the ${cleats} pairs of cleats! Multiply ${jerseys * shorts} × ${cleats}.` },
          { label: `${ans + jerseys}`, feedback: `Count carefully: ${jerseys} × ${shorts} × ${cleats} = ${ans}.` },
          { label: `${ans - cleats}`, feedback: `Every jersey pairs with every pair of shorts and cleats: ${jerseys} × ${shorts} × ${cleats} = ${ans}.` },
        ],
        `Independent choices multiply! Total outfits = jerseys × shorts × cleats.`,
        [
          {
            prompt: `Step 1: How many (jersey + shorts) combos exist from ${jerseys} jerseys and ${shorts} shorts?`,
            choices: [`${jerseys * shorts}`, `${jerseys + shorts}`, `${jerseys * cleats}`],
            correct: 0,
            explain: `${jerseys} × ${shorts} = ${jerseys * shorts} combinations.`,
          },
          {
            prompt: `Step 2: Multiply by the ${cleats} cleat choices:`,
            choices: [`${ans}`, `${sumTrap}`, `${jerseys * shorts}`],
            correct: 0,
            explain: `${jerseys * shorts} × ${cleats} = ${ans} distinct outfits!`,
          },
        ],
        `By the Fundamental Counting Principle, total outfits = ${jerseys} × ${shorts} × ${cleats} = ${ans}.`,
        `Soccer Twin Drill: If you buy 1 extra pair of cleats (${cleats + 1} total), how many outfits can you make now?`,
        `${jerseys * shorts * (cleats + 1)}`,
        [`${ans + 1}`, `${ans + jerseys}`, `${sumTrap + 1}`],
        `${jerseys} × ${shorts} × ${cleats + 1} = ${jerseys * shorts * (cleats + 1)}!`,
        seed++
      )
    );
  });

  // 18. [MEDIUM #11-18] Counting & Probability — Venn Diagram Inclusion-Exclusion (8 problems)
  const vennCases: Array<[number, number, number, number]> = [
    [30, 18, 15, 5],
    [32, 20, 17, 4],
    [28, 16, 14, 3],
    [36, 22, 19, 6],
    [40, 25, 21, 5],
    [25, 14, 13, 4],
    [35, 21, 18, 6],
    [34, 19, 20, 5],
  ];
  vennCases.forEach(([total, a, b, neither], idx) => {
    const union = total - neither;
    const both = a + b - union;
    const trapNoNeither = a + b - total;
    out.push(
      makeQ(
        `hr-venn-${idx + 1}`,
        `AMC 8 Mid-Tier #${12 + (idx % 6)} · Venn Principle (PIE)`,
        'Counting & Probability',
        'medium',
        `In a soccer academy of ${total} students, ${a} play Brawl Ball, ${b} play Gem Grab, and ${neither} play neither mode. How many students play BOTH modes?`,
        `${both}`,
        [
          { label: `${Math.max(1, trapNoNeither)}`, feedback: `You forgot to subtract the ${neither} students who play NEITHER mode first! Only ${union} students play at least one.` },
          { label: `${both + neither}`, feedback: `Careful with the sign: Both = (${a} + ${b}) − (${total} − ${neither}) = ${both}.` },
          { label: `${a - both}`, feedback: `${a - both} is the number who play ONLY Brawl Ball, not BOTH!` },
          { label: `${union}`, feedback: `${union} is the number who play AT LEAST ONE mode, not BOTH!` },
        ],
        `First find how many play at least one mode (${total} − ${neither} = ${union}), then use |A ∩ B| = |A| + |B| − |A ∪ B|!`,
        [
          {
            prompt: `Step 1: How many students play AT LEAST ONE of the two modes?`,
            choices: [`${union}`, `${total}`, `${a + b}`],
            correct: 0,
            explain: `${total} − ${neither} = ${union} students play Brawl Ball, Gem Grab, or both.`,
          },
          {
            prompt: `Step 2: Using PIE, Both = ${a} + ${b} − ${union} = ?`,
            choices: [`${both}`, `${Math.max(1, trapNoNeither)}`, `${a - both}`],
            correct: 0,
            explain: `${a + b} − ${union} = ${both} students play BOTH modes!`,
          },
        ],
        `Students playing at least one mode = ${total} − ${neither} = ${union}. By Inclusion-Exclusion, Both = ${a} + ${b} − ${union} = ${both}.`,
        `Soccer Twin Drill: Using the same academy (${a} Brawl Ball, ${both} Both), how many students play ONLY Brawl Ball?`,
        `${a - both}`,
        [`${both}`, `${b - both}`, `${a}`],
        `Only Brawl Ball = ${a} − ${both} = ${a - both}!`,
        seed++
      )
    );
  });

  return out;
}

function divCount(n: number): number {
  let c = 0;
  for (let i = 1; i * i <= n; i++) {
    if (n % i === 0) {
      c += i * i === n ? 1 : 2;
    }
  }
  return c;
}
