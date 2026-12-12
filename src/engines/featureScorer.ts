import type { DecisionEngine, EngineSuggestion, ModelSpec, SessionSignals } from "../types.ts";

export class FeatureScoringEngine implements DecisionEngine {
  public readonly name = "feature-scoring-engine";

  public suggest(signals: SessionSignals, allowedModels: ModelSpec[]): EngineSuggestion {
    const cheap = allowedModels.find((m) => m.tier === "cheap") ?? allowedModels[0];
    const strong = allowedModels.find((m) => m.tier === "strong") ?? allowedModels[allowedModels.length - 1];

    let difficultyScore = 0;
    difficultyScore += Math.min(signals.prefixTokens / 25000, 1.5);
    difficultyScore += signals.failedCommandStreak * 0.6;
    difficultyScore += signals.failingTestCount * 0.9;
    difficultyScore += Math.max(0, signals.repeatedEditCount - 1) * 0.4;
    difficultyScore += Math.max(0, signals.turnsWithoutProgress - 1) * 0.45;

    if (difficultyScore >= 1.5) {
      return {
        engineName: this.name,
        suggestedModelId: strong.id,
        suggestedEffort: difficultyScore >= 2.5 ? "high" : "medium",
        confidence: 0.85,
        rationale: `Feature score ${difficultyScore.toFixed(2)} >= 1.50`,
      };
    }

    return {
      engineName: this.name,
      suggestedModelId: cheap.id,
      suggestedEffort: "low",
      confidence: 0.80,
      rationale: `Feature score ${difficultyScore.toFixed(2)} < 1.50`,
    };
  }
}
