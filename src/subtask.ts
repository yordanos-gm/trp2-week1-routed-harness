import type { SubtaskSpec } from "./types.ts";

export function buildSubtaskSpec(
  objective: string,
  scopePaths: string[],
  acceptanceCriteria: string[],
  priorFindings: string
): SubtaskSpec {
  return {
    objective,
    scopePaths,
    acceptanceCriteria,
    priorFindings,
    freshContextOnly: true,
  };
}

export function renderSubtaskPrompt(spec: SubtaskSpec): string {
  return [
    "SUB-TASK SPEC (FRESH CONTEXT — NO PRIOR CONVERSATION HISTORY)",
    `Objective: ${spec.objective}`,
    `Scope paths: ${spec.scopePaths.join(", ") || "(none specified)"}`,
    `Acceptance criteria: ${spec.acceptanceCriteria.join(" | ") || "(pass relevant tests)"}`,
    `Relevant findings: ${spec.priorFindings || "(none)"}`,
  ].join("\n");
}

