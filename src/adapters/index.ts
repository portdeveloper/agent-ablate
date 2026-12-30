import type { AdapterId } from "../types.js";
import { ClaudeCodeAdapter } from "./claude.js";
import { CodexAdapter } from "./codex.js";
import type { AgentAdapter } from "./types.js";

const ADAPTERS: Record<AdapterId, AgentAdapter> = {
  claude: new ClaudeCodeAdapter(),
  codex: new CodexAdapter(),
};

export function getAdapter(id: AdapterId): AgentAdapter {
  const adapter = ADAPTERS[id];
  if (!adapter) {
    throw new Error(`Unsupported agent adapter: ${id}`);
  }
  return adapter;
}

export { ClaudeCodeAdapter } from "./claude.js";
export { CodexAdapter } from "./codex.js";
export type { AdapterExecParams, AgentAdapter } from "./types.js";
