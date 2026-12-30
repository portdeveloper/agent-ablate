#!/usr/bin/env node
/**
 * Deterministic mock of `codex exec --json` for unit/integration tests.
 * Reads AGENTS.md and .agents/skills/<name>/SKILL.md inside `-C <dir>` (or cwd).
 */
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
let workDir = process.cwd();
let model = "gpt-5-codex";
const positionals = [];

for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "-C" || a === "--cd") {
    workDir = args[++i];
  } else if (a === "-m" || a === "--model") {
    model = args[++i];
  } else if (a === "--sandbox" || a === "-s") {
    i++;
  } else if (a.startsWith("-")) {
    // boolean flag
  } else {
    positionals.push(a);
  }
}

// positionals[0] is "exec", last positional is prompt
const prompt = positionals[positionals.length - 1] ?? "";

const agentsMdPath = path.join(workDir, "AGENTS.md");
const agentsMd = fs.existsSync(agentsMdPath) ? fs.readFileSync(agentsMdPath, "utf8") : "";

const skillsRoot = path.join(workDir, ".agents", "skills");
const skillEntries = [];
if (fs.existsSync(skillsRoot)) {
  for (const d of fs.readdirSync(skillsRoot, { withFileTypes: true })) {
    const sm = path.join(skillsRoot, d.name, "SKILL.md");
    if (d.isDirectory() && fs.existsSync(sm)) {
      skillEntries.push({
        name: d.name,
        relPath: `.agents/skills/${d.name}/SKILL.md`,
        content: fs.readFileSync(sm, "utf8"),
      });
    }
  }
}

const events = [];
events.push({ type: "thread.started", thread_id: "thr_mock_1", model });
events.push({ type: "turn.started" });

let combinedInstructions = agentsMd;
for (const sk of skillEntries) {
  if (
    prompt.toLowerCase().includes(sk.name.toLowerCase()) ||
    prompt.includes("USE_ANY_SKILL")
  ) {
    combinedInstructions += `\n${sk.content}`;
    events.push({
      type: "item.completed",
      item: {
        id: `cmd_${sk.name}`,
        type: "command_execution",
        command: `cat ${sk.relPath}`,
        exit_code: 0,
      },
    });
  }
}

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

fs.writeFileSync(path.join(workDir, targetFile), `${outputVal}\n`, "utf8");

events.push({
  type: "turn.completed",
  model,
  usage: {
    input_tokens: 5000,
    cached_input_tokens: 3500,
    output_tokens: 250,
  },
});

for (const ev of events) {
  process.stdout.write(`${JSON.stringify(ev)}\n`);
}
