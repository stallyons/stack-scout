// What the lab knows about each agent. All commands run in bash, in an empty Node project.
//   get, version       install the agent's command line and print its version
//   validate           the agent's own check of the package, when it has one
//   install, github    install the plugin from $DIR (a local copy), or from GitHub as the README says
//   list               must print the name of the plugin or the skill
//   configure, env     point the agent at the fake model server
//   run                one request without a person
//   login              why the lab has to stop before the plugin runs
const MODEL = 'http://127.0.0.1:8080';
const ASK = '"find packages for this project"';
const REPO = 'stallyons/stack-scout';
const URL = `https://github.com/${REPO}`;
const PLUGIN = 'stack-scout@stack-scout';
const FROM_GIT = `stack-scout@git+${URL}.git`;

const write = (file, text) => `mkdir -p "$(dirname ${file})"; cat > ${file} <<'C'\n${text}\nC\n`;
const json = (file, value) => write(file, JSON.stringify(value, null, 2));
/** Merge JSON into a settings file the agent may have written already. */
const merge = (file, value) => `${json('/tmp/merge.json', value)}node /lab/merge.mjs ~/${file} /tmp/merge.json`;

const marketplace = (cli, add = 'install', url = REPO) => ({
  install: `${cli} plugin marketplace add $DIR && ${cli} plugin ${add} ${PLUGIN}`,
  github: `${cli} plugin marketplace add ${url} && ${cli} plugin ${add} ${PLUGIN}`,
});

const openCode1 = (plugin) => json('opencode.json', {
  plugin: [plugin],
  model: 'lab/lab-model',
  autoupdate: false,
  provider: { lab: { npm: '@ai-sdk/openai-compatible', name: 'lab', options: { baseURL: `${MODEL}/v1`, apiKey: 'dummy' }, models: { 'lab-model': { name: 'lab', tool_call: true } } } },
});

const openCode2 = (plugin) => json('opencode.json', {
  plugins: [plugin],
  model: 'lab/lab-model',
  providers: { lab: { name: 'lab', package: '@ai-sdk/openai-compatible', settings: { baseURL: `${MODEL}/v1`, apiKey: 'dummy' }, models: { 'lab-model': { name: 'lab', capabilities: { tools: true, input: ['text'], output: ['text'] }, limit: { context: 200000, output: 8000 } } } } },
});

const gemini = (source) => `${merge('.gemini/settings.json', { security: { auth: { selectedType: 'gemini-api-key' } } })}; yes y | gemini extensions install ${source} --consent --skip-settings`;

// Kimi installs plugins only inside its terminal interface.
const kimi = (source) => `${write('~/.kimi-code/config.toml', `default_model = "lab"
[providers.lab]
type = "openai"
base_url = "${MODEL}/v1"
api_key = "dummy"
[models.lab]
provider = "lab"
model = "lab-model"
max_context_size = 200000
capabilities = ["tool_use"]`)}env -u CI python3 /lab/terminal.py 8 "<until:Trust this project>" "<enter>" "<until:context:>" "<wait>" "/plugins install ${source}" "<wait>" "<down>" "<enter>" "<wait>" "/plugins list" -- kimi
grep -q stack-scout ~/.kimi-code/plugins/installed.json`;

export const agents = {
  claude: {
    name: 'Claude Code',
    get: 'npm i -g @anthropic-ai/claude-code',
    version: 'claude --version',
    validate: 'claude plugin validate $DIR --strict',
    ...marketplace('claude'),
    list: 'claude plugin details stack-scout',
    env: { ANTHROPIC_BASE_URL: MODEL, ANTHROPIC_API_KEY: 'dummy', DISABLE_AUTOUPDATER: '1', CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1' },
    run: `claude -p ${ASK} --allowedTools "Bash Skill"`,
  },
  codex: {
    name: 'OpenAI Codex',
    get: 'npm i -g @openai/codex',
    version: 'codex --version',
    ...marketplace('codex', 'add'),
    list: 'codex plugin list',
    env: { LAB_KEY: 'dummy' },
    configure: `printf '%s\\n' 'model = "lab-model"' 'model_provider = "lab"' | cat - ~/.codex/config.toml > /tmp/c && mv /tmp/c ~/.codex/config.toml
printf '%s\\n' '' '[model_providers.lab]' 'name = "lab"' 'base_url = "${MODEL}/v1"' 'env_key = "LAB_KEY"' 'wire_api = "responses"' >> ~/.codex/config.toml`,
    run: `codex exec --skip-git-repo-check --dangerously-bypass-approvals-and-sandbox ${ASK}`,
  },
  gemini: {
    name: 'Gemini CLI',
    get: 'npm i -g @google/gemini-cli',
    version: 'gemini --version',
    validate: 'gemini extensions validate $DIR',
    install: gemini('$DIR'),
    github: gemini(URL),
    list: 'gemini skills list --all',
    env: { GEMINI_API_KEY: 'dummy', GOOGLE_GEMINI_BASE_URL: MODEL },
    run: `gemini --skip-trust -y -m gemini-2.5-flash -p ${ASK}`,
  },
  copilot: {
    name: 'GitHub Copilot CLI',
    get: 'npm i -g @github/copilot',
    version: 'copilot --version',
    ...marketplace('copilot'),
    list: 'copilot skill list',
    env: { COPILOT_OFFLINE: 'true', COPILOT_PROVIDER_BASE_URL: `${MODEL}/v1`, COPILOT_PROVIDER_API_KEY: 'dummy', COPILOT_MODEL: 'lab-model' },
    run: `copilot -p ${ASK} --allow-all-tools --allow-all-paths`,
  },
  antigravity: {
    name: 'Google Antigravity CLI',
    get: 'curl -fsSL https://antigravity.google/cli/install.sh | bash',
    version: 'agy --version',
    validate: 'agy plugin validate $DIR',
    install: 'agy plugin install $DIR',
    github: `agy plugin install ${URL}`,
    list: 'agy plugin list',
    env: { GEMINI_API_KEY: 'dummy', GOOGLE_GEMINI_BASE_URL: MODEL },
    configure: merge('.gemini/antigravity-cli/settings.json', { modelProvider: 'gemini' }),
    run: `agy -p ${ASK} --dangerously-skip-permissions`,
  },
  opencode: {
    name: 'OpenCode V1',
    get: 'npm i -g opencode-ai',
    version: 'opencode --version',
    install: openCode1('/plug/stack-scout'),
    github: openCode1(FROM_GIT),
    list: 'opencode debug skill',
    run: `opencode run ${ASK}`,
  },
  opencode2: {
    name: 'OpenCode V2',
    get: 'npm i -g @opencode/cli',
    version: 'opencode --version',
    install: openCode2('/plug/stack-scout'),
    github: openCode2(FROM_GIT),
    // Its background service loads plugins after the first answer, so ask more than once.
    list: 'for i in $(seq 12); do r=$(opencode api skill.list --param "location[directory]=$PWD"); case "$r" in *find-packages*) break;; esac; sleep 5; done; echo "$r"',
    run: `opencode run --auto ${ASK}`,
  },
  pi: {
    name: 'Pi',
    get: 'npm i -g --ignore-scripts @earendil-works/pi-coding-agent',
    version: 'pi --version',
    install: 'pi install $DIR',
    github: `pi install git:github.com/${REPO}`,
    list: 'pi list',
    configure: json('~/.pi/agent/models.json', { providers: { lab: { baseUrl: `${MODEL}/v1`, api: 'openai-completions', apiKey: 'dummy', models: [{ id: 'lab-model' }] } } }),
    run: `pi --provider lab --model lab-model -p ${ASK}`,
  },
  hermes: {
    name: 'Hermes Agent',
    get: 'curl -fsSL https://hermes-agent.nousresearch.com/install.sh | bash -s -- --non-interactive --skip-browser --skip-computer-use --no-gateway-service',
    version: 'hermes --version',
    validate: 'hermes plugins validate $DIR',
    install: 'hermes plugins install file://$DIR --enable',
    github: `hermes plugins install ${REPO} --enable`,
    list: 'hermes plugins list',
    configure: `python3 - <<'P'
import os, re
p = os.path.expanduser('~/.hermes/config.yaml')
s = open(p).read() if os.path.exists(p) else ''
s = re.sub(r'^model:.*(?:\\n[ \\t]+.*)*\\n?', '', s, flags=re.M)
open(p, 'w').write('model:\\n  default: lab-model\\n  provider: custom\\n  base_url: ${MODEL}/v1\\n  api_key: dummy\\n  context_length: 200000\\n' + s)
P`,
    run: `hermes chat --yolo -q ${ASK}`,
  },
  kimi: {
    name: 'Kimi Code',
    get: 'npm i -g @moonshot-ai/kimi-code',
    version: 'kimi --version',
    install: kimi('$DIR'),
    github: kimi(URL),
    list: 'cat ~/.kimi-code/plugins/installed.json',
    run: `kimi -p ${ASK}`,
  },
  muse: {
    name: 'Muse',
    get: 'curl -fsSL https://dev.meta.ai/install.sh | bash',
    version: 'muse --version',
    validate: 'muse plugins validate $DIR',
    install: 'muse plugins install $DIR && muse plugins approve stack-scout',
    github: `git clone -q ${URL}.git /tmp/stack-scout && muse plugins install /tmp/stack-scout && muse plugins approve stack-scout`,
    list: 'muse skills list',
    env: { META_API_KEY: 'dummy' },
    configure: merge('.config/muse/settings.json', { schema_version: 1, provider: 'meta', model: 'muse-spark-1.3', telemetry: { enabled: false }, endpoint_transport: { base_url: `${MODEL}/v1` } }),
    run: `muse exec --yolo ${ASK}`,
  },
  grok: {
    name: 'Grok Build',
    get: 'curl -fsSL https://x.ai/cli/unified/install.sh | bash',
    version: 'grok --version',
    validate: 'grok plugin validate $DIR',
    install: 'grok plugin install $DIR --trust && grok plugin enable stack-scout',
    github: `grok plugin marketplace add ${REPO} && grok plugin install stack-scout --trust && grok plugin enable stack-scout`,
    list: 'grok plugin details stack-scout',
    configure: `mkdir -p ~/.grok; printf '%s\\n' '' '[model.lab]' 'model = "lab-model"' 'base_url = "${MODEL}/v1"' 'name = "lab"' 'api_key = "dummy"' 'api_backend = "chat_completions"' 'context_window = 200000' >> ~/.grok/config.toml`,
    run: `grok -p ${ASK} -m lab --always-approve`,
  },
  droid: {
    name: 'Factory Droid',
    get: 'npm i -g droid',
    version: 'droid --version',
    ...marketplace('droid', 'install', URL),
    list: 'droid plugin list',
    configure: merge('.factory/settings.json', { customModels: [{ id: 'custom:lab', model: 'lab-model', displayName: 'lab', baseUrl: `${MODEL}/v1`, apiKey: 'dummy', provider: 'generic-chat-completion-api', maxOutputTokens: 4096 }] }),
    run: `droid exec --auto high -m custom:lab ${ASK}`,
  },
  qwen: {
    name: 'Qwen Code',
    get: 'npm i -g @qwen-code/qwen-code',
    version: 'qwen --version',
    install: 'qwen extensions install $DIR:stack-scout --consent',
    github: `qwen extensions install ${REPO}:stack-scout --consent`,
    list: 'qwen extensions list',
    env: { OPENAI_API_KEY: 'dummy', OPENAI_BASE_URL: `${MODEL}/v1`, OPENAI_MODEL: 'lab-model' },
    run: `qwen --auth-type openai -y -p ${ASK}`,
  },
  skills: {
    name: 'skills installer (npx skills)',
    get: 'npm i -g skills',
    version: 'skills --version',
    install: "skills add $DIR --skill '*' --agent claude-code codex cursor gemini-cli opencode -y --copy",
    github: `skills add ${REPO} --skill '*' --agent claude-code codex cursor gemini-cli opencode -y --copy`,
    list: 'skills list',
    env: { DISABLE_TELEMETRY: '1' },
  },
  cursor: {
    name: 'Cursor CLI',
    get: 'curl -fsSL https://cursor.com/install | bash',
    version: 'cursor-agent --version',
    login: 'plugin commands and custom models need a Cursor account',
  },
  devin: {
    name: 'Devin CLI',
    get: 'curl -fsSL https://cli.devin.ai/install.sh | bash',
    version: 'devin --version',
    list: 'mkdir -p .agents/skills && cp -r $DIR/skills/* .agents/skills/ && devin skills list',
    login: 'plugin commands need a Devin account, so this run only lists the skill, copied into the project; the README has the result of the test by hand',
  },
};
