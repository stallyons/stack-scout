// A fake model server on port 8080. It speaks the Anthropic Messages, OpenAI Chat, OpenAI Responses and
// Gemini protocols, and always plays the same part: load the skill, run its script, finish.
// It never judges whether the skill fits, so it proves delivery, not triggering.
import http from 'node:http';
import zlib from 'node:zlib';
import { appendFileSync, readFileSync } from 'node:fs';

const { LAB_LOG, LAB_PROJECT, LAB_SKILL } = process.env;
const SKILL = 'find-packages';
const SHELL_TOOLS = ['bash', 'shell', 'run_shell_command', 'exec_command', 'shell_command', 'terminal', 'execute', 'run_command', 'run_terminal_command', 'run_terminal_cmd', 'exec'];
const SKILL_TOOLS = ['skill', 'activate_skill', 'skill_view', 'load_skill', 'use_skill', 'read_skill'];

const letters = (s) => s.replace(/\\[nrt]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const [, head, text] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(readFileSync(LAB_SKILL, 'utf8').replace(/\r/g, ''));
const DESCRIPTION = letters(/^description: *(.*)$/m.exec(head)[1]);
const BODY = letters(text.split('\n').find((l) => l.length > 60 && !l.startsWith('#'))).slice(0, 80);

const toolNamed = (tools, names) => names.map((n) => tools.find((t) => t.name?.toLowerCase() === n)).find(Boolean);

/** Where the agent says the skill is. Codex shortens the folder to an alias such as r1/. */
function skillFolder(raw) {
  const full = (path, alias) => {
    const root = raw.match(new RegExp(`\`${alias}\` = \`([^\`]+)\``))?.[1];
    return root ? path.replace(alias, root) : path;
  };
  return [...raw.replaceAll('file://', '').matchAll(/[\w/.:~@+-]*\/find-packages(?=[/\s"'<)`,]|$)/g)]
    // A colon can be part of the folder (OpenCode V1 caches under "…@git+https:/github.com") or a label before it.
    .map(([path]) => [path.replace(/^[\w-]+:(?=[/~])/, '')])
    .map(([path]) => (/^r\d+\//.test(path) ? full(path, path.split('/')[0]) : path))
    .filter((path) => /^(\/(?!\/)|~\/)/.test(path))
    .at(-1);
}

/** Give every required argument a value the tool accepts. */
function fill(tool, wanted) {
  const args = { ...wanted };
  for (const name of tool.schema?.required || []) {
    if (name in args) continue;
    const s = tool.schema.properties?.[name] || {};
    if (s.enum) args[name] = s.enum[0];
    else if (s.type === 'boolean') args[name] = false;
    else if (/int|number/.test(s.type)) args[name] = 60000;
    else if (s.type === 'array') args[name] = [];
    else args[name] = /cwd|dir/i.test(name) ? LAB_PROJECT : 'lab test';
  }
  return args;
}

const callTool = (tool, keys, value) => {
  const properties = tool.schema?.properties || {};
  const key = keys.find((k) => properties[k]) || keys[0];
  return { name: tool.name, space: tool.space, args: fill(tool, { [key]: properties[key]?.type === 'array' ? ['bash', '-lc', value] : value }) };
};

function nextCall(tools, results, raw) {
  const skill = toolNamed(tools, SKILL_TOOLS);
  const shell = toolNamed(tools, SHELL_TOOLS);
  const run = (command) => shell && callTool(shell, ['command', 'cmd', 'CommandLine', 'script'], command);
  if (results === 0 && skill) return callTool(skill, ['skill', 'name', 'skill_name', 'skillName', 'command', 'id'], raw.match(/[\w.-]*stack-scout[\w.-]*:find-packages/)?.[0] || SKILL);
  // Agents without a skill tool let the model read the file.
  if (results === 0) return run(`cat ${skillFolder(raw)}/SKILL.md`);
  if (results === 1) return run(`cd ${LAB_PROJECT} && node ${skillFolder(raw)}/scripts/scout.mjs profile`);
  return undefined;
}

const DONE = 'LAB_DONE';
const protocols = [
  {
    matches: /\/messages$/,
    tools: (b) => (b.tools || []).map((t) => ({ name: t.name, schema: t.input_schema })),
    results: (b) => (b.messages || []).flatMap((m) => (Array.isArray(m.content) ? m.content : [])).filter((c) => c.type === 'tool_result').length,
    reply(b, id, call, out) {
      const block = call ? { type: 'tool_use', id: `toolu_${id}`, name: call.name, input: call.args } : { type: 'text', text: DONE };
      const stop_reason = call ? 'tool_use' : 'end_turn';
      const usage = { input_tokens: 10, output_tokens: 5 };
      const message = { id: `msg_${id}`, type: 'message', role: 'assistant', model: b.model, content: [block], stop_reason, stop_sequence: null, usage };
      if (!b.stream) return out.json(message);
      const send = (type, data) => out.event(type, { type, ...data });
      send('message_start', { message: { ...message, content: [], stop_reason: null } });
      send('content_block_start', { index: 0, content_block: call ? { ...block, input: {} } : { type: 'text', text: '' } });
      send('content_block_delta', { index: 0, delta: call ? { type: 'input_json_delta', partial_json: JSON.stringify(call.args) } : { type: 'text_delta', text: DONE } });
      send('content_block_stop', { index: 0 });
      send('message_delta', { delta: { stop_reason, stop_sequence: null }, usage });
      send('message_stop', {});
      return out.end();
    },
  },
  {
    matches: /\/chat\/completions$/,
    tools: (b) => (b.tools || []).map((t) => ({ name: t.function?.name, schema: t.function?.parameters })),
    results: (b) => (b.messages || []).filter((m) => m.role === 'tool').length,
    reply(b, id, call, out) {
      const tool_calls = call && [{ index: 0, id: `call_${id}`, type: 'function', function: { name: call.name, arguments: JSON.stringify(call.args) } }];
      const message = { role: 'assistant', content: call ? null : DONE, ...(call ? { tool_calls } : {}) };
      const finish_reason = call ? 'tool_calls' : 'stop';
      const usage = { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 };
      const base = { id, created: 1, model: b.model };
      if (!b.stream) return out.json({ ...base, object: 'chat.completion', choices: [{ index: 0, message, finish_reason }], usage });
      const chunk = { ...base, object: 'chat.completion.chunk' };
      out.event('', { ...chunk, choices: [{ index: 0, delta: message, finish_reason: null }] });
      out.event('', { ...chunk, choices: [{ index: 0, delta: {}, finish_reason }], usage });
      return out.end('data: [DONE]\n\n');
    },
  },
  {
    matches: /\/responses$/,
    tools: (b) => (b.tools || []).flatMap((t) => (t.type === 'namespace' ? (t.tools || []).map((u) => ({ name: u.name, schema: u.parameters, space: t.name })) : [{ name: t.name || t.type, schema: t.parameters }])),
    results: (b) => (Array.isArray(b.input) ? b.input : []).filter((x) => /_output$/.test(x.type)).length,
    reply(b, id, call, out) {
      const part = { type: 'output_text', text: DONE, annotations: [] };
      const item = call
        ? { type: 'function_call', id: `fc_${id}`, call_id: `call_${id}`, name: call.name, ...(call.space ? { namespace: call.space } : {}), arguments: JSON.stringify(call.args), status: 'completed' }
        : { type: 'message', id: `msg_${id}`, role: 'assistant', status: 'completed', content: [part] };
      const usage = { input_tokens: 10, input_tokens_details: { cached_tokens: 0 }, output_tokens: 5, output_tokens_details: { reasoning_tokens: 0 }, total_tokens: 15 };
      const response = { id: `resp_${id}`, object: 'response', created_at: 1, model: b.model, status: 'completed', output: [item], usage };
      if (!b.stream) return out.json(response);
      let sequence_number = 0;
      const send = (type, data) => { out.event(type, { type, sequence_number, ...data }); sequence_number += 1; };
      const at = { item_id: item.id, output_index: 0 };
      send('response.created', { response: { ...response, status: 'in_progress', output: [], usage: null } });
      send('response.output_item.added', { output_index: 0, item: { ...item, status: 'in_progress', ...(call ? { arguments: '' } : { content: [] }) } });
      if (call) {
        send('response.function_call_arguments.delta', { ...at, delta: item.arguments });
        send('response.function_call_arguments.done', { ...at, arguments: item.arguments });
      } else {
        send('response.content_part.added', { ...at, content_index: 0, part: { ...part, text: '' } });
        send('response.output_text.delta', { ...at, content_index: 0, delta: DONE });
        send('response.output_text.done', { ...at, content_index: 0, text: DONE });
        send('response.content_part.done', { ...at, content_index: 0, part });
      }
      send('response.output_item.done', { output_index: 0, item });
      send('response.completed', { response });
      return out.end();
    },
  },
  {
    matches: /generateContent$/i,
    tools: (b) => ((b.request || b).tools || []).flatMap((t) => t.functionDeclarations || []).map((t) => ({ name: t.name, schema: t.parametersJsonSchema || t.parameters })),
    results: (b) => ((b.request || b).contents || []).flatMap((c) => c.parts || []).filter((p) => p.functionResponse).length,
    reply(b, id, call, out, url) {
      const part = call ? { functionCall: { name: call.name, args: call.args } } : { text: DONE };
      const answer = { candidates: [{ index: 0, content: { role: 'model', parts: [part] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5, totalTokenCount: 15 }, modelVersion: 'lab' };
      if (!/stream/i.test(url)) return out.json(answer);
      out.event('', answer);
      return out.end();
    },
  },
];

const unzip = (buffer, encoding) => ({ gzip: zlib.gunzipSync, br: zlib.brotliDecompressSync, zstd: zlib.zstdDecompressSync }[encoding]?.(buffer) ?? buffer);

let count = 0;
http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = unzip(Buffer.concat(chunks), req.headers['content-encoding']).toString('utf8');
  const url = req.url.split('?')[0];
  const out = {
    json(value, status = 200) { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(value)); },
    event(type, value) {
      if (!res.headersSent) res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
      res.write(`${type ? `event: ${type}\n` : ''}data: ${JSON.stringify(value)}\n\n`);
    },
    end: (last) => res.end(last),
  };
  let body = {};
  try { body = JSON.parse(raw); } catch { /* a request without a body */ }
  const protocol = protocols.find((p) => p.matches.test(url));
  if (!protocol) {
    if (/count_?tokens/i.test(url)) return out.json({ input_tokens: 10, totalTokens: 10 });
    if (/\/models/.test(url)) return out.json({ object: 'list', data: [{ id: 'lab-model', object: 'model', owned_by: 'lab' }], models: [] });
    return out.json({}, req.method === 'HEAD' ? 200 : 404);
  }
  const plain = raw.replace(/\\[nrt]/g, ' ').replace(/\\\\/g, '\\').replace(/\\"/g, '"');
  const seen = letters(raw);
  const results = protocol.results(body);
  const call = nextCall(protocol.tools(body), results, plain);
  const description = seen.includes(DESCRIPTION) ? 'whole' : seen.includes(DESCRIPTION.slice(0, 30)) ? 'start' : 'no';
  appendFileSync(LAB_LOG, `${JSON.stringify({ url, results, description, body: seen.includes(BODY), call: call && { name: call.name, args: call.args } })}\n`);
  count += 1;
  return protocol.reply({ ...body, model: body.model || 'lab-model' }, `lab${count}`, call, out, url);
}).listen(8080, '127.0.0.1');
