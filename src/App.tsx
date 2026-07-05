import {
  Activity,
  BarChart3,
  BookOpen,
  Brain,
  Camera,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock3,
  Gauge,
  GraduationCap,
  LockKeyhole,
  MessageSquare,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  TrendingUp,
  VideoOff,
  UserRoundCheck
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { useEffect, useMemo, useRef, useState } from "react";
import { login, logInteraction, requestPrediction, startSession, PredictionMode } from "./api";
import {
  applyCameraSignal,
  CameraAffectSignal,
  checkAnswer,
  ConceptMastery,
  demoStudent,
  engagementHistory,
  EngagementPrediction,
  getQuestionsForConcept,
  Question,
  recommendActivity,
  selectIntervention,
  simulateInteraction,
  stateLabels,
  telemetryToFeatureVector,
  StudentProfile,
  updateMastery
} from "./domain";

const stateColors = {
  flow: "#007a5a",
  moderate: "#2878bd",
  bored: "#9a6a00",
  confused: "#8b5cf6",
  frustrated: "#c2410c"
};

const initialPrediction: EngagementPrediction = {
  state: "moderate",
  confidence: 0,
  probabilities: {
    flow: 0.2,
    moderate: 0.2,
    bored: 0.2,
    confused: 0.2,
    frustrated: 0.2
  },
  indicators: ["Waiting for backend prediction"]
};

const learnerRoster = [
  demoStudent,
  {
    ...demoStudent,
    studentId: "stu-1088",
    name: "Amina K.",
    performanceScore: 83,
    engagementProbability: 0.81
  },
  {
    ...demoStudent,
    studentId: "stu-1121",
    name: "Tunde A.",
    performanceScore: 69,
    engagementProbability: 0.62
  }
];

type LearnerState = {
  student: StudentProfile;
  sessionId: string | null;
  prediction: EngagementPrediction;
  modelSource: string;
  selectedConcept: string;
  questionIndex: number;
  answer: string;
  feedback: string | null;
  hintVisible: boolean;
};

const modelModes: { value: PredictionMode; label: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "trained", label: "Trained" },
  { value: "legacy", label: "Legacy" }
];

function createLearnerState(student: StudentProfile): LearnerState {
  return {
    student,
    sessionId: null,
    prediction: initialPrediction,
    modelSource: "not connected",
    selectedConcept: "word-problems",
    questionIndex: 0,
    answer: "",
    feedback: null,
    hintVisible: false
  };
}

export function App() {
  const [tick, setTick] = useState(0);
  const [activeStudentId, setActiveStudentId] = useState(demoStudent.studentId);
  const [modelMode, setModelMode] = useState<PredictionMode>("auto");
  const [learnerStates, setLearnerStates] = useState<Record<string, LearnerState>>(() =>
    Object.fromEntries(learnerRoster.map((learner) => [learner.studentId, createLearnerState(learner)]))
  );
  const [apiStatus, setApiStatus] = useState<"connecting" | "online" | "offline">("connecting");
  const [cameraSignal, setCameraSignal] = useState<CameraAffectSignal | null>(null);
  const currentLearner = learnerStates[activeStudentId];
  const student = currentLearner.student;
  const sessionId = currentLearner.sessionId;
  const prediction = currentLearner.prediction;
  const modelSource = currentLearner.modelSource;
  const selectedConcept = currentLearner.selectedConcept;
  const questionIndex = currentLearner.questionIndex;
  const answer = currentLearner.answer;
  const feedback = currentLearner.feedback;
  const hintVisible = currentLearner.hintVisible;
  const baseTelemetry = useMemo(() => simulateInteraction(tick), [tick]);
  const telemetry = useMemo(
    () => applyCameraSignal(baseTelemetry, cameraSignal),
    [baseTelemetry, cameraSignal]
  );
  const featureVector = useMemo(
    () => telemetryToFeatureVector(telemetry, cameraSignal),
    [telemetry, cameraSignal]
  );
  const intervention = useMemo(() => selectIntervention(prediction), [prediction]);
  const nextActivity = useMemo(() => recommendActivity(student, prediction), [student, prediction]);
  const questions = useMemo(() => getQuestionsForConcept(selectedConcept), [selectedConcept]);
  const currentQuestion = questions[questionIndex % Math.max(questions.length, 1)];

  function updateActiveLearner(updater: (current: LearnerState) => LearnerState) {
    setLearnerStates((current) => ({
      ...current,
      [activeStudentId]: updater(current[activeStudentId])
    }));
  }

  useEffect(() => {
    const timer = window.setInterval(() => setTick((value) => value + 1), 7000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const existingSession = learnerStates[activeStudentId]?.sessionId;
    if (existingSession) {
      setApiStatus("online");
      return undefined;
    }

    setApiStatus("connecting");
    login(activeStudentId)
      .then(() => startSession(activeStudentId))
      .then((session) => {
        if (!cancelled) {
          updateActiveLearner((current) => ({
            ...current,
            sessionId: session.session_id
          }));
          setApiStatus("online");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setApiStatus("offline");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeStudentId, learnerStates]);

  useEffect(() => {
    let cancelled = false;
    if (!sessionId) {
      return undefined;
    }
    requestPrediction(featureVector, sessionId, student.studentId, modelMode)
      .then((nextPrediction) => {
        if (!cancelled) {
          updateActiveLearner((current) => ({
            ...current,
            prediction: nextPrediction,
            modelSource: nextPrediction.model_source ?? "backend"
          }));
          setApiStatus("online");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setApiStatus("offline");
          updateActiveLearner((current) => ({
            ...current,
            prediction: {
              ...current.prediction,
              indicators: ["Backend prediction unavailable", ...current.prediction.indicators.slice(0, 1)]
            }
          }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [featureVector, sessionId, student.studentId, activeStudentId, modelMode]);

  useEffect(() => {
    updateActiveLearner((current) => ({
      ...current,
      questionIndex: 0,
      answer: "",
      feedback: null,
      hintVisible: false
    }));
  }, [selectedConcept]);

  function handleSubmitAnswer(correct: boolean, hintCount = hintVisible ? 1 : 0) {
    updateActiveLearner((current) => ({
      ...current,
      student: {
        ...current.student,
        performanceScore: Math.max(
          0,
          Math.min(100, current.student.performanceScore + (correct ? 2 : -3))
        ),
        engagementProbability: Math.max(
          0.05,
          Math.min(0.98, current.student.engagementProbability + (correct ? 0.03 : -0.04))
        ),
        mastery: current.student.mastery.map((concept) =>
          concept.conceptId === selectedConcept
            ? {
                ...concept,
                mastery: updateMastery(concept.mastery, correct, telemetry.hintFrequency + hintCount)
              }
            : concept
        )
      }
    }));
  }

  function submitCurrentAnswer() {
    if (!currentQuestion) {
      return;
    }
    const submitted = currentQuestion.type === "mcq" ? answer : answer.trim();
    if (!submitted) {
      updateActiveLearner((current) => ({
        ...current,
        feedback: "Choose or enter an answer before submitting."
      }));
      return;
    }

    const correct = checkAnswer(currentQuestion, submitted);
    handleSubmitAnswer(correct);
    logInteraction({
      session_id: sessionId,
      student_id: student.studentId,
      action_type: "answer_submit",
      element_id: currentQuestion.id,
      value: submitted,
      metadata: { correct, concept_id: currentQuestion.conceptId }
    }).catch(() => undefined);
    updateActiveLearner((current) => ({
      ...current,
      answer: submitted,
      feedback: correct ? `Correct. ${currentQuestion.explanation}` : `Not yet. ${currentQuestion.explanation}`
    }));
  }

  function moveQuestion(offset: number) {
    updateActiveLearner((current) => {
      const next = (current.questionIndex + offset + questions.length) % questions.length;
      return {
        ...current,
        questionIndex: Number.isFinite(next) ? next : 0,
        answer: "",
        feedback: null,
        hintVisible: false
      };
    });
  }

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="brand">
          <div className="brand-mark">
            <Brain size={22} aria-hidden="true" />
          </div>
          <div>
            <strong>AS-ITS</strong>
            <span>Affective tutor</span>
          </div>
        </div>
        <nav>
          <a href="#dashboard">
            <Gauge size={18} aria-hidden="true" />
            Dashboard
          </a>
          <a href="#lesson">
            <BookOpen size={18} aria-hidden="true" />
            Lesson
          </a>
          <a href="#analytics">
            <BarChart3 size={18} aria-hidden="true" />
            Analytics
          </a>
          <a href="#camera">
            <Camera size={18} aria-hidden="true" />
            Camera
          </a>
          <a href="#ethics">
            <ShieldCheck size={18} aria-hidden="true" />
            Ethics
          </a>
        </nav>
      </aside>

      <main>
        <header className="topbar">
          <div>
            <p className="eyebrow">Real-time tutoring session</p>
            <h1>Affective State-Aware Intelligent Tutoring System</h1>
          </div>
          <div className="student-chip" aria-label={`Current learner ${student.name}`}>
            <UserRoundCheck size={18} aria-hidden="true" />
            <span>{student.name}</span>
          </div>
          <label className="student-switcher" htmlFor="student-switcher">
            <span className="eyebrow">Learner</span>
            <select
              id="student-switcher"
              value={activeStudentId}
              onChange={(event) => setActiveStudentId(event.target.value)}
            >
              {learnerRoster.map((learner) => (
                <option key={learner.studentId} value={learner.studentId}>
                  {learner.name}
                </option>
              ))}
            </select>
          </label>
          <label className="student-switcher" htmlFor="model-mode-switcher">
            <span className="eyebrow">Model</span>
            <select
              id="model-mode-switcher"
              value={modelMode}
              onChange={(event) => setModelMode(event.target.value as PredictionMode)}
            >
              {modelModes.map((mode) => (
                <option key={mode.value} value={mode.value}>
                  {mode.label}
                </option>
              ))}
            </select>
          </label>
          <div className={`student-chip api-chip ${apiStatus}`}>
            <span>{apiStatus === "online" ? "API online" : apiStatus === "offline" ? "API offline" : "Connecting"}</span>
          </div>
        </header>

        <section id="dashboard" className="overview-grid">
          <MetricCard
            icon={<Activity size={20} />}
            label="Current state"
            value={stateLabels[prediction.state]}
            detail={`${Math.round(prediction.confidence * 100)}% confidence`}
            accent={stateColors[prediction.state]}
          />
          <MetricCard
            icon={<Target size={20} />}
            label="Performance"
            value={`${student.performanceScore}%`}
            detail="Rolling assessment score"
          />
          <MetricCard
            icon={<TrendingUp size={20} />}
            label="Engagement"
            value={`${Math.round(student.engagementProbability * 100)}%`}
            detail="Session probability"
          />
          <MetricCard
            icon={<Clock3 size={20} />}
            label="Time on task"
            value={`${Math.round(telemetry.timeOnTask / 60)}m`}
            detail={`${telemetry.attempts} attempt${telemetry.attempts === 1 ? "" : "s"}`}
          />
        </section>

        <section className="content-grid">
          <article id="lesson" className="lesson-panel panel">
            <div className="panel-header">
              <div>
                <p className="eyebrow">Adaptive lesson</p>
                <h2>{nextActivity.title}</h2>
              </div>
              <span className="status-pill">{nextActivity.type}</span>
            </div>
            <div className="lesson-canvas">
              <div className="play-button" aria-hidden="true">
                <Play fill="currentColor" size={22} />
              </div>
              <div>
                <h3>Equation builder</h3>
                <p>
                  A taxi charges a base fare plus a constant amount per kilometer.
                  Build an equation, test values, and explain the slope.
                </p>
              </div>
            </div>
            <div className="question-block">
              <div>
                <label htmlFor="concept">Focus concept</label>
                <select
                  id="concept"
                  value={selectedConcept}
                  onChange={(event) =>
                    updateActiveLearner((current) => ({
                      ...current,
                      selectedConcept: event.target.value
                    }))
                  }
                >
                  {student.mastery.map((concept) => (
                    <option key={concept.conceptId} value={concept.conceptId}>
                      {concept.name}
                    </option>
                  ))}
                </select>
              </div>
              {currentQuestion ? (
                <QuestionPanel
                  question={currentQuestion}
                  questionNumber={questionIndex + 1}
                  totalQuestions={questions.length}
                  answer={answer}
                  feedback={feedback}
                  hintVisible={hintVisible}
                  onAnswerChange={(value) =>
                    updateActiveLearner((current) => ({
                      ...current,
                      answer: value
                    }))
                  }
                  onSubmit={submitCurrentAnswer}
                  onHint={() => {
                    updateActiveLearner((current) => ({
                      ...current,
                      hintVisible: true
                    }));
                    handleSubmitAnswer(false, 1);
                    logInteraction({
                      session_id: sessionId,
                      student_id: student.studentId,
                      action_type: "hint_request",
                      element_id: currentQuestion.id,
                      metadata: { concept_id: currentQuestion.conceptId }
                    }).catch(() => undefined);
                  }}
                  onPrevious={() => moveQuestion(-1)}
                  onNext={() => moveQuestion(1)}
                />
              ) : (
                <p>No questions are available for this concept yet.</p>
              )}
            </div>
          </article>

          <aside className="feedback-stack">
            <EngagementCard prediction={prediction} modelSource={modelSource} />
            <CameraScanner onSignal={setCameraSignal} />
            <article className={`intervention-card ${intervention.tone}`}>
              <div className="panel-header compact">
                <div>
                  <p className="eyebrow">Adaptive intervention</p>
                  <h2>{intervention.label}</h2>
                </div>
                <SlidersHorizontal size={20} aria-hidden="true" />
              </div>
              <p>{intervention.action}</p>
              <div className="intervention-meta">
                Difficulty {nextActivity.difficulty}/10
                <span>{nextActivity.durationMinutes} min</span>
              </div>
            </article>
          </aside>
        </section>

        <section id="analytics" className="analytics-grid">
          <article className="panel">
            <div className="panel-header">
              <div>
                <p className="eyebrow">Engagement timeline</p>
                <h2>Session trajectory</h2>
              </div>
            </div>
            <div className="chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={engagementHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d6dde4" />
                  <XAxis dataKey="time" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="flow" stackId="1" stroke="#007a5a" fill="#007a5a" />
                  <Area type="monotone" dataKey="moderate" stackId="1" stroke="#2878bd" fill="#2878bd" />
                  <Area type="monotone" dataKey="risk" stackId="1" stroke="#c2410c" fill="#c2410c" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </article>

          <article className="panel">
            <div className="panel-header">
              <div>
                <p className="eyebrow">Knowledge model</p>
                <h2>Mastery estimates</h2>
              </div>
            </div>
            <MasteryChart mastery={student.mastery} />
          </article>

          <article className="panel wide">
            <div className="panel-header">
              <div>
                <p className="eyebrow">Performance forecast</p>
                <h2>Learning score trend</h2>
              </div>
            </div>
            <div className="chart small">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={engagementHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#d6dde4" />
                  <XAxis dataKey="time" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} domain={[50, 90]} />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" stroke="#111827" strokeWidth={3} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </article>
        </section>

        <section id="ethics" className="ethics-grid">
          <GovernanceCard
            icon={<LockKeyhole size={20} />}
            title="Privacy"
            value="Anonymized"
            detail="Student identifiers are represented as session-scoped IDs in telemetry."
          />
          <GovernanceCard
            icon={<ShieldCheck size={20} />}
            title="Fairness audit"
            value="0.91 parity"
            detail="Latest subgroup parity score is above the configured 0.85 threshold."
          />
          <GovernanceCard
            icon={<GraduationCap size={20} />}
            title="Explainability"
            value={prediction.indicators[0]}
            detail="Top behavioral indicators are shown alongside every prediction."
          />
        </section>
      </main>
    </div>
  );
}

function QuestionPanel({
  question,
  questionNumber,
  totalQuestions,
  answer,
  feedback,
  hintVisible,
  onAnswerChange,
  onSubmit,
  onHint,
  onPrevious,
  onNext
}: {
  question: Question;
  questionNumber: number;
  totalQuestions: number;
  answer: string;
  feedback: string | null;
  hintVisible: boolean;
  onAnswerChange: (value: string) => void;
  onSubmit: () => void;
  onHint: () => void;
  onPrevious: () => void;
  onNext: () => void;
}) {
  return (
    <div className="question-panel">
      <div className="question-meta">
        <span>Question {questionNumber} of {totalQuestions}</span>
        <span>Difficulty {question.difficulty}/10</span>
      </div>
      <p>{question.prompt}</p>
      {question.type === "mcq" && question.options ? (
        <div className="option-grid" role="radiogroup" aria-label="Answer choices">
          {question.options.map((option) => (
            <button
              key={option}
              type="button"
              className={answer === option ? "option selected" : "option"}
              onClick={() => onAnswerChange(option)}
            >
              {option}
            </button>
          ))}
        </div>
      ) : (
        <input
          aria-label="Answer"
          className="answer-input"
          value={answer}
          onChange={(event) => onAnswerChange(event.target.value)}
          placeholder="Enter your answer"
        />
      )}
      {hintVisible ? <p className="hint-box">{question.hint}</p> : null}
      {feedback ? <p className="feedback-box">{feedback}</p> : null}
      <div className="answer-actions">
        <button type="button" onClick={onSubmit}>
          <CheckCircle2 size={18} aria-hidden="true" />
          Submit answer
        </button>
        <button type="button" className="secondary" onClick={onHint}>
          <MessageSquare size={18} aria-hidden="true" />
          Request hint
        </button>
        <button type="button" className="icon-button secondary" onClick={onPrevious} aria-label="Previous question">
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <button type="button" className="icon-button secondary" onClick={onNext} aria-label="Next question">
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function CameraScanner({ onSignal }: { onSignal: (signal: CameraAffectSignal | null) => void }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const previousFrameRef = useRef<ImageData | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState("Camera is off");
  const [signal, setSignal] = useState<CameraAffectSignal>({
    enabled: false,
    facePresent: false,
    attentionScore: 0,
    motionScore: 0,
    brightness: 0,
    stateHint: "unknown",
    confidence: 0
  });

  useEffect(() => {
    if (!enabled) {
      stopCamera();
      return;
    }

    let cancelled = false;
    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, facingMode: "user" },
          audio: false
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setStatus("Scanning locally");
      } catch {
        setStatus("Camera permission unavailable");
        setEnabled(false);
      }
    }

    startCamera();
    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      onSignal(null);
      return;
    }

    const interval = window.setInterval(() => {
      const nextSignal = analyzeFrame(videoRef.current, canvasRef.current, previousFrameRef);
      setSignal(nextSignal);
      onSignal(nextSignal);
    }, 900);

    return () => window.clearInterval(interval);
  }, [enabled, onSignal]);

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    previousFrameRef.current = null;
    onSignal(null);
    setSignal((current) => ({ ...current, enabled: false }));
    setStatus("Camera is off");
  }

  const stateText = signal.stateHint === "unknown" ? "No scan yet" : stateLabels[signal.stateHint];

  return (
    <article id="camera" className="panel camera-card">
      <div className="panel-header compact">
        <div>
          <p className="eyebrow">Camera affect scanner</p>
          <h2>{stateText}</h2>
        </div>
        {enabled ? <Camera size={21} aria-hidden="true" /> : <VideoOff size={21} aria-hidden="true" />}
      </div>
      <div className="camera-preview">
        <video ref={videoRef} muted playsInline />
        {!enabled ? <span>Opt-in camera scan</span> : null}
      </div>
      <canvas ref={canvasRef} width="96" height="72" hidden />
      <div className="camera-metrics">
        <span>Attention {Math.round(signal.attentionScore * 100)}%</span>
        <span>Motion {Math.round(signal.motionScore * 100)}%</span>
        <span>Light {Math.round(signal.brightness * 100)}%</span>
      </div>
      <p className="camera-status">{status}. Frames are processed in the browser and are not stored.</p>
      <button type="button" className={enabled ? "secondary" : ""} onClick={() => setEnabled((current) => !current)}>
        {enabled ? <VideoOff size={18} aria-hidden="true" /> : <Camera size={18} aria-hidden="true" />}
        {enabled ? "Stop scan" : "Start scan"}
      </button>
    </article>
  );
}

function analyzeFrame(
  video: HTMLVideoElement | null,
  canvas: HTMLCanvasElement | null,
  previousFrameRef: React.MutableRefObject<ImageData | null>
): CameraAffectSignal {
  if (!video || !canvas || video.readyState < 2) {
    return {
      enabled: true,
      facePresent: false,
      attentionScore: 0,
      motionScore: 0,
      brightness: 0,
      stateHint: "unknown",
      confidence: 0
    };
  }

  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    return {
      enabled: true,
      facePresent: false,
      attentionScore: 0,
      motionScore: 0,
      brightness: 0,
      stateHint: "unknown",
      confidence: 0
    };
  }

  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  const frame = context.getImageData(0, 0, canvas.width, canvas.height);
  let luminance = 0;
  let skinLikePixels = 0;
  let motion = 0;

  for (let index = 0; index < frame.data.length; index += 4) {
    const red = frame.data[index];
    const green = frame.data[index + 1];
    const blue = frame.data[index + 2];
    luminance += (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255;

    if (red > 70 && green > 40 && blue > 25 && red > blue && red - green > 8) {
      skinLikePixels += 1;
    }

    const previous = previousFrameRef.current?.data;
    if (previous) {
      motion +=
        Math.abs(red - previous[index]) +
        Math.abs(green - previous[index + 1]) +
        Math.abs(blue - previous[index + 2]);
    }
  }

  const pixelCount = frame.data.length / 4;
  const brightness = luminance / pixelCount;
  const skinRatio = skinLikePixels / pixelCount;
  const motionScore = Math.min(1, motion / (pixelCount * 255 * 3 * 0.18));
  const facePresent = skinRatio > 0.08 && brightness > 0.12;
  const attentionScore = Math.max(
    0,
    Math.min(1, (facePresent ? 0.62 : 0.18) + brightness * 0.25 - motionScore * 0.22)
  );
  const stateHint =
    !facePresent || attentionScore < 0.3
      ? "bored"
      : motionScore > 0.62
        ? "frustrated"
        : attentionScore > 0.68
          ? "flow"
          : "moderate";

  previousFrameRef.current = frame;

  return {
    enabled: true,
    facePresent,
    attentionScore,
    motionScore,
    brightness,
    stateHint,
    confidence: Math.max(0.35, Math.min(0.82, attentionScore + (facePresent ? 0.12 : 0)))
  };
}

function MetricCard({
  icon,
  label,
  value,
  detail,
  accent = "#111827"
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  detail: string;
  accent?: string;
}) {
  return (
    <article className="metric-card" style={{ borderTopColor: accent }}>
      <div className="metric-icon" style={{ color: accent }}>
        {icon}
      </div>
      <p>{label}</p>
      <strong>{value}</strong>
      <span>{detail}</span>
    </article>
  );
}

function EngagementCard({
  prediction,
  modelSource
}: {
  prediction: EngagementPrediction;
  modelSource: string;
}) {
  const probabilityRows = Object.entries(prediction.probabilities).map(([state, value]) => ({
    state,
    label: stateLabels[state as keyof typeof stateLabels],
    value: Math.round(value * 100),
    color: stateColors[state as keyof typeof stateColors]
  }));

  return (
    <article className="panel engagement-card">
      <div className="panel-header compact">
        <div>
          <p className="eyebrow">Affective model</p>
          <h2>{stateLabels[prediction.state]}</h2>
        </div>
        <Brain size={21} aria-hidden="true" />
      </div>
      <div
        className="confidence-ring"
        style={
          {
            "--ring-color": stateColors[prediction.state],
            "--confidence": prediction.confidence
          } as React.CSSProperties
        }
      >
        <strong>{Math.round(prediction.confidence * 100)}%</strong>
        <span>confidence</span>
      </div>
      <ul className="indicator-list">
        {prediction.indicators.map((indicator) => (
          <li key={indicator}>{indicator}</li>
        ))}
      </ul>
      <p className="model-source">Source: {modelSource}</p>
      <div className="probability-list">
        {probabilityRows.map((row) => (
          <div key={row.state}>
            <span>{row.label}</span>
            <div className="bar-track">
              <div style={{ width: `${row.value}%`, background: row.color }} />
            </div>
            <strong>{row.value}%</strong>
          </div>
        ))}
      </div>
    </article>
  );
}

function MasteryChart({ mastery }: { mastery: ConceptMastery[] }) {
  const data = mastery.map((concept) => ({
    name: concept.name.replace(" ", "\n"),
    mastery: Math.round(concept.mastery * 100)
  }));

  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 18 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#d6dde4" />
          <XAxis type="number" domain={[0, 100]} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="name" width={110} tickLine={false} axisLine={false} />
          <Tooltip />
          <Bar dataKey="mastery" radius={[0, 4, 4, 0]}>
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.mastery > 75 ? "#007a5a" : entry.mastery > 50 ? "#2878bd" : "#c2410c"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function GovernanceCard({
  icon,
  title,
  value,
  detail
}: {
  icon: React.ReactNode;
  title: string;
  value: string;
  detail: string;
}) {
  return (
    <article className="governance-card">
      <div className="metric-icon">{icon}</div>
      <p>{title}</p>
      <strong>{value}</strong>
      <span>{detail}</span>
    </article>
  );
}
