// Built-in fallback templates. They are used only when a file under templates/ is missing,
// so the CLI and its tests work without the content templates. Keys are paths under templates/.

const triggers = () => {
  const pos = [
    'I need help with {{displayName}}: walk me through it for my current project.',
    'Can you use {{name}} to handle this task in the repository I have open?',
    'Set up {{displayName}} for this codebase and tell me what you changed.',
    'Run the {{name}} workflow on the files in src/ and summarise the result.',
    'My teammate said {{displayName}} handles this; please apply it here.',
    'Use the {{name}} procedure on this folder and report anything that fails.',
    'Apply {{displayName}} to the change I just made and check it is complete.',
    'Do the {{name}} steps for this repo, then verify the output.',
    'Help me get {{displayName}} working end to end on this project.',
    'Please follow {{name}} for this request and show me the final output.',
  ];
  const neg = [
    'What is the capital of France?',
    'Write a haiku about autumn leaves.',
    'Explain the difference between TCP and UDP in two sentences.',
    'Convert 30 degrees Celsius to Fahrenheit.',
    'Summarise the plot of Hamlet in one paragraph.',
    'Fix the typo in this sentence: teh cat sat on the mat.',
    'What time zone is Tokyo in?',
    'Suggest three names for a pet goldfish.',
    'Translate good morning into Spanish.',
    'How many days are there in a leap year?',
  ];
  const rows = [...pos.map((q) => ({ query: q, should_trigger: true })), ...neg.map((q) => ({ query: q, should_trigger: false }))];
  return JSON.stringify(rows, null, 2) + '\n';
};

const MIT = `MIT License

Copyright (c) {{year}} {{authorName}}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;

export const FALLBACKS = {
  'skill/SKILL.md.tmpl': `---
name: {{name}}
description: "{{description}}"
license: {{license}}
metadata:
  version: "{{version}}"
  author: "{{authorName}}"
---

# {{displayName}}

State in one or two sentences what this skill achieves.

## When to use
- When the user asks for {{displayName}}.
- Don't use for: unrelated general questions.

## Procedure
1. **Understand the request.** Confirm the inputs you need.
2. **Do the work.** Follow the project conventions.
3. **Verify.** Check the result before reporting.

## Verification
- The output exists and matches the request.
`,
  'skill/evals/triggers.json.tmpl': triggers(),
  'skill/evals/evals.json.tmpl': JSON.stringify(
    [
      { prompt: 'Use {{name}} on a small example and show the result.', expected: 'The skill runs its procedure and reports a verified result.' },
      { prompt: 'Apply {{name}} when an input is missing.', expected: 'The skill asks for the missing input instead of guessing.' },
      { prompt: 'Run {{name}} and verify the output.', expected: 'The skill performs the verification step and states the outcome.' },
    ],
    null,
    2,
  ) + '\n',
  'skill/references/README.md.tmpl': `# References for {{name}}

Put files here that the agent reads only when needed. Link each one from SKILL.md with a
"read when" note. Keep them one level deep (references/<file>.md).
`,
  'agent/agent.md.tmpl': `---
name: {{name}}
description: "{{description}}"
---

You are {{displayName}}. Describe the one job this agent does, its inputs and the output it returns.
`,
  'command/command.md.tmpl': `---
description: "{{description}}"
---

Describe what the command should do with the user's input: $ARGUMENTS
`,
  'mcp/servers.json.tmpl': `{
  "{{name}}": {
    "type": "stdio",
    "command": "node",
    "args": ["\${PLUGIN_ROOT}/servers/{{name}}.mjs"]
  }
}
`,
  'hook/claude.hooks.json.tmpl': `{
  "hooks": {
    "{{event}}": [
      {
{{#if matcher}}        "matcher": "{{matcher}}",
{{/if}}        "hooks": [
          {
            "type": "command",
            "command": "node \\"\${CLAUDE_PLUGIN_ROOT}/scripts/hooks/{{script}}.mjs\\"",
            "timeout": 30
          }
        ]
      }
    ]
  }
}
`,
  'project/README.md.tmpl': `# {{displayName}}

{{description}}

## Install

{{installSection}}

## Targets

{{targetsList}}

## Development

\`\`\`bash
npm run generate      # regenerate every target from src/
npm run validate   # strict checks
npm run release -- patch
\`\`\`

## License

{{license}}. See LICENSE.
`,
  'project/CHANGELOG.md.tmpl': `# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [{{version}}] - {{date}}
### Added
- Initial release.
`,
  'project/LICENSE.tmpl': MIT,
  'project/SECURITY.md.tmpl': `# Security policy

Report a vulnerability privately through GitHub security advisories on {{repository}}.
Do not open a public issue for security problems.
`,
  'project/gitignore.tmpl': `node_modules/
evals/results/
*.log
.DS_Store
`,
  'project/context.md.tmpl': `# {{displayName}}

{{description}}
`,
  'project/github/validate.yml.tmpl': `name: validate
on:
  push:
  pull_request:
jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: node tools/aipsb/bin/aipsb.mjs build --check
      - run: node tools/aipsb/bin/aipsb.mjs validate --strict
`,
  'project/gitattributes.tmpl': `# Hook scripts are parsed by bash (and run-hook.cmd also by cmd.exe): keep LF line endings on every OS.
hooks/session-start text eol=lf
hooks/run-hook.cmd text eol=lf
*.sh text eol=lf
*.md text eol=lf
*.json text eol=lf
*.js text eol=lf
*.mjs text eol=lf
*.ts text eol=lf
*.py text eol=lf
*.png binary
`,
};
