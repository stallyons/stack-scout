// Target registry. One module per target so a dead platform can be dropped by deleting one file
// and its line here (platform-standards §6 #15). Agent coverage matches obra/superpowers (December 2026).
import agentSkills from './agent-skills.mjs';
import claude from './claude.mjs';
import codex from './codex.mjs';
import agentPlugins from './agent-plugins.mjs';
import antigravity from './antigravity.mjs';
import gemini from './gemini.mjs';
import copilot from './copilot.mjs';
import cursor from './cursor.mjs';
import hermes from './hermes.mjs';
import opencode from './opencode.mjs';
import pi from './pi.mjs';
import kimi from './kimi.mjs';
import devin from './devin.mjs';
import muse from './muse.mjs';
import grok from './grok.mjs';
import droid from './droid.mjs';
import qwen from './qwen.mjs';

export const TARGETS = [agentSkills, claude, codex, agentPlugins, antigravity, gemini, copilot, cursor, hermes, opencode, pi, kimi, devin, muse, grok, droid, qwen];
export const TARGET_IDS = TARGETS.map((t) => t.id);
export const TARGET_BY_ID = Object.fromEntries(TARGETS.map((t) => [t.id, t]));
