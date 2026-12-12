import type { DecisionEngine, EngineSuggestion, ModelSpec, SessionSignals } from "../types.ts";

export class HeuristicSignalEngine implements DecisionEngine {
  public readonly name = "heuristic-signal-engine";

  public suggest(signals: SessionSignals, allowedModels: ModelSpec[]): EngineSuggestion {
    const cheap = allowedModels.find((m) => m.tier === "cheap") ?? allowedModels[0];
    const strong = allowedModels.find((m) => m.tier === "strong") ?? allowedModels[allowedModels.length - 1];

    const hasFailureSignal =
      signals.failedCommandStreak >= 2 ||
      signals.failingTestCount >= 1 ||
      signals.repeatedEditCount >= 3 ||
      signals.turnsWithoutProgress >= 3;

    if (hasFailureSignal) {
      return {
        engineName: this.name,
        suggestedModelId: strong.id,
        suggestedEffort: signals.failingTestCount >= 1 || signals.turnsWithoutProgress >= 3 ? "high" : "medium",
        confidence: 0.88,
        rationale: `Escalating due to signals (cmdFail=${signals.failedCommandStreak}, testFail=${signals.failingTestCount}, repeatedEdits=${signals.repeatedEditCount}, stalled=${signals.turnsWithoutProgress})`,
      };
    }

    if (signals.level === "subtask" && signals.subtaskSpec) {
      const scopeSize = signals.subtaskSpec.scopePaths.length;
      if (scopeSize <= 2 && signals.prefixTokens < 12000) {
        return {
          engineName: this.name,
          suggestedModelId: cheap.id,
          suggestedEffort: "low",
          confidence: 0.82,
          rationale: "Focused sub-task with bounded scope and fresh spec context",
        };
      }
    }

    if (signals.turnIndex <= 1 || signals.prefixTokens < 15000) {
      return {
        engineName: this.name,
        suggestedModelId: cheap.id,
        suggestedEffort: "low",
        confidence: 0.78,
        rationale: "Early/light routine step with no active failure signals",
      };
    }

    return {
      engineName: this.name,
      suggestedModelId: strong.id,
      suggestedEffort: "medium",
      confidence: 0.72,
      rationale: "Growing session context; using balanced reasoning tier",
    };
  }
}
