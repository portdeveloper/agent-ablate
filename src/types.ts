export type AdapterId = "claude" | "codex";

export type CommandKind = "run" | "compare" | "ablate";

export type AblationVerdict = "essential" | "helpful" | "dead-weight" | "harmful";

export interface ModelPricing {
  inputPerMillion: number;
  cachedInputPerMillion: number;
  outputPerMillion: number;
}

export interface SkillInput {
  name: string;
  sourcePath: string;
  isFile: boolean;
  /** Optional override for SKILL.md contents (used during section ablation). */
  contentOverride?: string;
}

export interface VariantConfig {
  agentsMd?: string;
  agentsMdContent?: string;
  skills?: string[];
  agent?: AdapterId;
  model?: string;
}

export interface ArmSpec {
  id: string;
  label: string;
  agent: AdapterId;
  model?: string;
  agentsMdPath?: string;
  agentsMdContent?: string;
  skills: SkillInput[];
  ablationUnit?: string;
  ablationKind?: "section" | "skill";
}

export interface TaskSpec {
  id: string;
  prompt: string;
  verify: string[];
  expectedSkills: string[];
  tags: string[];
  /** Optional git ref override for this task (defaults to suite.ref). */
  ref?: string;
  timeoutSec?: number;
}

export interface SuiteConfig {
  name: string;
  suiteDir: string;
  suitePath: string;
  repo: string;
  ref: string;
  symlinkPaths: string[];
  setup?: string;
  setupTimeoutSec?: number;
  trials: number;
  concurrency: number;
  timeoutSec: number;
  pricing: Record<string, ModelPricing>;
  variants: Record<string, VariantConfig>;
  tasks: TaskSpec[];
}

export interface RunOptions {
  trials: number;
  concurrency: number;
  timeoutSec: number;
  maxBudgetUsd?: number;
  rawPaths: boolean;
  allowUserConfig: boolean;
  permissionMode?: string;
  sandboxMode?: string;
  outDir: string;
  quiet?: boolean;
}

export interface TokenUsage {
  inputTokens: number;
  cachedInputTokens: number;
  cacheCreationTokens: number;
  outputTokens: number;
  totalTokens: number;
  /** Ratio of cached input tokens to total input-side tokens (0..1). */
  cacheHitRate: number;
}

export interface AdapterRunResult {
  exitCode: number;
  timedOut: boolean;
  wallTimeMs: number;
  turns: number;
  usage: TokenUsage;
  costUsd: number | null;
  costEstimated: boolean;
  modelUsed?: string;
  triggeredSkills: string[];
  permissionDenials?: number;
  rawEvents: string;
  stderr: string;
  error?: string;
}

export interface VerifyResult {
  passed: boolean;
  exitCode: number;
  timedOut: boolean;
  wallTimeMs: number;
  output: string;
  failedCommand?: string;
}

export interface TrialResult {
  armId: string;
  taskId: string;
  trial: number;
  agent: AdapterId;
  model?: string;
  passed: boolean;
  expectedSkills: string[];
  triggeredSkills: string[];
  anySkillTriggered: boolean;
  expectedSkillMatched: boolean | null;
  adapter: AdapterRunResult;
  verify: VerifyResult;
  diffStat: string;
  gitDiff: string;
  failureDir?: string;
}

export interface ArmSummary {
  armId: string;
  label: string;
  agent: AdapterId;
  model?: string;
  hasSkills: boolean;
  totalTrials: number;
  passedTrials: number;
  timedOutTrials: number;
  telemetryCount?: number;
  passRate: number;
  skillTriggerCount: number;
  skillTriggerRate: number | null;
  expectedSkillMatchRate: number | null;
  avgInputTokens: number;
  avgOutputTokens: number;
  avgCachedInputTokens: number;
  avgTotalTokens: number;
  cacheHitRate: number;
  avgTurns: number;
  avgWallTimeMs: number;
  totalCostUsd: number;
  avgCostUsd: number;
  deltaPassRate?: number;
  deltaTokens?: number;
  deltaCostUsd?: number;
  ablationUnit?: string;
  ablationKind?: "section" | "skill";
  ablationVerdict?: AblationVerdict;
}

export interface ReportData {
  version: string;
  command: CommandKind;
  runId: string;
  timestamp: string;
  suiteName: string;
  suitePath: string;
  controlArmId: string;
  arms: ArmSummary[];
  trials: TrialResult[];
  ablationTarget?: string;
  outDir: string;
}
