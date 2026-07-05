import { describe, expect, it } from "vitest";
import {
  applyCameraSignal,
  checkAnswer,
  demoStudent,
  getQuestionsForConcept,
  predictEngagement,
  recommendActivity,
  selectIntervention,
  telemetryToFeatureVector,
  updateMastery
} from "./domain";

describe("affective tutoring domain", () => {
  it("classifies high accuracy with balanced timing as flow", () => {
    const prediction = predictEngagement({
      responseLatency: 8200,
      errorRate: 0.08,
      hintFrequency: 0.05,
      clickRate: 4,
      navigationFrequency: 0.3,
      attempts: 1,
      timeOnTask: 260,
      accuracy: 0.91,
      inactivitySeconds: 2
    });

    expect(prediction.state).toBe("flow");
  });

  it("selects support for confusion", () => {
    const intervention = selectIntervention({
      state: "confused",
      confidence: 0.72,
      probabilities: {
        flow: 0.05,
        moderate: 0.08,
        bored: 0.05,
        confused: 0.72,
        frustrated: 0.1
      },
      indicators: []
    });

    expect(intervention.label).toBe("Add scaffolding");
  });

  it("updates mastery within valid probability bounds", () => {
    expect(updateMastery(0.6, true, 0)).toBeGreaterThan(0.6);
    expect(updateMastery(0.1, false, 3)).toBeGreaterThanOrEqual(0.05);
  });

  it("recommends a learning activity from the weakest concept", () => {
    const activity = recommendActivity(demoStudent, {
      state: "moderate",
      confidence: 0.5,
      probabilities: {
        flow: 0.1,
        moderate: 0.5,
        bored: 0.1,
        confused: 0.2,
        frustrated: 0.1
      },
      indicators: []
    });

    expect(activity.conceptId).toBe("word-problems");
  });

  it("checks answers without whitespace or case sensitivity", () => {
    const [question] = getQuestionsForConcept("linear-equations");

    expect(checkAnswer(question, " 600 + 120K ")).toBe(true);
    expect(checkAnswer(question, "120 + 600k")).toBe(false);
  });

  it("applies camera attention signals to interaction telemetry", () => {
    const telemetry = applyCameraSignal(
      {
        responseLatency: 8000,
        errorRate: 0.1,
        hintFrequency: 0.1,
        clickRate: 4,
        navigationFrequency: 0.4,
        attempts: 1,
        timeOnTask: 240,
        accuracy: 0.85,
        inactivitySeconds: 5
      },
      {
        enabled: true,
        facePresent: false,
        attentionScore: 0.2,
        motionScore: 0.1,
        brightness: 0.5,
        stateHint: "bored",
        confidence: 0.6
      }
    );

    expect(telemetry.inactivitySeconds).toBeGreaterThan(5);
    expect(telemetry.responseLatency).toBeGreaterThan(8000);
  });

  it("formats telemetry into exactly 48 model features", () => {
    const features = telemetryToFeatureVector(
      {
        responseLatency: 8200,
        errorRate: 0.08,
        hintFrequency: 0.05,
        clickRate: 4,
        navigationFrequency: 0.3,
        attempts: 1,
        timeOnTask: 260,
        accuracy: 0.91,
        inactivitySeconds: 2
      },
      null
    );

    expect(features).toHaveLength(48);
    expect(features.every((value) => Number.isFinite(value))).toBe(true);
  });
});
