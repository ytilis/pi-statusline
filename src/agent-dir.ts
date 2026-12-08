import { homedir } from "node:os";
import { join } from "node:path";

type AgentDirExport = () => string;

let cachedHarnessGetAgentDir: AgentDirExport | null | undefined;

function harnessGetAgentDir(): AgentDirExport | null {
  if (cachedHarnessGetAgentDir !== undefined) return cachedHarnessGetAgentDir;
  try {
    // Resolve lazily, not at module load: pi's docs warn against caching the
    // agent dir at import time because --agent-dir / PI_CODING_AGENT_DIR may
    // relocate it. The harness exports getAgentDir() from its public entry.
    // Try this repo's declared peer dep first, then the renamed scope.
    let mod: any;
    try {
      mod = require("@mariozechner/pi-coding-agent");
    } catch {
      mod = require("@earendil-works/pi-coding-agent");
    }
    cachedHarnessGetAgentDir =
      typeof mod?.getAgentDir === "function" ? mod.getAgentDir : null;
  } catch {
    cachedHarnessGetAgentDir = null;
  }
  return cachedHarnessGetAgentDir;
}

/**
 * Resolve pi's agent directory the same way pi itself does.
 *
 * Hardcoding `~/.pi/agent` breaks installs that relocate the config dir via
 * `--agent-dir` or `PI_CODING_AGENT_DIR`, because settings written to the real
 * agent dir are never found. Prefer the harness's own getAgentDir() export;
 * fall back to reading the env var directly for older harness versions.
 */
export function getAgentDir(): string {
  const fromHarness = harnessGetAgentDir();
  if (fromHarness) return fromHarness();

  const override = process.env.PI_CODING_AGENT_DIR;
  if (override && override.trim() !== "") return override;
  return join(homedir(), ".pi", "agent");
}

export function getGlobalSettingsPath(): string {
  return join(getAgentDir(), "settings.json");
}