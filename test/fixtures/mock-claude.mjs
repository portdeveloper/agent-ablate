#!/usr/bin/env node
/**
 * Deterministic mock of `claude -p --output-format stream-json` for unit/integration tests.
 * Reads CLAUDE.md and .claude/skills/<name>/SKILL.md inside cwd and edits target files
 * based on discovered rules so tests can deterministically exercise baseline, A/B, and ablation.
 */
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
let prompt = "";
let model = "claude-sonnet-4-20250514";

for (let i = 0; i < args.length; i++) {
  if (args[i] === "-p" && args[i + 1]) {
    prompt = args[++i];
  } else if (args[i] === "--model" && args[i + 1]) {
    model = args[++i];
  }
}

const cwd = process.cwd();
const claudeMdPath = path.join(cwd, "CLAUDE.md");
const claudeMd = fs.existsSync(claudeMdPath) ? fs.readFileSync(claudeMdPath, "utf8") : "";

const skillsRoot = path.join(cwd, ".claude", "skills");
const skillEntries = [];
if (fs.existsSync(skillsRoot)) {
  for (const d of fs.readdirSync(skillsRoot, { withFileTypes: true })) {
    const sm = path.join(skillsRoot, d.name, "SKILL.md");
    if (d.isDirectory() && fs.existsSync(sm)) {
      skillEntries.push({
        name: d.name,
        relPath: `.claude/skills/${d.name}/SKILL.md`,
        content: fs.readFileSync(sm, "utf8"),
      });
    }
  }
}

const events = [];
events.push({
  type: "system",
  subtype: "init",
  model,
  cwd,
});

// Trigger matching skills whose name appears in the prompt (or all skills if prompt mentions "ALL_SKILLS")
const triggered = [];
let combinedInstructions = claudeMd;
for (const sk of skillEntries) {
  if (
    prompt.toLowerCase().includes(sk.name.toLowerCase()) ||
    prompt.includes("USE_ANY_SKILL")
  ) {
    triggered.push(sk);
    combinedInstructions += `\n${sk.content}`;
    events.push({
      type: "assistant",
      message: {
        id: `msg_skill_${sk.name}`,
        model,
        content: [
          { type: "tool_use", name: "Skill", input: { skill: sk.name } },
          { type: "tool_use", name: "Read", input: { file_path: sk.relPath } },
        ],
        usage: {
          input_tokens: 400,
          cache_read_input_tokens: 1200,
          cache_creation_input_tokens: 200,
          output_tokens: 90,
        },
      },
    });
  }
}

// Deterministic rule-driven code edit:
// - If combinedInstructions includes RULE_HARMFUL -> intentionally writes broken code!
// - Else if prompt asks for a specific token (e.g. "NEED:TOKEN_X") and combinedInstructions contains TOKEN_X -> writes TOKEN_X
// - Otherwise writes baseline/legacy output so baseline fails and treatment passes.
const needMatch = prompt.match(/NEED:([A-Z0-9_]+)/);
const neededToken = needMatch ? needMatch[1] : "V4_API";
const targetFileMatch = prompt.match(/FILE:([^\s]+)/);
const targetFile = targetFileMatch ? targetFileMatch[1] : "solution.txt";

let outputVal = "LEGACY_V3_BROKEN";
if (combinedInstructions.includes("RULE_HARMFUL")) {
  outputVal = "BROKEN_BY_HARMFUL_RULE";
} else if (combinedInstructions.includes(neededToken)) {
  outputVal = neededToken;
}

fs.writeFileSync(path.join(cwd, targetFile), `${outputVal}\n`, "utf8");

// Simulate token bloat if BLOAT_RULE is present
const extraBloat = combinedInstructions.includes("BLOAT_RULE") ? 8000 : 0;
const inputTokens = 1000 + extraBloat;
const cacheRead = 3000;
const cacheCreate = 500;
const outputTokens = 300;
const costUsd = Number(((inputTokens * 3 + cacheRead * 0.3 + outputTokens * 15) / 1_000_000).toFixed(6));

events.push({
  type: "assistant",
  message: {
    id: "msg_final",
    model,
    content: [{ type: "text", text: `Updated ${targetFile} with ${outputVal}` }],
    usage: {
      input_tokens: inputTokens,
      cache_read_input_tokens: cacheRead,
      cache_creation_input_tokens: cacheCreate,
      output_tokens: outputTokens,
    },
  },
});

events.push({
  type: "result",
  subtype: "success",
  is_error: false,
  num_turns: triggered.length + 2,
  total_cost_usd: costUsd,
  usage: {
    input_tokens: inputTokens,
    cache_read_input_tokens: cacheRead,
    cache_creation_input_tokens: cacheCreate,
    output_tokens: outputTokens,
  },
});

for (const ev of events) {
  process.stdout.write(`${JSON.stringify(ev)}\n`);
}
