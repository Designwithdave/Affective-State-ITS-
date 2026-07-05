export type EngagementState =
  | "flow"
  | "moderate"
  | "bored"
  | "confused"
  | "frustrated";

export type ContentType = "text" | "video" | "simulation" | "interactive";
export const MODEL_FEATURE_COUNT = 48;

export interface ConceptMastery {
  conceptId: string;
  name: string;
  mastery: number;
  difficulty: number;
  prerequisites: string[];
}

export interface InteractionWindow {
  responseLatency: number;
  errorRate: number;
  hintFrequency: number;
  clickRate: number;
  navigationFrequency: number;
  attempts: number;
  timeOnTask: number;
  accuracy: number;
  inactivitySeconds: number;
}

export interface EngagementPrediction {
  state: EngagementState;
  confidence: number;
  probabilities: Record<EngagementState, number>;
  indicators: string[];
}

export interface Intervention {
  label: string;
  action: string;
  tone: "challenge" | "support" | "encourage" | "extend";
}

export interface LearningActivity {
  id: string;
  title: string;
  type: ContentType;
  conceptId: string;
  difficulty: number;
  durationMinutes: number;
}

export interface StudentProfile {
  studentId: string;
  name: string;
  performanceScore: number;
  engagementProbability: number;
  mastery: ConceptMastery[];
}

export interface Question {
  id: string;
  conceptId: string;
  prompt: string;
  type: "mcq" | "fill-blank";
  options?: string[];
  correctAnswer: string;
  hint: string;
  explanation: string;
  difficulty: number;
}

export interface CameraAffectSignal {
  enabled: boolean;
  facePresent: boolean;
  attentionScore: number;
  motionScore: number;
  brightness: number;
  stateHint: EngagementState | "unknown";
  confidence: number;
}

export const stateLabels: Record<EngagementState, string> = {
  flow: "Highly engaged",
  moderate: "Moderately engaged",
  bored: "Bored",
  confused: "Confused",
  frustrated: "Frustrated"
};

export const demoStudent: StudentProfile = {
  studentId: "stu-1042",
  name: "Ifeoma N.",
  performanceScore: 78,
  engagementProbability: 0.74,
  mastery: [
    {
      conceptId: "linear-equations",
      name: "Linear equations",
      mastery: 0.86,
      difficulty: 4,
      prerequisites: []
    },
    {
      conceptId: "quadratics",
      name: "Quadratic expressions",
      mastery: 0.68,
      difficulty: 6,
      prerequisites: ["linear-equations"]
    },
    {
      conceptId: "functions",
      name: "Function notation",
      mastery: 0.53,
      difficulty: 5,
      prerequisites: ["linear-equations"]
    },
    {
      conceptId: "word-problems",
      name: "Word problem modelling",
      mastery: 0.42,
      difficulty: 7,
      prerequisites: ["linear-equations", "functions"]
    }
  ]
};

export const activities: LearningActivity[] = [
  {
    id: "act-1",
    title: "Model a real transport fare with a linear equation",
    type: "interactive",
    conceptId: "linear-equations",
    difficulty: 5,
    durationMinutes: 12
  },
  {
    id: "act-2",
    title: "Factor quadratic expressions using area tiles",
    type: "simulation",
    conceptId: "quadratics",
    difficulty: 6,
    durationMinutes: 16
  },
  {
    id: "act-3",
    title: "Review function notation with worked examples",
    type: "text",
    conceptId: "functions",
    difficulty: 4,
    durationMinutes: 9
  },
  {
    id: "act-4",
    title: "Translate word problems into equations",
    type: "video",
    conceptId: "word-problems",
    difficulty: 5,
    durationMinutes: 14
  }
];

export const engagementHistory = [
  { time: "09:00", flow: 58, moderate: 30, risk: 12, score: 71 },
  { time: "09:10", flow: 63, moderate: 26, risk: 11, score: 74 },
  { time: "09:20", flow: 49, moderate: 32, risk: 19, score: 69 },
  { time: "09:30", flow: 36, moderate: 35, risk: 29, score: 64 },
  { time: "09:40", flow: 52, moderate: 31, risk: 17, score: 76 },
  { time: "09:50", flow: 68, moderate: 24, risk: 8, score: 82 }
];

export const questionBank: Question[] = [
  {
    id: "q-linear-1",
    conceptId: "linear-equations",
    prompt: "A taxi charges 600 NGN plus 120 NGN per kilometer. Which expression models the total cost after k kilometers?",
    type: "mcq",
    options: ["600 + 120k", "120 + 600k", "720k", "600 - 120k"],
    correctAnswer: "600 + 120k",
    hint: "The fixed starting fare is added once. The per-kilometer fare is multiplied by k.",
    explanation: "The total cost is the base fare plus the distance charge, so C = 600 + 120k.",
    difficulty: 4
  },
  {
    id: "q-linear-2",
    conceptId: "linear-equations",
    prompt: "Solve for x: 3x + 7 = 22.",
    type: "fill-blank",
    correctAnswer: "5",
    hint: "Subtract 7 from both sides before dividing by 3.",
    explanation: "3x + 7 = 22 becomes 3x = 15, so x = 5.",
    difficulty: 3
  },
  {
    id: "q-linear-3",
    conceptId: "linear-equations",
    prompt: "A line has slope 4 and y-intercept -2. Which equation represents it?",
    type: "mcq",
    options: ["y = 4x - 2", "y = -2x + 4", "y = 4x + 2", "y = x - 2"],
    correctAnswer: "y = 4x - 2",
    hint: "Use slope-intercept form: y = mx + b.",
    explanation: "Here m = 4 and b = -2, so the equation is y = 4x - 2.",
    difficulty: 4
  },
  {
    id: "q-quad-1",
    conceptId: "quadratics",
    prompt: "Factor x^2 + 5x + 6.",
    type: "mcq",
    options: ["(x + 2)(x + 3)", "(x + 1)(x + 6)", "(x - 2)(x - 3)", "(x + 5)(x + 1)"],
    correctAnswer: "(x + 2)(x + 3)",
    hint: "Find two numbers that multiply to 6 and add to 5.",
    explanation: "2 and 3 multiply to 6 and add to 5, so x^2 + 5x + 6 = (x + 2)(x + 3).",
    difficulty: 5
  },
  {
    id: "q-quad-2",
    conceptId: "quadratics",
    prompt: "What are the roots of x^2 - 9 = 0?",
    type: "mcq",
    options: ["-3 and 3", "0 and 9", "3 only", "-9 and 9"],
    correctAnswer: "-3 and 3",
    hint: "Rewrite x^2 - 9 as a difference of squares.",
    explanation: "x^2 - 9 = (x - 3)(x + 3), so the roots are x = 3 and x = -3.",
    difficulty: 5
  },
  {
    id: "q-functions-1",
    conceptId: "functions",
    prompt: "If f(x) = 2x + 3, what is f(4)?",
    type: "fill-blank",
    correctAnswer: "11",
    hint: "Substitute 4 wherever x appears.",
    explanation: "f(4) = 2(4) + 3 = 8 + 3 = 11.",
    difficulty: 3
  },
  {
    id: "q-functions-2",
    conceptId: "functions",
    prompt: "Which statement best describes a function?",
    type: "mcq",
    options: [
      "Each input has exactly one output",
      "Each input has at least three outputs",
      "Outputs can never repeat",
      "Inputs and outputs must be equal"
    ],
    correctAnswer: "Each input has exactly one output",
    hint: "Focus on what happens to each input value.",
    explanation: "A relation is a function when every input maps to exactly one output.",
    difficulty: 4
  },
  {
    id: "q-word-1",
    conceptId: "word-problems",
    prompt: "A student saves 1,000 NGN and adds 250 NGN each week. Which expression gives the amount after w weeks?",
    type: "mcq",
    options: ["1000 + 250w", "250 + 1000w", "1250w", "1000w - 250"],
    correctAnswer: "1000 + 250w",
    hint: "Identify the starting amount and the repeated weekly increase.",
    explanation: "The fixed starting amount is 1,000 NGN, and 250 NGN is added for each week.",
    difficulty: 4
  },
  {
    id: "q-word-2",
    conceptId: "word-problems",
    prompt: "A rectangle has length x + 5 and width 3. Which expression represents its area?",
    type: "mcq",
    options: ["3x + 15", "x + 8", "3x + 5", "15x"],
    correctAnswer: "3x + 15",
    hint: "Area is length multiplied by width. Distribute the 3.",
    explanation: "Area = 3(x + 5) = 3x + 15.",
    difficulty: 5
  },
  {
    id: "q-word-3",
    conceptId: "word-problems",
    prompt: "A phone plan costs 2,000 NGN monthly plus 15 NGN per text. If the bill is 2,450 NGN, how many texts were sent?",
    type: "fill-blank",
    correctAnswer: "30",
    hint: "Subtract the fixed monthly cost, then divide by the per-text cost.",
    explanation: "2,450 - 2,000 = 450, and 450 / 15 = 30 texts.",
    difficulty: 6
  }
];

export function predictEngagement(window: InteractionWindow): EngagementPrediction {
  const bored =
    window.inactivitySeconds / 90 +
    window.navigationFrequency * 0.12 +
    Math.max(0, window.clickRate - 8) * 0.05 +
    Math.max(0, 0.55 - window.accuracy);
  const confused =
    window.responseLatency / 18000 +
    window.hintFrequency * 0.22 +
    window.errorRate * 0.7;
  const frustrated =
    window.attempts * 0.13 +
    window.errorRate * 0.85 +
    window.hintFrequency * 0.11 +
    Math.max(0, window.timeOnTask - 480) / 900;
  const flow =
    window.accuracy * 0.88 +
    Math.max(0, 1 - Math.abs(window.responseLatency - 8500) / 12000) * 0.5 -
    window.errorRate * 0.45;
  const moderate = 0.75 - Math.abs(window.accuracy - 0.68) * 0.4;

  const raw: Record<EngagementState, number> = {
    flow,
    moderate,
    bored,
    confused,
    frustrated
  };
  const normalized = normalizeScores(raw);
  const state = Object.entries(normalized).sort((a, b) => b[1] - a[1])[0][0] as EngagementState;

  return {
    state,
    confidence: normalized[state],
    probabilities: normalized,
    indicators: buildIndicators(window, state)
  };
}

export function telemetryToFeatureVector(
  window: InteractionWindow,
  cameraSignal: CameraAffectSignal | null
): number[] {
  const attention = cameraSignal?.enabled ? cameraSignal.attentionScore : 0.65;
  const motion = cameraSignal?.enabled ? cameraSignal.motionScore : 0.1;
  const brightness = cameraSignal?.enabled ? cameraSignal.brightness : 0.5;
  const facePresent = cameraSignal?.enabled && cameraSignal.facePresent ? 1 : 0;
  const normalizedLatency = Math.min(1, window.responseLatency / 30000);
  const normalizedTaskTime = Math.min(1, window.timeOnTask / 900);
  const riskScore = Math.min(
    1,
    window.errorRate * 0.45 +
      window.hintFrequency * 0.15 +
      (1 - attention) * 0.25 +
      window.inactivitySeconds / 300
  );

  const base = [
    window.responseLatency,
    window.errorRate,
    window.hintFrequency,
    window.clickRate,
    window.navigationFrequency,
    window.attempts,
    window.timeOnTask,
    window.accuracy,
    window.inactivitySeconds,
    attention,
    motion,
    brightness,
    facePresent,
    normalizedLatency,
    normalizedTaskTime,
    riskScore
  ];

  const derived = [
    window.accuracy * attention,
    window.errorRate * window.attempts,
    window.hintFrequency / Math.max(1, window.attempts),
    window.clickRate / Math.max(1, window.timeOnTask / 60),
    window.navigationFrequency + window.inactivitySeconds / 120,
    Math.max(0, 1 - window.errorRate),
    Math.max(0, 1 - normalizedLatency),
    Math.max(0, 1 - normalizedTaskTime),
    Math.max(0, attention - motion),
    Math.max(0, motion - attention),
    window.responseLatency * window.errorRate,
    window.timeOnTask * window.accuracy,
    window.attempts * window.hintFrequency,
    window.clickRate * attention,
    window.navigationFrequency * (1 - attention),
    brightness * facePresent
  ];

  const sequenceSummary = Array.from({ length: 16 }, (_, index) => {
    const source = [...base, ...derived][index % (base.length + derived.length)];
    return Number((source / (index < 8 ? 1 : 10)).toFixed(4));
  });

  return [...base, ...derived, ...sequenceSummary]
    .slice(0, MODEL_FEATURE_COUNT)
    .map((value) => Number(value.toFixed(4)));
}

export function applyCameraSignal(
  window: InteractionWindow,
  signal: CameraAffectSignal | null
): InteractionWindow {
  if (!signal?.enabled) {
    return window;
  }

  const attentionGap = Math.max(0, 1 - signal.attentionScore);
  const poorVisibility = signal.brightness < 0.18 ? 0.08 : 0;

  return {
    ...window,
    inactivitySeconds: Math.max(
      0,
      window.inactivitySeconds + attentionGap * 35 + (signal.facePresent ? 0 : 20)
    ),
    navigationFrequency: Math.max(0, window.navigationFrequency + attentionGap * 0.35),
    responseLatency: Math.max(
      1000,
      window.responseLatency + attentionGap * 2400 + signal.motionScore * 900
    ),
    errorRate: Math.min(1, window.errorRate + attentionGap * 0.08 + poorVisibility)
  };
}

export function selectIntervention(prediction: EngagementPrediction): Intervention {
  switch (prediction.state) {
    case "bored":
      return {
        label: "Increase novelty",
        action: "Switch to a practical challenge and raise difficulty one step.",
        tone: "challenge"
      };
    case "confused":
      return {
        label: "Add scaffolding",
        action: "Show a worked example, then ask a smaller guiding question.",
        tone: "support"
      };
    case "frustrated":
      return {
        label: "Reduce pressure",
        action: "Lower difficulty, acknowledge effort, and offer a short reset.",
        tone: "encourage"
      };
    case "flow":
      return {
        label: "Extend learning",
        action: "Keep scaffolding low and introduce a transfer problem.",
        tone: "extend"
      };
    default:
      return {
        label: "Maintain pace",
        action: "Continue current activity with periodic confidence checks.",
        tone: "support"
      };
  }
}

export function recommendActivity(
  student: StudentProfile,
  prediction: EngagementPrediction
): LearningActivity {
  const weakestConcept = [...student.mastery].sort((a, b) => a.mastery - b.mastery)[0];
  const candidate = activities.find((activity) => activity.conceptId === weakestConcept.conceptId);
  if (!candidate) {
    return activities[0];
  }

  const difficultyOffset =
    prediction.state === "flow" ? 1 : prediction.state === "frustrated" || prediction.state === "confused" ? -1 : 0;

  return {
    ...candidate,
    difficulty: Math.max(1, Math.min(10, candidate.difficulty + difficultyOffset))
  };
}

export function updateMastery(prior: number, correct: boolean, hintCount: number): number {
  const learnRate = correct ? 0.12 : 0.05;
  const slipPenalty = correct ? 0 : 0.08 + hintCount * 0.02;
  const posterior = prior + (1 - prior) * learnRate - prior * slipPenalty;
  return Number(Math.max(0.05, Math.min(0.98, posterior)).toFixed(2));
}

export function checkAnswer(question: Question, submittedAnswer: string): boolean {
  return normalizeAnswer(submittedAnswer) === normalizeAnswer(question.correctAnswer);
}

export function getQuestionsForConcept(conceptId: string): Question[] {
  return questionBank.filter((question) => question.conceptId === conceptId);
}

export function simulateInteraction(seed: number): InteractionWindow {
  const phase = seed % 5;
  const presets: InteractionWindow[] = [
    {
      responseLatency: 8200,
      errorRate: 0.12,
      hintFrequency: 0.1,
      clickRate: 4.2,
      navigationFrequency: 0.4,
      attempts: 1,
      timeOnTask: 260,
      accuracy: 0.86,
      inactivitySeconds: 4
    },
    {
      responseLatency: 6400,
      errorRate: 0.25,
      hintFrequency: 0.2,
      clickRate: 9.4,
      navigationFrequency: 1.8,
      attempts: 1,
      timeOnTask: 210,
      accuracy: 0.58,
      inactivitySeconds: 35
    },
    {
      responseLatency: 15200,
      errorRate: 0.34,
      hintFrequency: 1.1,
      clickRate: 3.1,
      navigationFrequency: 0.6,
      attempts: 2,
      timeOnTask: 420,
      accuracy: 0.62,
      inactivitySeconds: 12
    },
    {
      responseLatency: 18800,
      errorRate: 0.51,
      hintFrequency: 1.4,
      clickRate: 5.2,
      navigationFrequency: 0.8,
      attempts: 4,
      timeOnTask: 610,
      accuracy: 0.44,
      inactivitySeconds: 18
    },
    {
      responseLatency: 9800,
      errorRate: 0.18,
      hintFrequency: 0.35,
      clickRate: 4.8,
      navigationFrequency: 0.7,
      attempts: 1,
      timeOnTask: 330,
      accuracy: 0.72,
      inactivitySeconds: 9
    }
  ];

  return presets[phase];
}

function normalizeScores(scores: Record<EngagementState, number>): Record<EngagementState, number> {
  const exp = Object.fromEntries(
    Object.entries(scores).map(([key, value]) => [key, Math.exp(Math.max(0.02, value))])
  ) as Record<EngagementState, number>;
  const total = Object.values(exp).reduce((sum, value) => sum + value, 0);

  return Object.fromEntries(
    Object.entries(exp).map(([key, value]) => [key, Number((value / total).toFixed(3))])
  ) as Record<EngagementState, number>;
}

function buildIndicators(window: InteractionWindow, state: EngagementState): string[] {
  const indicators = [];
  if (window.responseLatency > 14000) indicators.push("Long response latency");
  if (window.errorRate > 0.3) indicators.push("Elevated error frequency");
  if (window.hintFrequency > 0.8) indicators.push("High hint usage");
  if (window.navigationFrequency > 1.2) indicators.push("Frequent task switching");
  if (window.accuracy > 0.8 && state === "flow") indicators.push("Consistent accuracy");
  if (window.attempts > 2) indicators.push("Repeated attempts");
  return indicators.length ? indicators : ["Stable response rhythm", "No major risk indicator"];
}

function normalizeAnswer(answer: string): string {
  return answer.toLowerCase().replace(/\s+/g, "").replace(/[.,]/g, "");
}
