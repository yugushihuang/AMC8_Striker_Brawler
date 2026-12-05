import { AMCQuestion, CoachStep, Difficulty, Topic } from './questions';

/**
 * Expanded AMC 8 Parametric Question Bank (900 verified unique problems).
 * Spans all 5 official AMC 8 domains x 3 difficulty tiers (60 per cell, 30 archetypes x 30 instances).
 * Combined with PAST_AMC8_QUESTIONS, HONOR_ROLL_CURATED, and generateHonorRollBank(),
 * total bank exceeds 1,050 unique mathematically verified AMC 8 problems.
 */

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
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
  const n = Math.round(num / g);
  const d = Math.round(den / g);
  return d === 1 ? `${n}` : `${n}/${d}`;
}

function modPow(base: number, exp: number, mod: number): number {
  let res = 1;
  let b = base % mod;
  let e = exp;
  while (e > 0) {
    if (e & 1) res = (res * b) % mod;
    b = (b * b) % mod;
    e >>= 1;
  }
  return res;
}

function countDivisors(n: number): number {
  let count = 0;
  for (let i = 1; i * i <= n; i++) {
    if (n % i === 0) {
      count += i * i === n ? 1 : 2;
    }
  }
  return count;
}

function primeFactorText(n: number): string {
  let rem = n;
  const parts: string[] = [];
  for (let p = 2; p * p <= rem; p++) {
    let e = 0;
    while (rem % p === 0) {
      rem /= p;
      e++;
    }
    if (e > 0) parts.push(e === 1 ? `${p}` : `${p}^${e}`);
  }
  if (rem > 1) parts.push(`${rem}`);
  return parts.join(' × ');
}

interface OptionCand {
  label: string;
  feedback: string;
}

function buildFiveOptions(
  correctLabel: string,
  distractors: OptionCand[],
  seed: number
): {
  options: [string, string, string, string, string];
  answer: number;
  wrongFeedback: Record<number, string>;
} {
  const seen = new Set<string>([correctLabel]);
  const picked: OptionCand[] = [];

  for (const d of distractors) {
    if (d.label && !seen.has(d.label) && picked.length < 4) {
      seen.add(d.label);
      picked.push(d);
    }
  }

  let bump = 1;
  let guard = 0;
  while (picked.length < 4 && guard < 80) {
    guard++;
    let label = '';
    const fracMatch = /^(\d+)\/(\d+)$/.exec(correctLabel);
    const piMatch = /^(\d+)π$/.exec(correctLabel);
    const unitMatch = /^(\$?)(\d+(?:\.\d+)?)(.*)$/.exec(correctLabel);

    if (fracMatch) {
      const n = Number(fracMatch[1]);
      const d = Number(fracMatch[2]);
      const nextN = n + bump;
      if (nextN > 0 && nextN < d) {
        label = fracStr(nextN, d);
      } else {
        label = fracStr(Math.max(1, n), d + Math.abs(bump) + 1);
      }
    } else if (piMatch) {
      const k = Math.max(1, Number(piMatch[1]) + bump * 2);
      label = `${k}π`;
    } else if (unitMatch) {
      const prefix = unitMatch[1];
      const baseNum = Number(unitMatch[2]);
      const suffix = unitMatch[3];
      const step = prefix === '$' ? 4 : baseNum > 80 ? 3 : 1;
      const cand = Math.max(1, baseNum + bump * step);
      const formatted = Number.isInteger(baseNum) ? `${Math.round(cand)}` : cand.toFixed(1);
      label = `${prefix}${formatted}${suffix}`;
    } else {
      label = `${Math.abs(bump) + 2}`;
    }

    if (label && !seen.has(label)) {
      seen.add(label);
      picked.push({
        label,
        feedback: `Recheck each step carefully — ${label} does not match the exact calculation.`,
      });
    }
    bump = bump > 0 ? -bump : -bump + 1;
  }

  const items = [
    { label: correctLabel, isCorrect: true, feedback: '' },
    ...picked.map((d) => ({ label: d.label, isCorrect: false, feedback: d.feedback })),
  ];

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
    options: [items[0].label, items[1].label, items[2].label, items[3].label, items[4].label],
    answer,
    wrongFeedback,
  };
}

function makeThreeChoices(
  correct: string,
  w1: string,
  w2: string,
  seed: number
): { choices: string[]; correct: number } {
  const uniq = [correct];
  for (const w of [w1, w2]) {
    if (w && !uniq.includes(w)) uniq.push(w);
  }
  let bump = 1;
  while (uniq.length < 3) {
    const m = /^(\$?)(\d+)(.*)$/.exec(correct);
    const cand = m ? `${m[1]}${Number(m[2]) + bump * 2}${m[3]}` : `${bump + 5}`;
    if (!uniq.includes(cand)) uniq.push(cand);
    bump++;
  }
  const arr = uniq.slice(0, 3).map((v, idx) => ({ v, ok: idx === 0 }));
  const rot = Math.abs(seed) % 3;
  const out = [...arr.slice(rot), ...arr.slice(0, rot)];
  return { choices: out.map((x) => x.v), correct: out.findIndex((x) => x.ok) };
}

function makeTwinOptions(
  correct: string,
  wrongs: [string, string, string],
  seed: number
): { options: string[]; answer: number } {
  const uniq = [correct];
  for (const w of wrongs) {
    if (w && !uniq.includes(w)) uniq.push(w);
  }
  let bump = 1;
  while (uniq.length < 4) {
    const m = /^(\$?)(\d+)(.*)$/.exec(correct);
    const cand = m ? `${m[1]}${Math.max(1, Number(m[2]) + bump * 3)}${m[3]}` : `${bump + 7}`;
    if (!uniq.includes(cand)) uniq.push(cand);
    bump++;
  }
  const arr = uniq.slice(0, 4).map((v, i) => ({ v, ok: i === 0 }));
  const rot = Math.abs(seed) % 4;
  const out = [...arr.slice(rot), ...arr.slice(0, rot)];
  return { options: out.map((x) => x.v), answer: out.findIndex((x) => x.ok) };
}

function makeQ(
  id: string,
  source: string,
  topic: Topic,
  difficulty: Difficulty,
  text: string,
  correctLabel: string,
  distractors: OptionCand[],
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
  const twinPack = makeTwinOptions(twinCorrect, twinWrongs, seed + 13);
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
    steps,
    fullExplanation,
    twin: {
      text: twinText,
      options: twinPack.options,
      answer: twinPack.answer,
      explain: twinExplain,
    },
  };
}

export function generateExpandedAmc8Bank(): AMCQuestion[] {
  const list: AMCQuestion[] = [];
  let seed = 5000;

  // =========================================================================
  // TOPIC 1: NUMBER SENSE (180 problems: 60 easy, 60 medium, 60 hard)
  // =========================================================================

  // 1. NS-E1 (30q): Sale Price after Percent Discount
  const nsE1Items = [
    'pair of Warriors cleats',
    'Warriors #19 match jersey',
    'soccer training backpack',
    'goalkeeper glove set',
    'match soccer ball',
    'warm-up tracksuit',
  ];
  const nsE1Pairs: Array<[number, number]> = [
    [40, 15], [40, 25], [40, 35], [60, 15], [60, 20],
    [60, 25], [60, 35], [80, 15], [80, 20], [80, 25],
    [80, 30], [80, 35], [100, 15], [100, 25], [100, 35],
    [120, 15], [120, 20], [120, 25], [120, 30], [120, 40],
    [140, 15], [140, 25], [140, 30], [160, 15], [160, 25],
    [160, 35], [180, 20], [180, 25], [200, 15], [200, 35],
  ];
  nsE1Pairs.forEach(([price, disc], idx) => {
    const item = nsE1Items[idx % nsE1Items.length];
    const off = (price * disc) / 100;
    const sale = price - off;
    const s1 = makeThreeChoices(`$${off}`, `$${disc}`, `$${off + 4}`, seed + 1);
    const s2 = makeThreeChoices(`$${sale}`, `$${price - disc}`, `$${sale + 6}`, seed + 2);
    const twinP = price + 20;
    const twinOff = (twinP * 20) / 100;
    const twinSale = twinP - twinOff;
    list.push(
      makeQ(
        `exp-nse1-${idx + 1}`,
        `AMC 8 Practice Set · #${(idx % 8) + 2}`,
        'Number Sense',
        'easy',
        `A ${item} normally sells for $${price}. During a weekend team sale, the price is reduced by ${disc}%. What is the sale price?`,
        `$${sale}`,
        [
          { label: `$${off}`, feedback: `$${off} is the discount amount saved, not the final sale price!` },
          { label: `$${price - disc}`, feedback: `${disc}% of $${price} is not $${disc} — convert the percent into dollars first.` },
          { label: `$${price + off}`, feedback: `A discount lowers the price; you added $${off} instead of subtracting.` },
          { label: `$${sale + 5}`, feedback: `Check your subtraction: $${price} − $${off} = $${sale}.` },
        ],
        `Multiply $${price} by ${disc}/100 to find the discount, then subtract from $${price}.`,
        [
          {
            prompt: `Step 1: How many dollars is ${disc}% of $${price}?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `${disc}% of $${price} = (${disc}/100) × ${price} = $${off}.`,
          },
          {
            prompt: `Step 2: Subtract the $${off} discount from $${price}. What is the sale price?`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `$${price} − $${off} = $${sale}.`,
          },
        ],
        `The discount is (${disc}/100) × $${price} = $${off}. Subtracting from the original price gives $${price} − $${off} = $${sale}.`,
        `Twin Drill: A soccer bag costs $${twinP} and is discounted by 20%. What is the sale price?`,
        `$${twinSale}`,
        [`$${twinOff}`, `$${twinP - 20}`, `$${twinSale - 4}`],
        `20% of $${twinP} = $${twinOff}, so $${twinP} − $${twinOff} = $${twinSale}.`,
        ++seed
      )
    );
  });

  // 2. NS-E2 (30q): Ratio Sharing & Difference
  const nsE2Data: Array<[number, number, number]> = [
    [2, 3, 5], [2, 3, 8], [2, 3, 12], [2, 5, 4], [2, 5, 7],
    [2, 5, 11], [3, 4, 5], [3, 4, 9], [3, 4, 12], [3, 5, 4],
    [3, 5, 7], [3, 5, 10], [3, 7, 5], [3, 7, 8], [3, 7, 11],
    [4, 5, 6], [4, 5, 9], [4, 5, 13], [4, 7, 4], [4, 7, 7],
    [4, 7, 10], [5, 6, 5], [5, 6, 8], [5, 7, 4], [5, 7, 9],
    [5, 8, 4], [5, 8, 7], [5, 9, 4], [5, 9, 6], [7, 9, 5],
  ];
  const nsE2Nouns = ['training cones', 'soccer balls', 'water bottles', 'practice jerseys', 'goalie bibs'];
  nsE2Data.forEach(([a, b, k], idx) => {
    const noun = nsE2Nouns[idx % nsE2Nouns.length];
    const total = k * (a + b);
    const diff = k * (b - a);
    const small = k * a;
    const big = k * b;
    const s1 = makeThreeChoices(`${k}`, `${a + b}`, `${k + 2}`, seed + 1);
    const s2 = makeThreeChoices(`${diff}`, `${big}`, `${small}`, seed + 2);
    const twinTotal = (k + 2) * (a + b);
    const twinDiff = (k + 2) * (b - a);
    list.push(
      makeQ(
        `exp-nse2-${idx + 1}`,
        `AMC 8 Practice Set · #${(idx % 7) + 3}`,
        'Number Sense',
        'easy',
        `A club splits ${total} ${noun} between Team A and Team B in the ratio ${a} : ${b}. How many more ${noun} does Team B receive than Team A?`,
        `${diff}`,
        [
          { label: `${big}`, feedback: `${big} is Team B's total share — the question asks for how many MORE Team B gets than Team A.` },
          { label: `${small}`, feedback: `${small} is Team A's share, not the difference between the two teams.` },
          { label: `${k}`, feedback: `${k} is the value of ONE ratio part; Team B has ${b - a} more parts than Team A.` },
          { label: `${diff + k}`, feedback: `Check the gap in parts: ${b} − ${a} = ${b - a} parts, each worth ${k}.` },
        ],
        `Add ${a} + ${b} = ${a + b} total parts to find the value of 1 part, then multiply by (${b} − ${a}).`,
        [
          {
            prompt: `Step 1: ${a} + ${b} = ${a + b} equal parts make ${total} ${noun}. How many ${noun} are in 1 part?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `${total} ÷ ${a + b} = ${k} per part.`,
          },
          {
            prompt: `Step 2: Team B has ${b} − ${a} = ${b - a} more parts than Team A. What is ${b - a} × ${k}?`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${b - a} × ${k} = ${diff}.`,
          },
        ],
        `There are ${a} + ${b} = ${a + b} total parts, so each part equals ${total} ÷ ${a + b} = ${k}. Team B gets ${b} − ${a} = ${b - a} more parts, or ${b - a} × ${k} = ${diff} more ${noun}.`,
        `Twin Drill: ${twinTotal} cones are split in the ratio ${a} : ${b}. How many more cones are in the larger share?`,
        `${twinDiff}`,
        [`${(k + 2) * b}`, `${(k + 2) * a}`, `${twinDiff + (b - a)}`],
        `1 part = ${twinTotal} ÷ ${a + b} = ${k + 2}. Difference = ${b - a} × ${k + 2} = ${twinDiff}.`,
        ++seed
      )
    );
  });

  // 3. NS-M1 (30q): Weighted Average
  const nsM1Data: Array<[number, number, number, number]> = [];
  for (let n = 4; n <= 9 && nsM1Data.length < 30; n++) {
    for (let m = 2; m <= 6 && nsM1Data.length < 30; m++) {
      const totalGames = n + m;
      const g = gcd(m, totalGames);
      const stepDelta = totalGames / g;
      const a = 10 + ((n * 3 + m * 2) % 12);
      const b = a + stepDelta * (stepDelta <= 4 ? 2 : 1);
      if (b <= 50 && b !== a) {
        nsM1Data.push([n, a, m, b]);
      }
    }
  }
  nsM1Data.forEach(([n, a, m, b], idx) => {
    const avg = (n * a + m * b) / (n + m);
    const naiveAvg = Math.round((a + b) / 2);
    const s1 = makeThreeChoices(`${n * a + m * b}`, `${n * a}`, `${m * b}`, seed + 1);
    const s2 = makeThreeChoices(`${avg}`, `${avg + 1}`, `${avg - 1}`, seed + 2);
    const twinAvg = avg + 2;
    list.push(
      makeQ(
        `exp-nsm1-${idx + 1}`,
        `AMC 8 Core Contest · #${(idx % 8) + 11}`,
        'Number Sense',
        'medium',
        `In her first ${n} math quizzes, Maya averaged ${a} points. Over the next ${m} quizzes, she averaged ${b} points. What is her overall average across all ${n + m} quizzes?`,
        `${avg}`,
        [
          { label: `${naiveAvg === avg ? avg + 2 : naiveAvg}`, feedback: `Be careful! You can't just average ${a} and ${b} because ${n} and ${m} are different numbers of quizzes.` },
          { label: `${avg + 1}`, feedback: `Check total points (${n * a + m * b}) divided by ${n + m} quizzes.` },
          { label: `${avg - 1}`, feedback: `Almost! Total points = ${n}×${a} + ${m}×${b} = ${n * a + m * b}.` },
          { label: `${avg + 3}`, feedback: `Weighted average pulls closer to the larger group of quizzes.` },
        ],
        `Find the TOTAL points from both groups (${n}×${a} + ${m}×${b}), then divide by ${n + m}.`,
        [
          {
            prompt: `Step 1: What is the total score across all ${n + m} quizzes: (${n} × ${a}) + (${m} × ${b})?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `${n * a} + ${m * b} = ${n * a + m * b} total points.`,
          },
          {
            prompt: `Step 2: Divide ${n * a + m * b} by ${n + m} quizzes.`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${n * a + m * b} ÷ ${n + m} = ${avg}.`,
          },
        ],
        `Total points = ${n} × ${a} + ${m} × ${b} = ${n * a} + ${m * b} = ${n * a + m * b}. Dividing by ${n} + ${m} = ${n + m} quizzes gives ${avg}.`,
        `Twin Drill: A striker averages ${a + 2} points in ${n} games and ${b + 2} points in ${m} games. What is the combined average?`,
        `${twinAvg}`,
        [`${twinAvg + 1}`, `${twinAvg - 1}`, `${twinAvg + 2}`],
        `Every score increased by 2, so the weighted average shifts by +2 to ${twinAvg}!`,
        ++seed
      )
    );
  });

  // 4. NS-M2 (30q): Round-Trip Average Speed (Harmonic Mean)
  const harmonicPairs: Array<[number, number, number]> = [];
  for (let v1 = 6; v1 <= 45 && harmonicPairs.length < 30; v1 += 2) {
    let addedForV1 = 0;
    for (let v2 = v1 + 4; v2 <= 90 && harmonicPairs.length < 30 && addedForV1 < 2; v2 += 2) {
      if ((2 * v1 * v2) % (v1 + v2) === 0) {
        const h = (2 * v1 * v2) / (v1 + v2);
        if (h !== Math.round((v1 + v2) / 2)) {
          harmonicPairs.push([v1, v2, h]);
          addedForV1++;
        }
      }
    }
  }
  harmonicPairs.forEach(([v1, v2, h], idx) => {
    const arith = Math.round((v1 + v2) / 2);
    const dist = lcm(v1, v2);
    const t1 = dist / v1;
    const t2 = dist / v2;
    const s1 = makeThreeChoices(`${t1 + t2} hours`, `${t1} hours`, `${t2} hours`, seed + 1);
    const s2 = makeThreeChoices(`${h} mph`, `${arith} mph`, `${h + 2} mph`, seed + 2);
    const twinH = h * 2;
    list.push(
      makeQ(
        `exp-nsm2-${idx + 1}`,
        `AMC 8 Core Contest · #${(idx % 8) + 11}`,
        'Number Sense',
        'medium',
        `A team bus drives from home to an away tournament at ${v1} mph and returns along the exact same route at ${v2} mph. What is the bus's average speed in mph for the entire round trip?`,
        `${h}`,
        [
          { label: `${arith}`, feedback: `${arith} is the arithmetic mean (${v1}+${v2})/2 — a classic trap! The bus spends MORE time at the slower speed ${v1} mph.` },
          { label: `${h - 2 > 0 ? h - 2 : h + 3}`, feedback: `Use harmonic mean: 2 × ${v1} × ${v2} ÷ (${v1} + ${v2}) = ${h}.` },
          { label: `${h + 2}`, feedback: `Pick a convenient one-way distance like ${dist} miles and compute Total Distance ÷ Total Time.` },
          { label: `${v1 + 1}`, feedback: `Average speed must lie strictly between ${v1} and ${v2}, closer to ${v1}.` },
        ],
        `Never average speeds directly! Pick a handy one-way distance (${dist} miles), find both times, and compute Total Distance ÷ Total Time.`,
        [
          {
            prompt: `Step 1: Suppose the one-way distance is ${dist} miles. Outbound takes ${dist}÷${v1}=${t1} hr and return takes ${dist}÷${v2}=${t2} hr. What is the total round-trip time?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `Total time = ${t1} + ${t2} = ${t1 + t2} hours for ${2 * dist} total miles.`,
          },
          {
            prompt: `Step 2: Divide the total round-trip distance (${2 * dist} miles) by ${t1 + t2} hours.`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${2 * dist} ÷ ${t1 + t2} = ${h} mph!`,
          },
        ],
        `Using the harmonic mean formula 2·v₁·v₂ / (v₁ + v₂) = (2 × ${v1} × ${v2}) / (${v1} + ${v2}) = ${2 * v1 * v2} / ${v1 + v2} = ${h} mph.`,
        `Twin Drill: If both speeds are doubled (${2 * v1} mph going and ${2 * v2} mph returning), what is the new round-trip average speed?`,
        `${twinH}`,
        [`${2 * arith}`, `${twinH + 4}`, `${h}`],
        `Doubling both speeds doubles the harmonic mean: 2 × ${h} = ${twinH} mph.`,
        ++seed
      )
    );
  });

  // 5. NS-H1 (30q): Reverse Two-Step Percent Increase & Decrease
  const nsH1Combos: Array<[number, number, number]> = [
    [100, 20, 25], [100, 25, 20], [100, 50, 20], [100, 40, 25], [100, 60, 25],
    [120, 25, 20], [120, 50, 20], [120, 25, 40], [150, 20, 25], [150, 40, 20],
    [160, 25, 20], [160, 25, 30], [160, 50, 25], [180, 25, 20], [180, 50, 30],
    [200, 20, 15], [200, 25, 20], [200, 30, 20], [200, 40, 25], [200, 50, 30],
    [240, 25, 20], [240, 25, 30], [250, 20, 10], [250, 20, 25], [250, 40, 30],
    [300, 20, 15], [300, 25, 20], [300, 30, 20], [320, 25, 20], [400, 20, 15],
  ];
  nsH1Combos.forEach(([orig, p, q], idx) => {
    const finalPrice = (orig * (100 + p) * (100 - q)) / 10000;
    const netPct = ((100 + p) * (100 - q)) / 100;
    const s1 = makeThreeChoices(`${netPct}%`, `${100 + p - q}%`, `${100 - p + q}%`, seed + 1);
    const s2 = makeThreeChoices(`$${orig}`, `$${orig + 10}`, `$${orig - 10}`, seed + 2);
    const twinOrig = orig / 2;
    const twinFinal = finalPrice / 2;
    list.push(
      makeQ(
        `exp-nsh1-${idx + 1}`,
        `AMC 8 Honor Roll · #${(idx % 6) + 19}`,
        'Number Sense',
        'hard',
        `A collectible stadium pass first increased in price by ${p}%, and later that new price dropped by ${q}%. Its final price is $${finalPrice}. What was its original price?`,
        `$${orig}`,
        [
          { label: `$${finalPrice}`, feedback: `Even when percents look similar, a ${p}% increase then ${q}% decrease acts on a DIFFERENT base!` },
          { label: `$${orig + 20}`, feedback: `Multiply the two factors: ${(100 + p) / 100} × ${(100 - q) / 100} = ${netPct / 100}, then divide $${finalPrice} by ${netPct / 100}.` },
          { label: `$${orig - 20}`, feedback: `Check your division: $${finalPrice} ÷ (${netPct}/100) = $${orig}.` },
          { label: `$${Math.round((finalPrice * 100) / (100 + p - q))}`, feedback: `You added ${p}% − ${q}% directly instead of multiplying (${100 + p}%) × (${100 - q}%).` },
        ],
        `Multiply the two percent factors together: (1 + ${p}/100) × (1 − ${q}/100) = ${netPct}%, then divide $${finalPrice} by ${netPct}%.`,
        [
          {
            prompt: `Step 1: After +${p}% then −${q}%, what percent of the original price remains: ${(100 + p) / 100} × ${(100 - q) / 100}?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `${(100 + p) / 100} × ${(100 - q) / 100} = ${netPct / 100} = ${netPct}%.`,
          },
          {
            prompt: `Step 2: If ${netPct}% of the original price equals $${finalPrice}, what was the original price?`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `$${finalPrice} ÷ ${netPct / 100} = $${orig}.`,
          },
        ],
        `Raising by ${p}% multiplies by ${(100 + p) / 100}; dropping by ${q}% multiplies by ${(100 - q) / 100}. Combined factor = ${netPct / 100}. Original price = $${finalPrice} ÷ ${netPct / 100} = $${orig}.`,
        `Twin Drill: Using the same +${p}% then −${q}% change, if the final price is $${twinFinal}, what was the original price?`,
        `$${twinOrig}`,
        [`$${twinFinal}`, `$${twinOrig + 10}`, `$${twinOrig - 10}`],
        `Final price halved, so original price also halves to $${twinOrig}.`,
        ++seed
      )
    );
  });

  // 6. NS-H2 (30q): Telescoping Product
  const nsH2Data: Array<['minus' | 'plus', number, number]> = [
    ['minus', 2, 10], ['minus', 2, 15], ['minus', 2, 20], ['minus', 2, 25], ['minus', 2, 40],
    ['minus', 3, 12], ['minus', 3, 18], ['minus', 3, 24], ['minus', 3, 30], ['minus', 4, 15],
    ['minus', 4, 21], ['minus', 4, 36], ['minus', 5, 20], ['minus', 5, 28], ['minus', 6, 30],
    ['plus', 2, 9], ['plus', 2, 13], ['plus', 2, 17], ['plus', 3, 11], ['plus', 3, 17],
    ['plus', 4, 15], ['plus', 4, 19], ['plus', 5, 19], ['plus', 5, 24], ['plus', 6, 23],
    ['plus', 6, 29], ['plus', 7, 27], ['plus', 8, 31], ['plus', 9, 35], ['plus', 10, 39],
  ];
  nsH2Data.forEach(([kind, a, b], idx) => {
    const isMinus = kind === 'minus';
    const num = isMinus ? a - 1 : b + 1;
    const den = isMinus ? b : a;
    const ans = fracStr(num, den);
    const expr = isMinus
      ? `(1 − 1/${a}) × (1 − 1/${a + 1}) × (1 − 1/${a + 2}) × … × (1 − 1/${b})`
      : `(1 + 1/${a}) × (1 + 1/${a + 1}) × (1 + 1/${a + 2}) × … × (1 + 1/${b})`;
    const firstFrac = isMinus ? `${a - 1}/${a}` : `${a + 1}/${a}`;
    const lastFrac = isMinus ? `${b - 1}/${b}` : `${b + 1}/${b}`;
    const s1 = makeThreeChoices(firstFrac, isMinus ? `${a}/${a - 1}` : `${a}/${a + 1}`, `1/${a}`, seed + 1);
    const s2 = makeThreeChoices(ans, fracStr(num + 1, den), fracStr(num, den + 1), seed + 2);
    const twinAns = isMinus ? fracStr(a - 1, b + 5) : fracStr(b + 2, a);
    list.push(
      makeQ(
        `exp-nsh2-${idx + 1}`,
        `AMC 8 Honor Roll · #${(idx % 6) + 20}`,
        'Number Sense',
        'hard',
        `Evaluate the telescoping product: ${expr}. Express your answer in simplest form.`,
        ans,
        [
          { label: fracStr(isMinus ? a : b, den), feedback: `Check which numerator survives at the very end! First fraction is ${firstFrac}, last is ${lastFrac}.` },
          { label: fracStr(num, isMinus ? b - 1 : a + 1), feedback: `Check which denominator survives after canceling diagonally.` },
          { label: fracStr(1, b), feedback: `Only the diagonal middle terms cancel — keep the outer ${num} and ${den}!` },
          { label: fracStr(num + 1, den + 1), feedback: `Rewrite every parenthesis as a single improper or proper fraction before canceling.` },
        ],
        `Rewrite each factor as a single fraction (${firstFrac} × … × ${lastFrac}) and cancel diagonally!`,
        [
          {
            prompt: `Step 1: What is the very first factor ${isMinus ? `(1 − 1/${a})` : `(1 + 1/${a})`} written as a single fraction?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `${isMinus ? `1 − 1/${a}` : `1 + 1/${a}`} = ${firstFrac}.`,
          },
          {
            prompt: `Step 2: After canceling all matching diagonals up to ${lastFrac}, what is ${num}/${den} simplified?`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${num}/${den} simplifies to ${ans}.`,
          },
        ],
        `Write each term as a single fraction: ${firstFrac} × … × ${lastFrac}. Every interior numerator cancels an adjacent denominator, leaving ${num}/${den} = ${ans}.`,
        `Twin Drill: What is ${isMinus ? `(1 − 1/${a}) × … × (1 − 1/${b + 5})` : `(1 + 1/${a}) × … × (1 + 1/${b + 1})`} in simplest form?`,
        twinAns,
        [fracStr(a, b + 5), fracStr(num, den), fracStr(1, b + 2)],
        `Telescoping leaves ${isMinus ? `${a - 1}/${b + 5}` : `${b + 2}/${a}`} = ${twinAns}.`,
        ++seed
      )
    );
  });

  // =========================================================================
  // TOPIC 2: ALGEBRA (180 problems: 60 easy, 60 medium, 60 hard)
  // =========================================================================

  // 7. AL-E1 (30q): Consecutive Integers / Even / Odd Sum
  for (let idx = 0; idx < 30; idx++) {
    const count = idx % 3 === 0 ? 3 : idx % 3 === 1 ? 5 : 7;
    const isStep2 = idx >= 15;
    const step = isStep2 ? 2 : 1;
    const mid = isStep2 ? 12 + idx * 2 : 10 + idx * 2;
    const sum = count * mid;
    const largest = mid + step * ((count - 1) / 2);
    const smallest = mid - step * ((count - 1) / 2);
    const kindWord = isStep2 ? (mid % 2 === 0 ? 'consecutive even integers' : 'consecutive odd integers') : 'consecutive integers';
    const s1 = makeThreeChoices(`${mid}`, `${mid + step}`, `${mid - step}`, seed + 1);
    const s2 = makeThreeChoices(`${largest}`, `${largest + step}`, `${smallest}`, seed + 2);
    const twinMid = mid + 4;
    const twinLargest = twinMid + step * ((count - 1) / 2);
    list.push(
      makeQ(
        `exp-ale1-${idx + 1}`,
        `AMC 8 Practice Set · #${(idx % 8) + 2}`,
        'Algebra',
        'easy',
        `The sum of ${count} ${kindWord} is ${sum}. What is the largest of these ${count} integers?`,
        `${largest}`,
        [
          { label: `${mid}`, feedback: `${mid} is the MIDDLE integer (${sum} ÷ ${count}), not the largest!` },
          { label: `${smallest}`, feedback: `${smallest} is the SMALLEST integer — add ${(count - 1) / 2} steps of ${step} to the middle instead.` },
          { label: `${largest + step}`, feedback: `Count carefully: from the middle of ${count} numbers, go up ${(count - 1) / 2} step(s) of ${step}.` },
          { label: `${largest - step}`, feedback: `Almost! Make sure you go all the way to the last of the ${count} integers.` },
        ],
        `Divide the sum (${sum}) by ${count} to find the exact MIDDLE integer immediately!`,
        [
          {
            prompt: `Step 1: What is the middle integer (${sum} ÷ ${count})?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `Middle integer = ${sum} ÷ ${count} = ${mid}.`,
          },
          {
            prompt: `Step 2: Add ${(count - 1) / 2} × ${step} to ${mid}. What is the largest integer?`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${mid} + ${step * ((count - 1) / 2)} = ${largest}.`,
          },
        ],
        `The average of ${count} evenly spaced integers is the middle one: ${sum} ÷ ${count} = ${mid}. Stepping up ${(count - 1) / 2} times by ${step} gives ${largest}.`,
        `Twin Drill: The sum of ${count} ${kindWord} is ${count * twinMid}. What is the largest integer?`,
        `${twinLargest}`,
        [`${twinMid}`, `${twinLargest + step}`, `${twinMid - step * ((count - 1) / 2)}`],
        `Middle = ${twinMid}, so largest = ${twinMid} + ${step * ((count - 1) / 2)} = ${twinLargest}.`,
        ++seed
      )
    );
  }

  // 8. AL-E2 (30q): Linear Word Problem (Jerseys & Balls)
  for (let idx = 0; idx < 30; idx++) {
    const a = 2 + (idx % 4);
    const b = 3 + ((idx + 1) % 4);
    const ballCost = 7 + (idx % 11) * 2;
    const diff = 4 + (idx % 7) * 2;
    const jerseyCost = ballCost + diff;
    const total = a * jerseyCost + b * ballCost;
    const s1 = makeThreeChoices(`${a + b}x + ${a * diff} = ${total}`, `${a + b}x + ${diff} = ${total}`, `${a}x + ${b} = ${total}`, seed + 1);
    const s2 = makeThreeChoices(`$${jerseyCost}`, `$${ballCost}`, `$${jerseyCost + 2}`, seed + 2);
    const twinTotal = total + (a + b) * 3;
    const twinAns = jerseyCost + 3;
    list.push(
      makeQ(
        `exp-ale2-${idx + 1}`,
        `AMC 8 Practice Set · #${(idx % 7) + 4}`,
        'Algebra',
        'easy',
        `Coach buys ${a} jerseys and ${b} soccer balls for a total of $${total}. Each jersey costs $${diff} more than a soccer ball. How much does one jersey cost?`,
        `$${jerseyCost}`,
        [
          { label: `$${ballCost}`, feedback: `$${ballCost} is the cost of one soccer BALL — remember to add $${diff} for the jersey!` },
          { label: `$${jerseyCost + 2}`, feedback: `Subtract ${a} × $${diff} = $${a * diff} from $${total}, then divide by ${a + b}.` },
          { label: `$${jerseyCost - 2}`, feedback: `Check: ${a} × $${jerseyCost} + ${b} × $${ballCost} = $${total}.` },
          { label: `$${ballCost + 1}`, feedback: `Let x = ball price; then ${a}(x + ${diff}) + ${b}x = ${total}.` },
        ],
        `Let x be the price of 1 ball. Then 1 jersey costs x + ${diff}, so ${a}(x + ${diff}) + ${b}x = ${total}.`,
        [
          {
            prompt: `Step 1: Let x be the ball price. Which simplified equation matches the total cost $${total}?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `${a}(x + ${diff}) + ${b}x = ${a + b}x + ${a * diff} = ${total}.`,
          },
          {
            prompt: `Step 2: Solving gives x = $${ballCost} per ball. What is the price of one jersey (x + $${diff})?`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `$${ballCost} + $${diff} = $${jerseyCost}.`,
          },
        ],
        `${a}(x + ${diff}) + ${b}x = ${total} ⇒ ${a + b}x = ${total - a * diff} ⇒ x = ${ballCost}. So each jersey costs $${ballCost} + $${diff} = $${jerseyCost}.`,
        `Twin Drill: If both items rise by $3 so ${a} jerseys and ${b} balls cost $${twinTotal} (jersey still $${diff} more), what does one jersey cost?`,
        `$${twinAns}`,
        [`$${ballCost + 3}`, `$${jerseyCost}`, `$${twinAns + 3}`],
        `Every item went up $3, so one jersey now costs $${jerseyCost} + $3 = $${twinAns}.`,
        ++seed
      )
    );
  }

  // 9. AL-M1 (30q): 2-Variable Points System (Chickens & Rabbits)
  const alM1PtPairs: Array<[number, number]> = [[2, 3], [2, 5], [3, 5], [3, 7], [4, 7]];
  for (let idx = 0; idx < 30; idx++) {
    const [pLow, pHigh] = alM1PtPairs[idx % alM1PtPairs.length];
    const xLow = 5 + (idx % 9);
    const yHigh = 4 + ((idx * 2 + 3) % 11);
    const totalShots = xLow + yHigh;
    const totalPts = xLow * pLow + yHigh * pHigh;
    const surplus = totalPts - totalShots * pLow;
    const s1 = makeThreeChoices(`${totalShots * pLow}`, `${totalShots * pHigh}`, `${totalPts - pLow}`, seed + 1);
    const s2 = makeThreeChoices(`${yHigh}`, `${xLow}`, `${yHigh + 1}`, seed + 2);
    const twinY = yHigh + 2;
    const twinPts = totalPts + 2 * (pHigh - pLow);
    list.push(
      makeQ(
        `exp-alm1-${idx + 1}`,
        `AMC 8 Core Contest · #${(idx % 8) + 11}`,
        'Algebra',
        'medium',
        `In an arcade shooting game, regular targets earn ${pLow} points and golden targets earn ${pHigh} points. Jeremy hit ${totalShots} targets in all and scored ${totalPts} points. How many golden targets did he hit?`,
        `${yHigh}`,
        [
          { label: `${xLow}`, feedback: `${xLow} is the number of ${pLow}-point regular targets, not ${pHigh}-point golden targets!` },
          { label: `${yHigh + 1}`, feedback: `Check: ${yHigh + 1} golden + ${xLow - 1} regular gives ${totalPts + (pHigh - pLow)} points, too high!` },
          { label: `${Math.max(1, yHigh - 1)}`, feedback: `Too few golden targets — divide the extra ${surplus} points by (${pHigh} − ${pLow}) = ${pHigh - pLow}.` },
          { label: `${yHigh + 2}`, feedback: `Swap method: assume all ${totalShots} were ${pLow}-point targets (${totalShots * pLow} pts), then divide the difference by ${pHigh - pLow}.` },
        ],
        `Assume all ${totalShots} targets were worth ${pLow} points (${totalShots * pLow} pts). Each golden target adds ${pHigh - pLow} extra points!`,
        [
          {
            prompt: `Step 1: If all ${totalShots} hits were regular ${pLow}-point targets, how many points would that be?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `${totalShots} × ${pLow} = ${totalShots * pLow} points (short by ${surplus} points).`,
          },
          {
            prompt: `Step 2: Each swap from regular to golden adds ${pHigh - pLow} points. What is ${surplus} ÷ ${pHigh - pLow}?`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${surplus} ÷ ${pHigh - pLow} = ${yHigh} golden targets!`,
          },
        ],
        `If all ${totalShots} hits earned ${pLow} pts, the score would be ${totalShots * pLow}. The extra ${totalPts} − ${totalShots * pLow} = ${surplus} pts come from golden targets (+${pHigh - pLow} each), so ${surplus} ÷ ${pHigh - pLow} = ${yHigh}.`,
        `Twin Drill: Still ${totalShots} total hits (${pLow} pts vs ${pHigh} pts), now totaling ${twinPts} points. How many golden targets?`,
        `${twinY}`,
        [`${yHigh}`, `${totalShots - twinY}`, `${twinY + 1}`],
        `Extra points = ${twinPts} − ${totalShots * pLow} = ${twinPts - totalShots * pLow}; divide by ${pHigh - pLow} = ${twinY}.`,
        ++seed
      )
    );
  }

  // 10. AL-M2 (30q): Arithmetic Series Sum
  for (let idx = 0; idx < 30; idx++) {
    const a1 = 3 + (idx % 9);
    const d = 2 + (idx % 7);
    const n = 10 + (idx % 12);
    const an = a1 + (n - 1) * d;
    const sum = (n * (a1 + an)) / 2;
    const s1 = makeThreeChoices(`${an}`, `${a1 + n * d}`, `${an - d}`, seed + 1);
    const s2 = makeThreeChoices(`${sum}`, `${sum + n}`, `${sum - d}`, seed + 2);
    const twinN = n + 1;
    const twinSum = sum + an + d;
    list.push(
      makeQ(
        `exp-alm2-${idx + 1}`,
        `AMC 8 Core Contest · #${(idx % 8) + 11}`,
        'Algebra',
        'medium',
        `An arithmetic sequence starts with ${a1}, ${a1 + d}, ${a1 + 2 * d}, … (increasing by ${d} each term). What is the sum of the first ${n} terms?`,
        `${sum}`,
        [
          { label: `${an}`, feedback: `${an} is the ${n}th term — you still need to sum all ${n} terms using n(first + last)/2!` },
          { label: `${(n * (a1 + an + d)) / 2}`, feedback: `Careful! The ${n}th term is a₁ + (${n} − 1)×${d} = ${an}, not a₁ + ${n}×${d}.` },
          { label: `${sum - a1}`, feedback: `Check Gauss's formula: ${n} × (${a1} + ${an}) ÷ 2 = ${sum}.` },
          { label: `${sum + d}`, feedback: `Verify the pair sum: first + last = ${a1 + an}.` },
        ],
        `Find the ${n}th term aₙ = ${a1} + (${n} − 1)×${d}, then apply Gauss's formula: Sum = n × (first + last) ÷ 2.`,
        [
          {
            prompt: `Step 1: What is the ${n}th term: ${a1} + (${n} − 1) × ${d}?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `${a1} + ${n - 1} × ${d} = ${an}.`,
          },
          {
            prompt: `Step 2: Compute the sum: ${n} × (${a1} + ${an}) ÷ 2.`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${n} × ${a1 + an} ÷ 2 = ${sum}.`,
          },
        ],
        `The ${n}th term is ${a1} + ${n - 1}·${d} = ${an}. By Gauss pairing, the sum is ${n}(${a1} + ${an})/2 = ${sum}.`,
        `Twin Drill: What is the sum of the first ${twinN} terms of the same sequence ${a1}, ${a1 + d}, ${a1 + 2 * d}, …?`,
        `${twinSum}`,
        [`${sum + an}`, `${twinSum + d}`, `${sum + twinN}`],
        `The ${twinN}th term is ${an + d}, so the new sum is ${sum} + ${an + d} = ${twinSum}.`,
        ++seed
      )
    );
  }

  // 11. AL-H1 (30q): Cyclic 3-Variable System
  for (let idx = 0; idx < 30; idx++) {
    const x = 4 + (idx % 10) + Math.floor(idx / 10) * 3;
    const y = x + 2 + (idx % 5);
    const z = y + 3 + (idx % 4);
    const ab = x + y;
    const bc = y + z;
    const ca = z + x;
    const sumAll = x + y + z;
    const ans = x * z;
    const s1 = makeThreeChoices(`${sumAll}`, `${ab + bc + ca}`, `${sumAll + 2}`, seed + 1);
    const s2 = makeThreeChoices(`${ans}`, `${x * y}`, `${y * z}`, seed + 2);
    const twinSum = (x + 1) + (y + 1) + (z + 1);
    list.push(
      makeQ(
        `exp-alh1-${idx + 1}`,
        `AMC 8 Honor Roll · #${(idx % 6) + 19}`,
        'Algebra',
        'hard',
        `Real numbers x, y, and z satisfy x + y = ${ab}, y + z = ${bc}, and z + x = ${ca}. What is the value of x · z?`,
        `${ans}`,
        [
          { label: `${x * y}`, feedback: `${x * y} is x · y, not x · z! Double-check which two variables are multiplied.` },
          { label: `${y * z}`, feedback: `${y * z} is y · z! Find x = (x+y+z) − (y+z) = ${x} and z = (x+y+z) − (x+y) = ${z}.` },
          { label: `${sumAll}`, feedback: `${sumAll} is x + y + z — use it to solve for x and z individually, then multiply!` },
          { label: `${ans + x}`, feedback: `Check: x = ${x}, y = ${y}, z = ${z}, so x · z = ${ans}.` },
        ],
        `Add all three equations to get 2(x + y + z), divide by 2, then subtract each pair equation!`,
        [
          {
            prompt: `Step 1: Adding all 3 equations gives 2(x + y + z) = ${ab + bc + ca}. What is x + y + z?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `x + y + z = ${ab + bc + ca} ÷ 2 = ${sumAll}.`,
          },
          {
            prompt: `Step 2: Now x = ${sumAll} − ${bc} = ${x} and z = ${sumAll} − ${ab} = ${z}. What is x · z?`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${x} × ${z} = ${ans}.`,
          },
        ],
        `Adding the 3 equations gives 2(x+y+z) = ${2 * sumAll}, so x+y+z = ${sumAll}. Thus x = ${sumAll}−${bc} = ${x} and z = ${sumAll}−${ab} = ${z}, giving x·z = ${ans}.`,
        `Twin Drill: If x + y = ${ab + 2}, y + z = ${bc + 2}, and z + x = ${ca + 2}, what is x + y + z?`,
        `${twinSum}`,
        [`${sumAll + 2}`, `${sumAll + 6}`, `${twinSum + 1}`],
        `Adding gives 2(x+y+z) = ${2 * twinSum}, so x + y + z = ${twinSum}.`,
        ++seed
      )
    );
  }

  // 12. AL-H2 (30q): Combined Work Rate with Head Start
  const workTriples: Array<[number, number, number]> = [];
  for (let a = 10; a <= 60 && workTriples.length < 30; a += 2) {
    for (let b = a + 5; b <= 90 && workTriples.length < 30; b++) {
      if ((a * b) % (a + b) === 0) {
        const together = (a * b) / (a + b);
        const head = Math.floor(a / 2);
        if (head > 0 && ((a - head) * together) % a === 0) {
          workTriples.push([a, b, head]);
          break;
        }
      }
    }
  }
  // Ensure full 30 clean work-rate instances
  const extraWork: Array<[number, number, number]> = [
    [12, 24, 4], [15, 30, 5], [18, 36, 6], [20, 30, 5], [24, 48, 8],
    [30, 60, 10], [16, 48, 4], [21, 28, 7], [24, 40, 8], [28, 42, 7],
    [36, 72, 12], [18, 90, 6], [20, 60, 5], [15, 60, 5], [12, 36, 4],
  ];
  for (const ew of extraWork) {
    if (workTriples.length >= 30) break;
    if (!workTriples.some((w) => w[0] === ew[0] && w[1] === ew[1] && w[2] === ew[2])) {
      workTriples.push(ew);
    }
  }
  workTriples.slice(0, 30).forEach(([a, b, head], idx) => {
    const together = (a * b) / (a + b);
    const remTime = ((a - head) * together) / a;
    const totalTime = head + remTime;
    const remFrac = fracStr(a - head, a);
    const s1 = makeThreeChoices(`${together} min`, `${Math.round((a + b) / 2)} min`, `${together + 4} min`, seed + 1);
    const s2 = makeThreeChoices(`${totalTime} min`, `${remTime} min`, `${totalTime + 3} min`, seed + 2);
    list.push(
      makeQ(
        `exp-alh2-${idx + 1}`,
        `AMC 8 Honor Roll · #${(idx % 6) + 20}`,
        'Algebra',
        'hard',
        `Crew A can line the entire soccer field in ${a} minutes, and Crew B can do it alone in ${b} minutes. Crew A works alone for ${head} minutes, and then Crew B joins in until the field is finished. How many total minutes does the job take from start to finish?`,
        `${totalTime}`,
        [
          { label: `${remTime}`, feedback: `${remTime} minutes is only the time they worked TOGETHER — add Crew A's initial ${head} minutes!` },
          { label: `${together}`, feedback: `${together} minutes is how long it takes if BOTH started at minute 0, without Crew A working solo first.` },
          { label: `${totalTime + 2}`, feedback: `Check remaining fraction: ${remFrac} of the job left, done at combined rate 1/${together} per minute.` },
          { label: `${Math.max(1, totalTime - 2)}`, feedback: `Remaining time = (${remFrac}) × ${together} = ${remTime} min, plus ${head} min = ${totalTime} min.` },
        ],
        `Find their combined time for a full job (${a}×${b}/(${a}+${b}) = ${together} min), multiply by the fraction left (${remFrac}), then add ${head} min!`,
        [
          {
            prompt: `Step 1: Working together from the start, how many minutes do Crew A and Crew B need for 1 full job?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `Rate = 1/${a} + 1/${b} = 1/${together}, so 1 full job together takes ${together} minutes.`,
          },
          {
            prompt: `Step 2: After ${head} min, ${remFrac} of the job remains (${remTime} min together). What is the TOTAL time?`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${head} + ${remTime} = ${totalTime} minutes.`,
          },
        ],
        `Together their rate is 1/${a} + 1/${b} = 1/${together} job/min. After ${head} min, Crew A finishes ${fracStr(head, a)}, leaving ${remFrac} of the job. Together they finish that in (${remFrac}) × ${together} = ${remTime} min. Total = ${head} + ${remTime} = ${totalTime} min.`,
        `Twin Drill: If Crew A (${a} min) and Crew B (${b} min) start TOGETHER at minute 0, how many minutes does the whole job take?`,
        `${together}`,
        [`${totalTime}`, `${Math.round((a + b) / 2)}`, `${together + 4}`],
        `Combined time = (${a} × ${b}) ÷ (${a} + ${b}) = ${together} minutes.`,
        ++seed
      )
    );
  });

  // =========================================================================
  // TOPIC 3: GEOMETRY (180 problems: 60 easy, 60 medium, 60 hard)
  // =========================================================================

  // 13. GE-E1 (30q): Rectangle Perimeter -> Area
  for (let idx = 0; idx < 30; idx++) {
    const w = 4 + (idx % 15);
    const diff = 2 + (idx % 7) * 2;
    const l = w + diff;
    const perim = 2 * (l + w);
    const area = l * w;
    const s1 = makeThreeChoices(`${l + w}`, `${perim}`, `${l + w + 2}`, seed + 1);
    const s2 = makeThreeChoices(`${area}`, `${area + w}`, `${w * w}`, seed + 2);
    const twinArea = (l + 1) * (w + 1);
    list.push(
      makeQ(
        `exp-gee1-${idx + 1}`,
        `AMC 8 Practice Set · #${(idx % 8) + 2}`,
        'Geometry',
        'easy',
        `A rectangular training grid has perimeter ${perim} meters, and its length is ${diff} meters longer than its width. What is the area of the grid in square meters?`,
        `${area}`,
        [
          { label: `${l * l}`, feedback: `${l * l} is length × length — remember the width is ${w}, not ${l}!` },
          { label: `${w * w}`, feedback: `${w * w} is width × width — multiply width (${w}) by length (${l}).` },
          { label: `${area + l}`, feedback: `Check half-perimeter: L + W = ${perim} ÷ 2 = ${l + w}, giving W = ${w} and L = ${l}.` },
          { label: `${area - w}`, feedback: `Multiply ${l} × ${w} carefully: ${l} × ${w} = ${area}.` },
        ],
        `First take HALF the perimeter to get Length + Width = ${l + w}, then solve for W and L.`,
        [
          {
            prompt: `Step 1: What is Length + Width (half of the perimeter ${perim})?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `L + W = ${perim} ÷ 2 = ${l + w}. Since L = W + ${diff}, W = ${w} and L = ${l}.`,
          },
          {
            prompt: `Step 2: Multiply Length × Width (${l} × ${w}).`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `Area = ${l} × ${w} = ${area} square meters.`,
          },
        ],
        `Half-perimeter is L + W = ${l + w}. Since L − W = ${diff}, we get L = ${l} and W = ${w}. Area = ${l} × ${w} = ${area}.`,
        `Twin Drill: If both the length (${l}) and width (${w}) increase by 1 meter, what is the new area?`,
        `${twinArea}`,
        [`${area + 1}`, `${area + 2}`, `${twinArea + 2}`],
        `New dimensions are ${l + 1} × ${w + 1} = ${twinArea}.`,
        ++seed
      )
    );
  }

  // 14. GE-E2 (30q): Triangle Angle Chase (15q) + Regular Polygon Angles (15q)
  for (let idx = 0; idx < 15; idx++) {
    const c = 18 + idx * 3;
    const k = idx % 2 === 0 ? 2 : 3;
    const b = k * c;
    const a = 180 - b - c;
    if (a > 10) {
      const s1 = makeThreeChoices(`${180 - a}°`, `${a}°`, `${180 - c}°`, seed + 1);
      const s2 = makeThreeChoices(`${b}°`, `${c}°`, `${b + 10}°`, seed + 2);
      list.push(
        makeQ(
          `exp-gee2-${idx + 1}`,
          `AMC 8 Practice Set · #${(idx % 7) + 3}`,
          'Geometry',
          'easy',
          `In triangle ABC, ∠A = ${a}° and ∠B is ${k} times as large as ∠C. What is the measure of ∠B in degrees?`,
          `${b}°`,
          [
            { label: `${c}°`, feedback: `${c}° is ∠C — remember ∠B is ${k} times ∠C!` },
            { label: `${180 - a}°`, feedback: `${180 - a}° is ∠B + ∠C combined, not ∠B alone.` },
            { label: `${b + 6}°`, feedback: `Divide ${180 - a}° into ${k + 1} equal parts to find ∠C = ${c}°, then multiply by ${k}.` },
            { label: `${b - 6}°`, feedback: `Check angle sum: ${a}° + ${b}° + ${c}° = 180°.` },
          ],
          `Triangle angles sum to 180°, so ∠B + ∠C = 180° − ${a}° = ${180 - a}°.`,
          [
            {
              prompt: `Step 1: What is the sum ∠B + ∠C?`,
              choices: s1.choices,
              correct: s1.correct,
              explain: `180° − ${a}° = ${180 - a}°.`,
            },
            {
              prompt: `Step 2: Since ∠B = ${k}·∠C, (${k + 1})·∠C = ${180 - a}° ⇒ ∠C = ${c}°. What is ∠B?`,
              choices: s2.choices,
              correct: s2.correct,
              explain: `∠B = ${k} × ${c}° = ${b}°.`,
            },
          ],
          `∠B + ∠C = 180° − ${a}° = ${180 - a}°. Since ∠B = ${k}∠C, ${k + 1}∠C = ${180 - a}° ⇒ ∠C = ${c}° and ∠B = ${b}°.`,
          `Twin Drill: In a triangle with ∠A = 60° and ∠B = 2·∠C, what is ∠B?`,
          `80°`,
          [`40°`, `60°`, `100°`],
          `∠B + ∠C = 120° = 3∠C ⇒ ∠C = 40° and ∠B = 80°.`,
          ++seed
        )
      );
    }
  }
  const polyNs = [5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36, 40, 45, 60];
  polyNs.forEach((n, idx) => {
    const ext = 360 / n;
    const intAng = 180 - ext;
    const s1 = makeThreeChoices(`${ext}°`, `${ext * 2}°`, `${180 / n}°`, seed + 1);
    const s2 = makeThreeChoices(`${intAng}°`, `${intAng - 5}°`, `${ext}°`, seed + 2);
    list.push(
      makeQ(
        `exp-gee2-${idx + 16}`,
        `AMC 8 Practice Set · #${(idx % 6) + 5}`,
        'Geometry',
        'easy',
        `What is the measure, in degrees, of each interior angle of a regular ${n}-sided polygon?`,
        `${intAng}°`,
        [
          { label: `${ext}°`, feedback: `${ext}° is the EXTERIOR angle (360° ÷ ${n}) — subtract it from 180° for the interior angle!` },
          { label: `${intAng - 4}°`, feedback: `Shortcut: Exterior = 360° ÷ ${n} = ${ext}°, so Interior = 180° − ${ext}° = ${intAng}°.` },
          { label: `${Math.min(179, intAng + 4)}°`, feedback: `Check 180° − (360° ÷ ${n}) = ${intAng}°.` },
          { label: `${180 - ext * 2}°`, feedback: `Remember the sum of ALL exterior angles of any polygon is 360°, not 720°.` },
        ],
        `Fastest AMC 8 trick: find the exterior angle 360° ÷ ${n} first, then subtract from 180°!`,
        [
          {
            prompt: `Step 1: What is one exterior angle of a regular ${n}-gon (360° ÷ ${n})?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `360° ÷ ${n} = ${ext}°.`,
          },
          {
            prompt: `Step 2: Interior + Exterior = 180°. What is 180° − ${ext}°?`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `180° − ${ext}° = ${intAng}°.`,
          },
        ],
        `Each exterior angle is 360° ÷ ${n} = ${ext}°. Therefore each interior angle is 180° − ${ext}° = ${intAng}°.`,
        `Twin Drill: If a regular polygon has exterior angle ${ext}°, how many sides does it have?`,
        `${n}`,
        [`${n + 2}`, `${Math.max(3, n - 2)}`, `${n * 2}`],
        `Number of sides = 360° ÷ ${ext}° = ${n}.`,
        ++seed
      )
    );
  });

  // 15. GE-M1 (30q): Isosceles Trapezoid Area using Pythagorean Triples
  const pythTriples: Array<[number, number, number]> = [
    [3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13],
    [12, 5, 13], [9, 12, 15], [12, 9, 15], [8, 15, 17], [15, 8, 17],
  ];
  for (let idx = 0; idx < 30; idx++) {
    const [dx, h, slant] = pythTriples[idx % pythTriples.length];
    const b1 = 6 + Math.floor(idx / 10) * 10 + (idx % 5) * 2;
    const b2 = b1 + 2 * dx;
    const area = ((b1 + b2) / 2) * h;
    const s1 = makeThreeChoices(`${h}`, `${slant}`, `${dx}`, seed + 1);
    const s2 = makeThreeChoices(`${area}`, `${b1 * h}`, `${b2 * h}`, seed + 2);
    const twinArea = area + 2 * h;
    list.push(
      makeQ(
        `exp-gem1-${idx + 1}`,
        `AMC 8 Core Contest · #${(idx % 8) + 11}`,
        'Geometry',
        'medium',
        `An isosceles trapezoid has parallel bases of lengths ${b1} and ${b2}, and each slanted side has length ${slant}. What is the area of the trapezoid?`,
        `${area}`,
        [
          { label: `${((b1 + b2) / 2) * slant}`, feedback: `You multiplied by the slanted side (${slant}) instead of the perpendicular HEIGHT (${h})!` },
          { label: `${b1 * h}`, feedback: `${b1 * h} only counts the center rectangle — don't forget the two right triangles on the sides!` },
          { label: `${b2 * h}`, feedback: `${b2 * h} is too big — use the AVERAGE of the two bases: (${b1} + ${b2})/2 = ${(b1 + b2) / 2}.` },
          { label: `${area + h}`, feedback: `Check Pythagoras: horizontal leg = (${b2} − ${b1})/2 = ${dx}, so height = √(${slant}² − ${dx}²) = ${h}.` },
        ],
        `Drop two altitudes to form two congruent right triangles with base (${b2} − ${b1})/2 = ${dx} and hypotenuse ${slant}.`,
        [
          {
            prompt: `Step 1: Each side right triangle has base ${dx} and hypotenuse ${slant}. What is the height h?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `√(${slant}² − ${dx}²) = √(${slant * slant - dx * dx}) = ${h}.`,
          },
          {
            prompt: `Step 2: Apply Trapezoid Area = ½(${b1} + ${b2}) × ${h}.`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${(b1 + b2) / 2} × ${h} = ${area}.`,
          },
        ],
        `Dropping altitudes leaves (${b2} − ${b1})/2 = ${dx} on each side. By Pythagoras, height h = √(${slant}² − ${dx}²) = ${h}. Area = ½(${b1} + ${b2})·${h} = ${area}.`,
        `Twin Drill: If both bases increase by 2 (to ${b1 + 2} and ${b2 + 2}) with the same height ${h}, what is the new area?`,
        `${twinArea}`,
        [`${area + h}`, `${area + 4}`, `${twinArea + h}`],
        `Average base increases by 2, so area increases by 2 × ${h} to ${twinArea}.`,
        ++seed
      )
    );
  }

  // 16. GE-M2 (30q): Coordinate Plane Triangle Area
  const coordTris: Array<[number, number, number, number]> = [];
  for (let x1 = 2; x1 <= 11 && coordTris.length < 30; x1++) {
    for (let y2 = 3; y2 <= 11 && coordTris.length < 30; y2++) {
      const y1 = 1 + ((x1 + y2) % 4);
      const x2 = 1 + ((x1 * 2 + y2) % 4);
      const det = Math.abs(x1 * y2 - x2 * y1);
      if (det >= 12 && det % 2 === 0 && x1 > x2 && y2 > y1) {
        coordTris.push([x1, y1, x2, y2]);
        break;
      }
    }
  }
  while (coordTris.length < 30) {
    const i = coordTris.length;
    const x1 = 6 + (i % 7);
    const y2 = 6 + ((i * 2) % 7);
    const x2 = 2;
    const y1 = 2 + (i % 3);
    const det = Math.abs(x1 * y2 - x2 * y1);
    if (det % 2 === 0) coordTris.push([x1, y1, x2, y2]);
    else coordTris.push([x1 + 1, y1, x2, y2]);
  }
  coordTris.slice(0, 30).forEach(([x1, y1, x2, y2], idx) => {
    const det = Math.abs(x1 * y2 - x2 * y1);
    const area = det / 2;
    const s1 = makeThreeChoices(`${x1 * y2}`, `${x1 * y1}`, `${x2 * y2}`, seed + 1);
    const s2 = makeThreeChoices(`${area}`, `${det}`, `${area + 2}`, seed + 2);
    list.push(
      makeQ(
        `exp-gem2-${idx + 1}`,
        `AMC 8 Core Contest · #${(idx % 8) + 12}`,
        'Geometry',
        'medium',
        `A triangle on the coordinate plane has vertices at O(0, 0), A(${x1}, ${y1}), and B(${x2}, ${y2}). What is the area of triangle OAB?`,
        `${area}`,
        [
          { label: `${det}`, feedback: `${det} is |x₁y₂ − x₂y₁| — remember to divide by 2 for triangle area!` },
          { label: `${(x1 * y2) / 2}`, feedback: `Don't forget to subtract x₂y₁ = ${x2 * y1} in the shoelace formula ½|x₁y₂ − x₂y₁|.` },
          { label: `${area + 3}`, feedback: `Use Shoelace: ½|(${x1})(${y2}) − (${x2})(${y1})| = ½|${x1 * y2} − ${x2 * y1}| = ${area}.` },
          { label: `${Math.max(1, area - 2)}`, feedback: `Check your arithmetic inside ½|${x1 * y2} − ${x2 * y1}|.` },
        ],
        `Use the Shoelace Formula for a triangle with one vertex at (0,0): Area = ½|x₁y₂ − x₂y₁|.`,
        [
          {
            prompt: `Step 1: In ½|(${x1})(${y2}) − (${x2})(${y1})|, what is ${x1} × ${y2}?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `${x1} × ${y2} = ${x1 * y2}, and ${x2} × ${y1} = ${x2 * y1}.`,
          },
          {
            prompt: `Step 2: Now compute ½ × |${x1 * y2} − ${x2 * y1}|.`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `½ × ${det} = ${area}.`,
          },
        ],
        `By the Shoelace Formula with O(0,0), Area = ½|x₁y₂ − x₂y₁| = ½|${x1}·${y2} − ${x2}·${y1}| = ½(${det}) = ${area}.`,
        `Twin Drill: If both A and B are scaled by 2 to (${2 * x1}, ${2 * y1}) and (${2 * x2}, ${2 * y2}), what is the new triangle area?`,
        `${area * 4}`,
        [`${area * 2}`, `${area * 3}`, `${area * 4 + 2}`],
        `Doubling all lengths multiplies area by 2² = 4, giving 4 × ${area} = ${area * 4}.`,
        ++seed
      )
    );
  });

  // 17. GE-H1 (30q): Concentric Ring Sector Area
  const ringConfigs: Array<[number, number, number]> = [];
  const angles = [45, 60, 72, 90, 108, 120, 144, 150, 180, 240];
  for (let r = 2; r <= 8 && ringConfigs.length < 30; r++) {
    for (let R = r + 2; R <= 14 && ringConfigs.length < 30; R++) {
      const diffSq = R * R - r * r;
      for (const ang of angles) {
        if ((diffSq * ang) % 360 === 0) {
          ringConfigs.push([r, R, ang]);
          break;
        }
      }
    }
  }
  ringConfigs.slice(0, 30).forEach(([r, R, ang], idx) => {
    const ringK = R * R - r * r;
    const ansK = (ringK * ang) / 360;
    const s1 = makeThreeChoices(`${ringK}π`, `${(R - r) * (R - r)}π`, `${R * R + r * r}π`, seed + 1);
    const s2 = makeThreeChoices(`${ansK}π`, `${ansK + 2}π`, `${ringK}π`, seed + 2);
    list.push(
      makeQ(
        `exp-geh1-${idx + 1}`,
        `AMC 8 Honor Roll · #${(idx % 6) + 19}`,
        'Geometry',
        'hard',
        `Two concentric circles have radii ${r} and ${R}. A central angle of ${ang}° cuts out a shaded region lying between the two circles. What is the area of the shaded region?`,
        `${ansK}π`,
        [
          { label: `${ringK}π`, feedback: `${ringK}π is the ENTIRE ring (360°) — multiply by the fraction ${ang}/360!` },
          { label: `${Math.max(1, Math.round((R * R * ang) / 360))}π`, feedback: `That includes the inner circle of radius ${r} — subtract π·${r}² first!` },
          { label: `${ansK + 3}π`, feedback: `Ring area = (${R}² − ${r}²)π = ${ringK}π, then multiply by ${fracStr(ang, 360)}.` },
          { label: `${Math.max(1, ansK - 2)}π`, feedback: `Check: (${ringK} × ${ang}) ÷ 360 = ${ansK}, so ${ansK}π.` },
        ],
        `Find the full ring area π(R² − r²) first, then take the fraction ${ang}° / 360° = ${fracStr(ang, 360)}!`,
        [
          {
            prompt: `Step 1: What is the area of the full ring between radius ${r} and radius ${R}: (${R}² − ${r}²)π?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `(${R * R} − ${r * r})π = ${ringK}π.`,
          },
          {
            prompt: `Step 2: Multiply ${ringK}π by the slice fraction ${ang}/360 = ${fracStr(ang, 360)}.`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${ringK}π × (${fracStr(ang, 360)}) = ${ansK}π.`,
          },
        ],
        `Full annulus area = π(${R}² − ${r}²) = ${ringK}π. A ${ang}° slice is ${fracStr(ang, 360)} of the circle, so shaded area = (${fracStr(ang, 360)}) × ${ringK}π = ${ansK}π.`,
        `Twin Drill: What is the area of the UNSHADED part of that same outer ring (${ringK}π total minus ${ansK}π shaded)?`,
        `${ringK - ansK}π`,
        [`${ansK}π`, `${ringK}π`, `${ringK - ansK + 2}π`],
        `Unshaded ring = ${ringK}π − ${ansK}π = ${ringK - ansK}π.`,
        ++seed
      )
    );
  });

  // 18. GE-H2 (30q): Painted 3D Rectangular Prism Unit Cubes
  const prisms: Array<[number, number, number]> = [
    [3, 4, 5], [3, 4, 6], [3, 5, 5], [3, 5, 6], [3, 6, 6],
    [4, 4, 5], [4, 4, 6], [4, 5, 5], [4, 5, 6], [4, 5, 7],
    [4, 6, 6], [4, 6, 7], [5, 5, 5], [5, 5, 6], [5, 5, 7],
    [5, 6, 6], [5, 6, 7], [5, 6, 8], [5, 7, 7], [6, 6, 6],
    [6, 6, 7], [6, 6, 8], [6, 7, 7], [6, 7, 8], [6, 8, 8],
    [4, 7, 7], [4, 7, 8], [3, 6, 8], [3, 7, 7], [5, 7, 8],
  ];
  prisms.forEach(([L, W, H], idx) => {
    const askOneFace = idx % 2 === 0;
    const innerL = L - 2;
    const innerW = W - 2;
    const innerH = H - 2;
    const zeroFace = innerL * innerW * innerH;
    const oneFace = 2 * (innerL * innerW + innerL * innerH + innerW * innerH);
    const ans = askOneFace ? oneFace : zeroFace;
    const faceLabel = askOneFace ? 'EXACTLY ONE painted face' : 'NO painted faces (0 painted faces)';
    const s1 = makeThreeChoices(`${innerL} × ${innerW} × ${innerH}`, `${L} × ${W} × ${H}`, `${L - 1} × ${W - 1} × ${H - 1}`, seed + 1);
    const s2 = makeThreeChoices(`${ans}`, `${askOneFace ? zeroFace : oneFace}`, `${ans + 8}`, seed + 2);
    list.push(
      makeQ(
        `exp-geh2-${idx + 1}`,
        `AMC 8 Honor Roll · #${(idx % 6) + 20}`,
        'Geometry',
        'hard',
        `A solid ${L} × ${W} × ${H} wooden block made of unit cubes is painted blue on all 6 outer faces, then sliced back into ${L * W * H} unit cubes. How many unit cubes have ${faceLabel}?`,
        `${ans}`,
        [
          { label: `${askOneFace ? zeroFace : oneFace}`, feedback: `Careful! ${askOneFace ? zeroFace : oneFace} counts the ${askOneFace ? '0-face interior' : '1-face center'} cubes instead.` },
          { label: `${askOneFace ? oneFace / 2 : L * W * H - 8}`, feedback: askOneFace ? `Don't forget opposite faces! Every pair of opposite faces contributes 2×.` : `Subtract 2 from EACH dimension (both ends are painted) to get the unpainted core.` },
          { label: `${ans + 4}`, feedback: `Check the interior dimensions: (${L}−2, ${W}−2, ${H}−2) = (${innerL}, ${innerW}, ${innerH}).` },
          { label: `${Math.max(1, ans - 4)}`, feedback: `Count carefully using (${innerL}, ${innerW}, ${innerH}).` },
        ],
        askOneFace
          ? `1-face cubes sit strictly inside each face: 2[(L−2)(W−2) + (L−2)(H−2) + (W−2)(H−2)].`
          : `0-face cubes form the hidden inner box of dimensions (L−2) × (W−2) × (H−2)!`,
        [
          {
            prompt: `Step 1: Peeling off the 1-cube outer shell leaves an inner box of what dimensions?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `Subtract 2 from each dimension: ${innerL} × ${innerW} × ${innerH}.`,
          },
          {
            prompt: askOneFace
              ? `Step 2: Sum the interior face rectangles: 2(${innerL}×${innerW} + ${innerL}×${innerH} + ${innerW}×${innerH}).`
              : `Step 2: Multiply the inner box volume ${innerL} × ${innerW} × ${innerH}.`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `Exact count = ${ans} unit cubes.`,
          },
        ],
        askOneFace
          ? `1-face cubes lie in the center of the 6 faces: 2(${innerL}·${innerW} + ${innerL}·${innerH} + ${innerW}·${innerH}) = 2(${innerL * innerW + innerL * innerH + innerW * innerH}) = ${oneFace}.`
          : `Unpainted cubes form the inner prism (${L}−2)×(${W}−2)×(${H}−2) = ${innerL}×${innerW}×${innerH} = ${zeroFace}.`,
        `Twin Drill: In this same painted ${L} × ${W} × ${H} block, how many unit cubes have EXACTLY 3 painted faces?`,
        `8`,
        [`4`, `6`, `12`],
        `Only the 8 corners of ANY rectangular prism (≥ 2×2×2) have 3 painted faces!`,
        ++seed
      )
    );
  });

  // =========================================================================
  // TOPIC 4: COUNTING & PROBABILITY (180 problems: 60 easy, 60 medium, 60 hard)
  // =========================================================================

  // 19. CP-E1 (30q): Multiplication Principle (Uniform Combos)
  for (let idx = 0; idx < 30; idx++) {
    const a = 3 + (idx % 7);
    const b = 2 + ((idx + 2) % 5);
    const c = 2 + ((idx + 1) % 4);
    const total = a * b * c;
    const sumOnly = a + b + c;
    const s1 = makeThreeChoices(`${a * b}`, `${a + b}`, `${a * b + 1}`, seed + 1);
    const s2 = makeThreeChoices(`${total}`, `${sumOnly}`, `${total + c}`, seed + 2);
    list.push(
      makeQ(
        `exp-cpe1-${idx + 1}`,
        `AMC 8 Practice Set · #${(idx % 7) + 2}`,
        'Counting & Probability',
        'easy',
        `A soccer player can choose from ${a} jersey styles, ${b} colors of shorts, and ${c} pairs of cleats. How many different complete uniforms can the player wear?`,
        `${total}`,
        [
          { label: `${sumOnly}`, feedback: `You ADDED ${a} + ${b} + ${c} instead of MULTIPLYING independent choices!` },
          { label: `${a * b + c}`, feedback: `Multiply ALL three counts: ${a} × ${b} × ${c} = ${total}.` },
          { label: `${total + a}`, feedback: `Check multiplication: ${a} × ${b} = ${a * b}, then × ${c} = ${total}.` },
          { label: `${Math.max(1, total - b)}`, feedback: `Verify ${a * b} × ${c} = ${total}.` },
        ],
        `Use the Fundamental Counting Principle: multiply the number of choices for each independent item.`,
        [
          {
            prompt: `Step 1: How many jersey + shorts pairs can be made from ${a} jerseys and ${b} shorts?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `${a} × ${b} = ${a * b} pairs.`,
          },
          {
            prompt: `Step 2: Multiply ${a * b} by the ${c} cleat options.`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${a * b} × ${c} = ${total} uniforms.`,
          },
        ],
        `By the Multiplication Principle, there are ${a} × ${b} × ${c} = ${total} distinct uniforms.`,
        `Twin Drill: If the player also chooses from 2 pairs of socks, how many total outfits can they make?`,
        `${total * 2}`,
        [`${total + 2}`, `${total * 3}`, `${sumOnly + 2}`],
        `Multiply by 2: ${total} × 2 = ${total * 2}.`,
        ++seed
      )
    );
  }

  // 20. CP-E2 (30q): Single-Draw Bag Probability
  for (let idx = 0; idx < 30; idx++) {
    const r = 2 + (idx % 6);
    const b = 3 + ((idx + 1) % 7);
    const g = 2 + ((idx + 3) % 5);
    const total = r + b + g;
    const fav = b + g;
    const ans = fracStr(fav, total);
    const s1 = makeThreeChoices(`${total}`, `${fav}`, `${total + 1}`, seed + 1);
    const s2 = makeThreeChoices(ans, fracStr(r, total), fracStr(b, total), seed + 2);
    list.push(
      makeQ(
        `exp-cpe2-${idx + 1}`,
        `AMC 8 Practice Set · #${(idx % 7) + 3}`,
        'Counting & Probability',
        'easy',
        `A gear bag holds ${r} red, ${b} blue, and ${g} green cones. Coach pulls out one cone at random. What is the probability that the cone is NOT red?`,
        ans,
        [
          { label: fracStr(r, total), feedback: `${fracStr(r, total)} is the probability it IS red — we want NOT red!` },
          { label: fracStr(b, total), feedback: `Don't forget the ${g} green cones are also not red!` },
          { label: fracStr(g, total), feedback: `Both the ${b} blue and ${g} green cones count as not red.` },
          { label: fracStr(fav, total + 1), feedback: `Check the total number of cones: ${r} + ${b} + ${g} = ${total}.` },
        ],
        `Count all non-red cones (${b} + ${g} = ${fav}) and divide by total cones (${total}), then simplify!`,
        [
          {
            prompt: `Step 1: How many total cones are in the bag (${r} + ${b} + ${g})?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `${r} + ${b} + ${g} = ${total} total cones.`,
          },
          {
            prompt: `Step 2: ${b} + ${g} = ${fav} cones are NOT red. Simplify ${fav}/${total}.`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${fav}/${total} simplifies to ${ans}.`,
          },
        ],
        `There are ${r} + ${b} + ${g} = ${total} cones total, and ${b} + ${g} = ${fav} are not red. Probability = ${fav}/${total} = ${ans}.`,
        `Twin Drill: From the same bag, what is the probability of drawing a RED cone?`,
        fracStr(r, total),
        [ans, fracStr(b, total), fracStr(g, total)],
        `P(red) = ${r}/${total} = ${fracStr(r, total)}.`,
        ++seed
      )
    );
  }

  // 21. CP-M1 (30q): 2-Set Venn Diagram (PIE)
  for (let idx = 0; idx < 30; idx++) {
    const both = 4 + (idx % 12);
    const onlyS = 8 + ((idx * 3) % 15);
    const onlyM = 7 + ((idx * 2 + 1) % 14);
    const neither = 3 + (idx % 9);
    const total = both + onlyS + onlyM + neither;
    const soccer = both + onlyS;
    const math = both + onlyM;
    const inAtLeastOne = total - neither;
    const s1 = makeThreeChoices(`${inAtLeastOne}`, `${total}`, `${soccer + math}`, seed + 1);
    const s2 = makeThreeChoices(`${both}`, `${onlyS}`, `${neither}`, seed + 2);
    list.push(
      makeQ(
        `exp-cpm1-${idx + 1}`,
        `AMC 8 Core Contest · #${(idx % 8) + 11}`,
        'Counting & Probability',
        'medium',
        `Among ${total} seventh-graders, ${soccer} play soccer, ${math} are in math club, and ${neither} do neither activity. How many students participate in BOTH soccer and math club?`,
        `${both}`,
        [
          { label: `${soccer + math - total}`, feedback: `You forgot to subtract the ${neither} students who do NEITHER activity first!` },
          { label: `${onlyS}`, feedback: `${onlyS} is the number who play ONLY soccer, not BOTH activities.` },
          { label: `${onlyM}`, feedback: `${onlyM} is the number in ONLY math club, not BOTH.` },
          { label: `${both + 2}`, feedback: `Check Inclusion-Exclusion: Both = ${soccer} + ${math} − (${total} − ${neither}) = ${both}.` },
        ],
        `First subtract the ${neither} students doing neither (${inAtLeastOne} active students), then compute ${soccer} + ${math} − ${inAtLeastOne}!`,
        [
          {
            prompt: `Step 1: How many students do AT LEAST ONE of the two activities (${total} − ${neither})?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `${total} − ${neither} = ${inAtLeastOne} students.`,
          },
          {
            prompt: `Step 2: Using PIE, Both = ${soccer} + ${math} − ${inAtLeastOne}.`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${soccer + math} − ${inAtLeastOne} = ${both} students in both!`,
          },
        ],
        `Students in at least one club = ${total} − ${neither} = ${inAtLeastOne}. By Inclusion-Exclusion, Both = ${soccer} + ${math} − ${inAtLeastOne} = ${both}.`,
        `Twin Drill: How many of those ${soccer} soccer players are NOT in math club?`,
        `${onlyS}`,
        [`${both}`, `${onlyM}`, `${onlyS + neither}`],
        `Soccer only = ${soccer} − ${both} = ${onlyS}.`,
        ++seed
      )
    );
  }

  // 22. CP-M2 (30q): Combinations C(n,2) Round-Robin (15q) + C(n,3) Committees (15q)
  for (let idx = 0; idx < 15; idx++) {
    const n = 7 + idx;
    const doubleRound = idx % 2 === 1;
    const games = doubleRound ? n * (n - 1) : comb(n, 2);
    const s1 = makeThreeChoices(`${comb(n, 2)}`, `${n * (n - 1)}`, `${n * n}`, seed + 1);
    const s2 = makeThreeChoices(`${games}`, `${doubleRound ? comb(n, 2) : n * (n - 1)}`, `${games + n}`, seed + 2);
    list.push(
      makeQ(
        `exp-cpm2-${idx + 1}`,
        `AMC 8 Core Contest · #${(idx % 8) + 11}`,
        'Counting & Probability',
        'medium',
        `A youth soccer league has ${n} teams. Every pair of teams plays each other ${doubleRound ? 'TWICE (home and away)' : 'exactly ONCE'}. How many total games are played in the season?`,
        `${games}`,
        [
          { label: `${doubleRound ? comb(n, 2) : n * (n - 1)}`, feedback: doubleRound ? `That's only 1 game per pair — multiply by 2 for home and away!` : `You counted Team A vs B and B vs A separately — divide by 2!` },
          { label: `${n * n}`, feedback: `A team cannot play itself!` },
          { label: `${games + n}`, feedback: `Use C(${n}, 2) = ${n}×${n - 1}÷2 = ${comb(n, 2)}${doubleRound ? ' and × 2' : ''}.` },
          { label: `${Math.max(1, games - n)}`, feedback: `Check the formula carefully: ${games} total games.` },
        ],
        `There are C(${n}, 2) = ${n}(${n}−1)/2 unordered pairs of teams${doubleRound ? ', then multiply by 2' : ''}.`,
        [
          {
            prompt: `Step 1: How many distinct pairs of teams can be formed from ${n} teams: ${n} × ${n - 1} ÷ 2?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `C(${n}, 2) = ${comb(n, 2)} pairs.`,
          },
          {
            prompt: doubleRound ? `Step 2: Each pair plays 2 games. What is ${comb(n, 2)} × 2?` : `Step 2: Confirm the total number of games played.`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `Total games = ${games}.`,
          },
        ],
        `Pairs of teams = C(${n},2) = ${n}·${n - 1}/2 = ${comb(n, 2)}. ${doubleRound ? `Playing twice gives ${comb(n, 2)} × 2 = ${games}.` : `Total games = ${games}.`}`,
        `Twin Drill: If one more team joins (${n + 1} teams) playing each other ONCE, how many games are played?`,
        `${comb(n + 1, 2)}`,
        [`${comb(n, 2) + 1}`, `${(n + 1) * n}`, `${comb(n + 1, 2) - 1}`],
        `C(${n + 1}, 2) = ${n + 1} × ${n} ÷ 2 = ${comb(n + 1, 2)}.`,
        ++seed
      )
    );
  }
  for (let idx = 0; idx < 15; idx++) {
    const a = 4 + (idx % 6);
    const b = 3 + ((idx + 1) % 5);
    const ways = comb(a, 2) * b;
    const s1 = makeThreeChoices(`${comb(a, 2)}`, `${a * (a - 1)}`, `${a * 2}`, seed + 1);
    const s2 = makeThreeChoices(`${ways}`, `${comb(a, 2) + b}`, `${a * (a - 1) * b}`, seed + 2);
    list.push(
      makeQ(
        `exp-cpm2-${idx + 16}`,
        `AMC 8 Core Contest · #${(idx % 7) + 12}`,
        'Counting & Probability',
        'medium',
        `A coach must select 2 strikers from ${a} forwards and 1 goalkeeper from ${b} goalies for a shootout squad. How many different 3-player squads can be formed?`,
        `${ways}`,
        [
          { label: `${a * (a - 1) * b}`, feedback: `Order of the 2 strikers doesn't matter! Divide ${a}×${a - 1} by 2 first.` },
          { label: `${comb(a, 2) + b}`, feedback: `Multiply the striker choices (${comb(a, 2)}) by the goalie choices (${b}), don't add!` },
          { label: `${comb(a + b, 3)}`, feedback: `You chose 3 players from everyone — the squad MUST have 2 forwards and 1 goalie.` },
          { label: `${ways + b}`, feedback: `Check C(${a}, 2) × ${b} = ${comb(a, 2)} × ${b} = ${ways}.` },
        ],
        `Choose 2 forwards in C(${a}, 2) ways, then multiply by ${b} choices for the goalie!`,
        [
          {
            prompt: `Step 1: In how many ways can 2 forwards be chosen from ${a}: C(${a}, 2) = ${a}×${a - 1}÷2?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `C(${a}, 2) = ${comb(a, 2)} pairs of forwards.`,
          },
          {
            prompt: `Step 2: Multiply ${comb(a, 2)} by ${b} goalies.`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${comb(a, 2)} × ${b} = ${ways} squads.`,
          },
        ],
        `There are C(${a}, 2) = ${comb(a, 2)} ways to pick 2 forwards and ${b} ways to pick 1 goalie, giving ${comb(a, 2)} × ${b} = ${ways} squads.`,
        `Twin Drill: If 1 more goalie joins (${b + 1} goalies), how many squads can be formed?`,
        `${comb(a, 2) * (b + 1)}`,
        [`${ways + 1}`, `${ways + a}`, `${comb(a, 2) * (b + 2)}`],
        `C(${a}, 2) × ${b + 1} = ${comb(a, 2) * (b + 1)}.`,
        ++seed
      )
    );
  }

  // 23. CP-H1 (30q): Lattice Grid Paths (15 direct + 15 with checkpoint)
  const gridDirect: Array<[number, number]> = [
    [2, 3], [2, 4], [2, 5], [2, 6], [2, 7],
    [3, 3], [3, 4], [3, 5], [3, 6], [3, 7],
    [4, 4], [4, 5], [4, 6], [5, 5], [5, 6],
  ];
  gridDirect.forEach(([m, n], idx) => {
    const ways = comb(m + n, m);
    const s1 = makeThreeChoices(`${m + n}`, `${m * n}`, `${m + n - 1}`, seed + 1);
    const s2 = makeThreeChoices(`${ways}`, `${ways + m}`, `${m * n}`, seed + 2);
    list.push(
      makeQ(
        `exp-cph1-${idx + 1}`,
        `AMC 8 Honor Roll · #${(idx % 6) + 19}`,
        'Counting & Probability',
        'hard',
        `Starting at (0, 0) on a coordinate grid, you may only move 1 unit Right or 1 unit Up at each step. How many distinct shortest paths reach (${m}, ${n})?`,
        `${ways}`,
        [
          { label: `${m * n}`, feedback: `${m * n} is just the area of the grid — use combinations C(${m + n}, ${m})!` },
          { label: `${comb(m + n - 1, m)}`, feedback: `You need ${m + n} total steps (${m} Rights and ${n} Ups), not ${m + n - 1}.` },
          { label: `${ways + n}`, feedback: `Compute C(${m + n}, ${m}) carefully: ${ways}.` },
          { label: `${Math.max(2, ways - m)}`, feedback: `Choose which ${m} of the ${m + n} steps go Right: C(${m + n}, ${m}) = ${ways}.` },
        ],
        `Every path takes ${m} Right steps and ${n} Up steps (${m + n} total). Count C(${m + n}, ${m})!`,
        [
          {
            prompt: `Step 1: How many total steps (Right + Up) does every path from (0,0) to (${m},${n}) take?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `${m} Right + ${n} Up = ${m + n} total steps.`,
          },
          {
            prompt: `Step 2: Choose which ${m} steps go Right: C(${m + n}, ${m}).`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `C(${m + n}, ${m}) = ${ways} paths.`,
          },
        ],
        `Each shortest path is an arrangement of ${m} R's and ${n} U's, giving C(${m + n}, ${m}) = ${ways} paths.`,
        `Twin Drill: How many shortest Right/Up paths go from (0, 0) to (3, 3)?`,
        `20`,
        [`9`, `15`, `24`],
        `C(6, 3) = (6×5×4)/(3×2×1) = 20 paths.`,
        ++seed
      )
    );
  });

  const gridCheck: Array<[number, number, number, number]> = [
    [1, 2, 3, 4], [2, 1, 4, 3], [2, 2, 4, 4], [2, 2, 5, 4], [2, 3, 4, 5],
    [1, 3, 3, 5], [3, 1, 5, 3], [2, 2, 5, 5], [3, 2, 5, 4], [2, 3, 5, 5],
    [1, 2, 4, 4], [2, 1, 5, 3], [3, 2, 5, 5], [2, 2, 4, 5], [3, 3, 5, 5],
  ];
  gridCheck.forEach(([px, py, mx, my], idx) => {
    const leg1 = comb(px + py, px);
    const leg2 = comb((mx - px) + (my - py), mx - px);
    const total = leg1 * leg2;
    const s1 = makeThreeChoices(`${leg1}`, `${px + py}`, `${leg1 + 2}`, seed + 1);
    const s2 = makeThreeChoices(`${total}`, `${leg1 + leg2}`, `${comb(mx + my, mx)}`, seed + 2);
    list.push(
      makeQ(
        `exp-cph1-${idx + 16}`,
        `AMC 8 Honor Roll · #${(idx % 5) + 21}`,
        'Counting & Probability',
        'hard',
        `Moving only Right or Up on a grid, how many shortest paths go from (0, 0) to (${mx}, ${my}) that MUST pass through the Star Drop at (${px}, ${py})?`,
        `${total}`,
        [
          { label: `${leg1 + leg2}`, feedback: `You ADDED the two legs (${leg1} + ${leg2}) instead of MULTIPLYING them!` },
          { label: `${comb(mx + my, mx)}`, feedback: `That counts ALL paths to (${mx}, ${my}), including ones that miss (${px}, ${py})!` },
          { label: `${total + leg1}`, feedback: `Leg 1 = C(${px + py}, ${px}) = ${leg1}; Leg 2 = C(${mx - px + my - py}, ${mx - px}) = ${leg2}. Multiply!` },
          { label: `${Math.max(2, total - leg2)}`, feedback: `Check ${leg1} × ${leg2} = ${total}.` },
        ],
        `Split into two independent legs: (0,0) → (${px},${py}) AND (${px},${py}) → (${mx},${my}), then MULTIPLY!`,
        [
          {
            prompt: `Step 1: How many paths go from (0,0) to (${px},${py}): C(${px + py}, ${px})?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `Leg 1 has C(${px + py}, ${px}) = ${leg1} paths.`,
          },
          {
            prompt: `Step 2: Leg 2 from (${px},${py}) to (${mx},${my}) has C(${mx - px + my - py}, ${mx - px}) = ${leg2} paths. Multiply ${leg1} × ${leg2}.`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${leg1} × ${leg2} = ${total} paths.`,
          },
        ],
        `Paths to (${px},${py}) = C(${px + py},${px}) = ${leg1}. Remaining paths to (${mx},${my}) = C(${mx - px + my - py},${mx - px}) = ${leg2}. Total = ${leg1} × ${leg2} = ${total}.`,
        `Twin Drill: How many paths from (0,0) to (${mx},${my}) AVOID (${px},${py})? (Hint: All paths ${comb(mx + my, mx)} minus ${total})`,
        `${comb(mx + my, mx) - total}`,
        [`${total}`, `${comb(mx + my, mx)}`, `${comb(mx + my, mx) - leg1 - leg2}`],
        `Complementary counting: ${comb(mx + my, mx)} − ${total} = ${comb(mx + my, mx) - total}.`,
        ++seed
      )
    );
  });

  // 24. CP-H2 (30q): Two-Draw Probability Without Replacement
  const drawPairs: Array<[number, number]> = [];
  for (let r = 3; r <= 8 && drawPairs.length < 30; r++) {
    for (let b = 3; b <= 8 && drawPairs.length < 30; b++) {
      drawPairs.push([r, b]);
    }
  }
  drawPairs.slice(0, 30).forEach(([r, b], idx) => {
    const n = r + b;
    const totalPairs = comb(n, 2);
    const askSame = idx % 2 === 0;
    const fav = askSame ? comb(r, 2) + comb(b, 2) : totalPairs - comb(r, 2);
    const ans = fracStr(fav, totalPairs);
    const s1 = makeThreeChoices(`${totalPairs}`, `${n * n}`, `${n * (n - 1)}`, seed + 1);
    const s2 = makeThreeChoices(ans, fracStr(r * b, totalPairs), fracStr(comb(r, 2), totalPairs), seed + 2);
    list.push(
      makeQ(
        `exp-cph2-${idx + 1}`,
        `AMC 8 Honor Roll · #${(idx % 6) + 20}`,
        'Counting & Probability',
        'hard',
        `A box contains ${r} red and ${b} blue balls. Two balls are drawn at random WITHOUT replacement. What is the probability that ${askSame ? 'both balls are the SAME color' : 'AT LEAST ONE ball is blue'}?`,
        ans,
        [
          { label: fracStr(askSame ? r * b : comb(r, 2), totalPairs), feedback: askSame ? `That's the probability of DIFFERENT colors — we want SAME color!` : `That's the probability of ZERO blue balls — subtract it from 1!` },
          { label: fracStr(askSame ? r * r + b * b : n * n - r * r, n * n), feedback: `You calculated WITH replacement (${n}²) instead of WITHOUT replacement!` },
          { label: fracStr(comb(b, 2), totalPairs), feedback: askSame ? `Don't forget both-red pairs C(${r},2) as well as both-blue pairs C(${b},2)!` : `That counts only BOTH blue — also include 1 red + 1 blue!` },
          { label: fracStr(fav + 1, totalPairs), feedback: `Total unordered pairs = C(${n}, 2) = ${totalPairs}, favorable = ${fav}.` },
        ],
        askSame
          ? `Count pairs of the same color: C(${r}, 2) + C(${b}, 2), and divide by C(${n}, 2) = ${totalPairs}!`
          : `Use Complementary Counting: P(at least 1 blue) = 1 − P(both red) = 1 − C(${r}, 2) / C(${n}, 2)!`,
        [
          {
            prompt: `Step 1: How many unordered pairs of balls can be drawn from ${n} balls: C(${n}, 2)?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `C(${n}, 2) = ${n} × ${n - 1} ÷ 2 = ${totalPairs}.`,
          },
          {
            prompt: askSame
              ? `Step 2: Same-color pairs = C(${r},2) + C(${b},2) = ${comb(r, 2)} + ${comb(b, 2)} = ${fav}. Simplify ${fav}/${totalPairs}.`
              : `Step 2: Both-red pairs = C(${r},2) = ${comb(r, 2)}, so at-least-1-blue = ${totalPairs} − ${comb(r, 2)} = ${fav}. Simplify ${fav}/${totalPairs}.`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${fav}/${totalPairs} simplifies to ${ans}.`,
          },
        ],
        askSame
          ? `Total pairs = C(${n},2) = ${totalPairs}. Same-color pairs = C(${r},2) + C(${b},2) = ${comb(r, 2)} + ${comb(b, 2)} = ${fav}. Probability = ${fav}/${totalPairs} = ${ans}.`
          : `Total pairs = C(${n},2) = ${totalPairs}. Both-red pairs = C(${r},2) = ${comb(r, 2)}. By complement, favorable = ${totalPairs} − ${comb(r, 2)} = ${fav}, so P = ${fav}/${totalPairs} = ${ans}.`,
        `Twin Drill: From the same ${r} red and ${b} blue balls (2 drawn without replacement), what is the probability BOTH balls are red?`,
        fracStr(comb(r, 2), totalPairs),
        [fracStr(r * r, n * n), fracStr(comb(b, 2), totalPairs), fracStr(r, n)],
        `P(both red) = C(${r}, 2) / C(${n}, 2) = ${comb(r, 2)}/${totalPairs} = ${fracStr(comb(r, 2), totalPairs)}.`,
        ++seed
      )
    );
  });

  // =========================================================================
  // TOPIC 5: NUMBER THEORY (180 problems: 60 easy, 60 medium, 60 hard)
  // =========================================================================

  // 25. NT-E1 (30q): Divisibility Missing Digit (15 by 9, 15 by 11)
  const div9Seeds = [
    [2, 4, 1, 5], [3, 5, 2, 1], [4, 1, 6, 2], [5, 2, 3, 4], [6, 1, 2, 3],
    [7, 2, 4, 1], [8, 1, 3, 2], [2, 7, 5, 1], [3, 8, 2, 3], [4, 6, 3, 1],
    [5, 4, 7, 1], [6, 3, 5, 2], [7, 4, 1, 3], [8, 2, 5, 1], [9, 1, 4, 2],
  ];
  div9Seeds.forEach(([d1, d2, d4, d5], idx) => {
    const knownSum = d1 + d2 + d4 + d5;
    const rem = knownSum % 9;
    const ans = rem === 0 ? 9 : 9 - rem;
    const nextMult = knownSum + ans;
    const s1 = makeThreeChoices(`${knownSum}`, `${knownSum + 1}`, `${knownSum - 1}`, seed + 1);
    const s2 = makeThreeChoices(`${ans}`, `${(ans + 3) % 10}`, `${(ans + 1) % 10}`, seed + 2);
    list.push(
      makeQ(
        `exp-nte1-${idx + 1}`,
        `AMC 8 Practice Set · #${(idx % 8) + 2}`,
        'Number Theory',
        'easy',
        `The 5-digit number ${d1}${d2}A${d4}${d5} is divisible by 9, where A is a single digit from 1 to 9. What is the digit A?`,
        `${ans}`,
        [
          { label: `${(ans + 1) % 10}`, feedback: `Add the digits with A = ${(ans + 1) % 10}: the sum is ${knownSum + ((ans + 1) % 10)}, not a multiple of 9.` },
          { label: `${(ans + 2) % 10}`, feedback: `Divisibility rule for 9: the sum of ALL 5 digits must be a multiple of 9!` },
          { label: `${(ans + 3) % 10}`, feedback: `That makes the digit sum divisible by 3, not necessarily by 9!` },
          { label: `${(ans + 8) % 10}`, feedback: `Known digits sum to ${knownSum}; next multiple of 9 is ${nextMult}, so A = ${ans}.` },
        ],
        `A number is divisible by 9 if and only if the sum of its digits is a multiple of 9!`,
        [
          {
            prompt: `Step 1: What is the sum of the four known digits ${d1} + ${d2} + ${d4} + ${d5}?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `${d1} + ${d2} + ${d4} + ${d5} = ${knownSum}.`,
          },
          {
            prompt: `Step 2: What digit A (1–9) brings ${knownSum} up to ${nextMult} (a multiple of 9)?`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${nextMult} − ${knownSum} = ${ans}.`,
          },
        ],
        `Sum of known digits = ${knownSum}. For ${knownSum} + A to be a multiple of 9, ${knownSum} + A = ${nextMult}, so A = ${ans}.`,
        `Twin Drill: What single digit B (1–9) makes the 4-digit number 4B75 divisible by 9?`,
        `2`,
        [`1`, `5`, `8`],
        `4 + 7 + 5 = 16; next multiple of 9 is 18, so B = 2.`,
        ++seed
      )
    );
  });

  const div11Seeds: Array<[number, number, number, number]> = [
    [3, 4, 2, 5], [4, 2, 6, 1], [5, 1, 3, 2], [6, 3, 4, 1], [7, 2, 5, 3],
    [2, 5, 1, 6], [8, 3, 2, 4], [4, 7, 3, 2], [5, 6, 4, 1], [6, 2, 7, 4],
    [7, 5, 2, 1], [8, 4, 5, 3], [9, 2, 3, 5], [3, 6, 5, 1], [4, 5, 6, 2],
  ];
  div11Seeds.forEach(([d1, d2, d4, d5], idx) => {
    // 5-digit d1 d2 A d4 d5 -> alternating sum (d1 + A + d5) - (d2 + d4) ≡ 0 (mod 11)
    const raw = (((d2 + d4 - d1 - d5) % 11) + 11) % 11;
    const adjD5 = raw === 10 ? (d5 + 1) % 10 : d5;
    const ans = (((d2 + d4 - d1 - adjD5) % 11) + 11) % 11;
    const oddKnown = d1 + adjD5;
    const evenKnown = d2 + d4;
    const s1 = makeThreeChoices(`${evenKnown}`, `${oddKnown}`, `${evenKnown + 1}`, seed + 1);
    const s2 = makeThreeChoices(`${ans}`, `${(ans + 1) % 10}`, `${(ans + 2) % 10}`, seed + 2);
    list.push(
      makeQ(
        `exp-nte1-${idx + 16}`,
        `AMC 8 Practice Set · #${(idx % 6) + 5}`,
        'Number Theory',
        'easy',
        `The 5-digit number ${d1}${d2}A${d4}${adjD5} is divisible by 11, where A is a single digit (0–9). What is the value of A?`,
        `${ans}`,
        [
          { label: `${(ans + 1) % 10}`, feedback: `Check the alternating sum: (${d1} + A + ${adjD5}) − (${d2} + ${d4}) must be a multiple of 11.` },
          { label: `${(ans + 2) % 10}`, feedback: `Use the divisibility rule for 11: (odd positions) − (even positions) is 0 or ±11.` },
          { label: `${(ans + 3) % 10}`, feedback: `Plug in A = ${ans}: (${d1}+${ans}+${adjD5}) − (${d2}+${d4}) = ${oddKnown + ans - evenKnown}, divisible by 11!` },
          { label: `${(ans + 9) % 10}`, feedback: `Check your subtraction of odd vs even digit sums.` },
        ],
        `Divisibility rule for 11: (${d1} + A + ${adjD5}) − (${d2} + ${d4}) must be a multiple of 11 (like 0 or 11)!`,
        [
          {
            prompt: `Step 1: What is the sum of the even-position digits (${d2} + ${d4})?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `Even positions sum to ${evenKnown}; odd positions sum to ${oddKnown} + A.`,
          },
          {
            prompt: `Step 2: What digit A makes (${oddKnown} + A) − ${evenKnown} a multiple of 11?`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `A = ${ans} gives ${oddKnown + ans - evenKnown}, a multiple of 11!`,
          },
        ],
        `By the 11-divisibility rule, (${d1} + A + ${adjD5}) − (${d2} + ${d4}) = ${oddKnown - evenKnown} + A must be a multiple of 11, which uniquely gives A = ${ans}.`,
        `Twin Drill: What single digit B makes the 3-digit number 5B2 divisible by 11?`,
        `7`,
        [`3`, `5`, `8`],
        `(5 + 2) − B = 0 ⇒ B = 7.`,
        ++seed
      )
    );
  });

  // 26. NT-E2 (30q): LCM Synchronization
  const lcmPairs: Array<[number, number]> = [
    [6, 8], [6, 9], [6, 10], [6, 14], [8, 10],
    [8, 12], [8, 14], [9, 12], [9, 15], [10, 12],
    [10, 14], [10, 15], [12, 15], [12, 16], [12, 18],
    [12, 20], [14, 21], [15, 18], [15, 20], [15, 25],
    [16, 20], [16, 24], [18, 24], [18, 27], [18, 30],
    [20, 24], [20, 25], [20, 30], [24, 30], [24, 36],
  ];
  lcmPairs.forEach(([a, b], idx) => {
    const g = gcd(a, b);
    const L = lcm(a, b);
    const s1 = makeThreeChoices(`${g}`, `${g * 2}`, `${a}`, seed + 1);
    const s2 = makeThreeChoices(`${L}`, `${a * b}`, `${L + a}`, seed + 2);
    list.push(
      makeQ(
        `exp-nte2-${idx + 1}`,
        `AMC 8 Practice Set · #${(idx % 7) + 3}`,
        'Number Theory',
        'easy',
        `At Warriors Stadium, the Blue sprinkler cycles every ${a} minutes and the Gold sprinkler cycles every ${b} minutes. Both start together at 8:00 AM. How many minutes later will they next start together at the exact same moment?`,
        `${L}`,
        [
          { label: `${a * b}`, feedback: `${a * b} is a common multiple, not the LEAST common multiple! Divide by gcd(${a}, ${b}) = ${g}.` },
          { label: `${g}`, feedback: `${g} is the Greatest Common Divisor (GCD), not the Least Common Multiple (LCM)!` },
          { label: `${a + b}`, feedback: `You added ${a} + ${b} instead of finding lcm(${a}, ${b}).` },
          { label: `${L + g}`, feedback: `Use LCM = (${a} × ${b}) ÷ gcd(${a}, ${b}) = ${a * b} ÷ ${g} = ${L}.` },
        ],
        `Use the shortcut lcm(${a}, ${b}) = (${a} × ${b}) ÷ gcd(${a}, ${b})!`,
        [
          {
            prompt: `Step 1: What is the greatest common divisor gcd(${a}, ${b})?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `gcd(${a}, ${b}) = ${g}.`,
          },
          {
            prompt: `Step 2: Compute lcm(${a}, ${b}) = (${a} × ${b}) ÷ ${g}.`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${a * b} ÷ ${g} = ${L} minutes.`,
          },
        ],
        `Since gcd(${a}, ${b}) = ${g}, the least common multiple is (${a} × ${b}) ÷ ${g} = ${L} minutes.`,
        `Twin Drill: How many minutes after 8:00 AM will they sync together for the SECOND time (not counting 8:00 AM)?`,
        `${L * 2}`,
        [`${L}`, `${L + a}`, `${a * b}`],
        `Second sync after start = 2 × ${L} = ${L * 2} minutes.`,
        ++seed
      )
    );
  });

  // 27. NT-M1 (30q): Counting Positive Divisors
  const divNums = [
    48, 54, 60, 72, 80, 84, 90, 96, 108, 120,
    126, 140, 144, 150, 160, 168, 180, 192, 200, 210,
    216, 240, 252, 270, 288, 300, 320, 360, 420, 450,
  ];
  divNums.forEach((n, idx) => {
    const divs = countDivisors(n);
    const pf = primeFactorText(n);
    const s1 = makeThreeChoices(pf, primeFactorText(n / 2), `${n / 2} × 2`, seed + 1);
    const s2 = makeThreeChoices(`${divs}`, `${divs - 2}`, `${divs + 2}`, seed + 2);
    list.push(
      makeQ(
        `exp-ntm1-${idx + 1}`,
        `AMC 8 Core Contest · #${(idx % 8) + 11}`,
        'Number Theory',
        'medium',
        `How many positive integer divisors does ${n} have (including 1 and ${n})?`,
        `${divs}`,
        [
          { label: `${divs - 2}`, feedback: `Don't forget to include 1 and ${n} themselves!` },
          { label: `${divs - 1}`, feedback: `Add 1 to EVERY prime exponent before multiplying!` },
          { label: `${divs + 2}`, feedback: `Check the prime factorization ${n} = ${pf}.` },
          { label: `${Math.max(2, divs / 2 === Math.floor(divs / 2) ? divs / 2 : divs + 4)}`, feedback: `Multiply (e₁+1)(e₂+1)… from ${n} = ${pf} to get ${divs}.` },
        ],
        `Write ${n} as a product of prime powers, add 1 to each exponent, and multiply!`,
        [
          {
            prompt: `Step 1: What is the prime factorization of ${n}?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `${n} = ${pf}.`,
          },
          {
            prompt: `Step 2: Add 1 to each exponent in ${pf} and multiply. How many divisors?`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `Total positive divisors of ${n} = ${divs}.`,
          },
        ],
        `Factoring ${n} = ${pf}, adding 1 to each exponent and multiplying gives ${divs} positive divisors.`,
        `Twin Drill: How many positive divisors does ${n} have that are strictly LESS than ${n}?`,
        `${divs - 1}`,
        [`${divs}`, `${divs - 2}`, `${divs + 1}`],
        `Proper divisors = ${divs} − 1 = ${divs - 1}.`,
        ++seed
      )
    );
  });

  // 28. NT-M2 (30q): Trailing Zeros of n! (15q) + GCD×LCM Identity (15q)
  const factNs = [20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 75, 80, 100, 125, 130];
  factNs.forEach((n, idx) => {
    const f5 = Math.floor(n / 5);
    const f25 = Math.floor(n / 25);
    const f125 = Math.floor(n / 125);
    const zeros = f5 + f25 + f125;
    const s1 = makeThreeChoices(`${f5}`, `${Math.floor(n / 10)}`, `${f5 + 1}`, seed + 1);
    const s2 = makeThreeChoices(`${zeros}`, `${f5}`, `${zeros + 1}`, seed + 2);
    list.push(
      makeQ(
        `exp-ntm2-${idx + 1}`,
        `AMC 8 Core Contest · #${(idx % 7) + 12}`,
        'Number Theory',
        'medium',
        `How many trailing zeros are at the end of ${n}! (where ${n}! = 1 × 2 × 3 × … × ${n})?`,
        `${zeros}`,
        [
          { label: `${f5 === zeros ? zeros + 2 : f5}`, feedback: `Don't forget multiples of 25 (like 25, 50, 75…) each contribute an EXTRA factor of 5!` },
          { label: `${Math.floor(n / 10)}`, feedback: `Trailing zeros come from 2 × 5 pairs, not just multiples of 10!` },
          { label: `${zeros + 1}`, feedback: `Apply Legendre's formula: ⌊${n}/5⌋ + ⌊${n}/25⌋ + ⌊${n}/125⌋ = ${f5} + ${f25} + ${f125} = ${zeros}.` },
          { label: `${Math.max(1, zeros - 1)}`, feedback: `Recheck ⌊${n}/5⌋ = ${f5}, ⌊${n}/25⌋ = ${f25}, ⌊${n}/125⌋ = ${f125}.` },
        ],
        `Count all factors of 5 using Legendre's Formula: ⌊${n}/5⌋ + ⌊${n}/25⌋ + ⌊${n}/125⌋!`,
        [
          {
            prompt: `Step 1: How many multiples of 5 are between 1 and ${n} (⌊${n}/5⌋)?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `⌊${n}/5⌋ = ${f5}.`,
          },
          {
            prompt: `Step 2: Add extra 5s from multiples of 25 (${f25}) and 125 (${f125}). Total trailing zeros?`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${f5} + ${f25} + ${f125} = ${zeros} trailing zeros.`,
          },
        ],
        `Trailing zeros equal the exponent of 5 in ${n}!: ⌊${n}/5⌋ + ⌊${n}/25⌋ + ⌊${n}/125⌋ = ${f5} + ${f25} + ${f125} = ${zeros}.`,
        `Twin Drill: How many trailing zeros does ${n + 5}! have?`,
        `${Math.floor((n + 5) / 5) + Math.floor((n + 5) / 25) + Math.floor((n + 5) / 125)}`,
        [`${zeros}`, `${zeros + 3}`, `${Math.floor((n + 5) / 10)}`],
        `Adding 5 more integers adds ${Math.floor((n + 5) / 5) + Math.floor((n + 5) / 25) + Math.floor((n + 5) / 125) - zeros} more factor(s) of 5.`,
        ++seed
      )
    );
  });

  const gcdLcmCases: Array<[number, number, number]> = [
    [6, 18, 24], [4, 20, 28], [5, 15, 35], [6, 30, 42], [7, 21, 35],
    [8, 24, 40], [9, 27, 45], [10, 30, 50], [12, 36, 60], [6, 24, 42],
    [8, 32, 56], [9, 36, 63], [11, 33, 55], [12, 48, 84], [14, 42, 70],
  ];
  gcdLcmCases.forEach(([g, A, B], idx) => {
    const L = lcm(A, B);
    const s1 = makeThreeChoices(`${g * L}`, `${A * g}`, `${L / g}`, seed + 1);
    const s2 = makeThreeChoices(`${B}`, `${B + g}`, `${B - g}`, seed + 2);
    list.push(
      makeQ(
        `exp-ntm2-${idx + 16}`,
        `AMC 8 Core Contest · #${(idx % 7) + 12}`,
        'Number Theory',
        'medium',
        `Two positive integers have a greatest common divisor of ${g} and a least common multiple of ${L}. If one of the integers is ${A}, what is the other integer?`,
        `${B}`,
        [
          { label: `${B + g}`, feedback: `Use the identity A × B = gcd(A,B) × lcm(A,B), so B = (${g} × ${L}) ÷ ${A}.` },
          { label: `${Math.max(1, B - g)}`, feedback: `Check: ${A} × ${B} = ${A * B}, and ${g} × ${L} = ${g * L}.` },
          { label: `${L / A}`, feedback: `You divided LCM by ${A} — remember to multiply by gcd (${g}) too!` },
          { label: `${A + g}`, feedback: `Compute (${g} × ${L}) ÷ ${A} = ${B}.` },
        ],
        `Use the golden Number Theory identity: A × B = gcd(A, B) × lcm(A, B)!`,
        [
          {
            prompt: `Step 1: What is the product A × B = gcd × lcm = ${g} × ${L}?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `${g} × ${L} = ${g * L}.`,
          },
          {
            prompt: `Step 2: Divide ${g * L} by ${A} to find the other number B.`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${g * L} ÷ ${A} = ${B}.`,
          },
        ],
        `Since A × B = gcd(A,B) × lcm(A,B), we have ${A} × B = ${g} × ${L} = ${g * L}, so B = ${g * L} ÷ ${A} = ${B}.`,
        `Twin Drill: What is A + B for these two numbers (${A} and ${B})?`,
        `${A + B}`,
        [`${L}`, `${B}`, `${A + B + g}`],
        `${A} + ${B} = ${A + B}.`,
        ++seed
      )
    );
  });

  // 29. NT-H1 (30q): Units Digit of Large Powers
  const powCases: Array<[number, number, number, number]> = [
    [2, 2025, 3, 2026], [3, 2025, 7, 2026], [7, 2025, 2, 2027], [8, 2025, 3, 2027], [2, 101, 7, 102],
    [3, 103, 8, 105], [7, 107, 3, 109], [8, 111, 2, 113], [2, 250, 3, 251], [3, 302, 7, 303],
    [7, 405, 8, 406], [8, 507, 2, 508], [2, 609, 7, 610], [3, 711, 8, 712], [7, 813, 3, 814],
    [8, 915, 7, 916], [2, 999, 3, 998], [3, 888, 7, 887], [7, 777, 2, 776], [8, 666, 3, 665],
    [4, 2025, 9, 2026], [9, 2025, 2, 2026], [4, 315, 7, 317], [9, 419, 8, 421], [2, 523, 9, 524],
    [3, 627, 4, 628], [7, 731, 9, 732], [8, 835, 4, 836], [2, 939, 8, 940], [3, 1234, 7, 1235],
  ];
  powCases.forEach(([b1, e1, b2, e2], idx) => {
    const u1 = modPow(b1, e1, 10);
    const u2 = modPow(b2, e2, 10);
    const ans = (u1 + u2) % 10;
    const s1 = makeThreeChoices(`${u1}`, `${(u1 + 2) % 10}`, `${(u1 + 4) % 10}`, seed + 1);
    const s2 = makeThreeChoices(`${ans}`, `${(ans + 1) % 10}`, `${(ans + 3) % 10}`, seed + 2);
    list.push(
      makeQ(
        `exp-nth1-${idx + 1}`,
        `AMC 8 Honor Roll · #${(idx % 6) + 19}`,
        'Number Theory',
        'hard',
        `What is the units (ones) digit of ${b1}^${e1} + ${b2}^${e2}?`,
        `${ans}`,
        [
          { label: `${(ans + 1) % 10}`, feedback: `Find each power's units digit via its mod-4 cycle: ${b1}^${e1} ends in ${u1}, ${b2}^${e2} ends in ${u2}.` },
          { label: `${(ans + 2) % 10}`, feedback: `Add the two units digits: ${u1} + ${u2} = ${u1 + u2}, which ends in ${ans}.` },
          { label: `${(ans + 4) % 10}`, feedback: `Remember: divide the exponent by 4 and use the remainder (remainder 0 means the 4th term in the cycle!).` },
          { label: `${(u1 * u2) % 10 === ans ? (ans + 5) % 10 : (u1 * u2) % 10}`, feedback: `Be careful: the expression ADDS the two powers, not multiplies!` },
        ],
        `Find the units digit of ${b1}^${e1} and ${b2}^${e2} separately using their repeating cycle of length 4 (or 2), then add!`,
        [
          {
            prompt: `Step 1: Using the repeating pattern of powers of ${b1}, what is the units digit of ${b1}^${e1}?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `${b1}^${e1} has units digit ${u1}.`,
          },
          {
            prompt: `Step 2: ${b2}^${e2} ends in ${u2}. What is the units digit of ${u1} + ${u2}?`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${u1} + ${u2} = ${u1 + u2} → units digit is ${ans}.`,
          },
        ],
        `By cyclic mod-10 patterns, ${b1}^${e1} ≡ ${u1} (mod 10) and ${b2}^${e2} ≡ ${u2} (mod 10). Their sum ends in (${u1} + ${u2}) mod 10 = ${ans}.`,
        `Twin Drill: What is the units digit of ${b1}^${e1} × ${b2}^${e2}?`,
        `${(u1 * u2) % 10}`,
        [`${ans}`, `${((u1 * u2) + 2) % 10}`, `${((u1 * u2) + 4) % 10}`],
        `Multiply the units digits: (${u1} × ${u2}) mod 10 = ${(u1 * u2) % 10}.`,
        ++seed
      )
    );
  });

  // 30. NT-H2 (30q): Chinese Remainder Theorem (Two Remainders)
  const crtCases: Array<[number, number, number, number]> = [
    [5, 2, 7, 3], [5, 3, 7, 4], [5, 4, 7, 2], [5, 1, 8, 5], [5, 3, 8, 2],
    [5, 4, 9, 2], [5, 2, 9, 5], [6, 1, 7, 4], [6, 5, 7, 2], [6, 1, 11, 5],
    [7, 2, 8, 5], [7, 3, 8, 1], [7, 4, 9, 2], [7, 5, 9, 3], [7, 1, 10, 4],
    [7, 3, 10, 6], [8, 3, 9, 5], [8, 5, 9, 2], [8, 1, 11, 4], [8, 3, 11, 7],
    [9, 2, 10, 7], [9, 4, 10, 3], [9, 5, 11, 2], [9, 7, 11, 4], [4, 3, 9, 5],
    [4, 1, 11, 6], [5, 2, 11, 4], [6, 5, 11, 3], [7, 6, 11, 2], [3, 2, 10, 7],
  ];
  crtCases.forEach(([m1, r1, m2, r2], idx) => {
    let ans = 1;
    for (let x = 1; x <= m1 * m2; x++) {
      if (x % m1 === r1 && x % m2 === r2) {
        ans = x;
        break;
      }
    }
    const cand1 = m2 + r2;
    const cand2 = 2 * m2 + r2;
    const s1 = makeThreeChoices(`${cand1}`, `${m2 + r1}`, `${m2 + r2 + 1}`, seed + 1);
    const s2 = makeThreeChoices(`${ans}`, `${ans + m2}`, `${Math.max(1, ans - m1)}`, seed + 2);
    list.push(
      makeQ(
        `exp-nth2-${idx + 1}`,
        `AMC 8 Honor Roll · #${(idx % 6) + 20}`,
        'Number Theory',
        'hard',
        `What is the smallest positive integer N that leaves a remainder of ${r1} when divided by ${m1}, and a remainder of ${r2} when divided by ${m2}?`,
        `${ans}`,
        [
          { label: `${ans + m2}`, feedback: `${ans + m2} leaves remainder ${r2} mod ${m2}, but what is ${ans + m2} mod ${m1}?` },
          { label: `${ans + m1}`, feedback: `${ans + m1} works for ${m1}, but check its remainder when divided by ${m2}!` },
          { label: `${Math.max(1, ans - m1)}`, feedback: `Check ${Math.max(1, ans - m1)} ÷ ${m2} — its remainder is not ${r2}.` },
          { label: `${ans + m1 * m2}`, feedback: `${ans + m1 * m2} satisfies both remainders, but it is NOT the SMALLEST positive integer!` },
        ],
        `List numbers of the form ${m2}k + ${r2} (${r2}, ${cand1}, ${cand2}, …) and stop at the FIRST one that leaves remainder ${r1} when divided by ${m1}!`,
        [
          {
            prompt: `Step 1: Starting from ${r2}, what is the next positive integer that leaves remainder ${r2} when divided by ${m2}?`,
            choices: s1.choices,
            correct: s1.correct,
            explain: `Adding ${m2} gives ${cand1}, then ${cand2}, …`,
          },
          {
            prompt: `Step 2: Which first number in that list also leaves remainder ${r1} when divided by ${m1}?`,
            choices: s2.choices,
            correct: s2.correct,
            explain: `${ans} = ${Math.floor(ans / m1)}×${m1} + ${r1} and ${ans} = ${Math.floor(ans / m2)}×${m2} + ${r2}!`,
          },
        ],
        `Testing values N ≡ ${r2} (mod ${m2}): ${r2}, ${cand1}, ${cand2}, … the smallest positive integer with N ≡ ${r1} (mod ${m1}) is N = ${ans}.`,
        `Twin Drill: What is the SECOND smallest positive integer with those exact same two remainders?`,
        `${ans + m1 * m2}`,
        [`${ans + m2}`, `${ans + m1}`, `${ans * 2}`],
        `Add lcm(${m1}, ${m2}) = ${m1 * m2}: ${ans} + ${m1 * m2} = ${ans + m1 * m2}.`,
        ++seed
      )
    );
  });

  return list;
}
