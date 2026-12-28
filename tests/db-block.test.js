// Elvin və Orxanın baza bloku: hook əmrini agent faylından götürüb Claude-un göndərdiyi JSON ilə işlədir.
// İşlətmək: node --test tests/db-block.test.js   (Windows-da Git Bash lazımdır)
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { spawnSync } = require('child_process');

const DIR = process.env.AGENTS_DIR || path.join(__dirname, '..', '1-claude', 'agents');
const BASH = process.platform === 'win32' ? ['C:/Program Files/Git/bin/bash.exe', `${process.env.LOCALAPPDATA}/Programs/Git/bin/bash.exe`].find(fs.existsSync) || 'bash' : 'bash';
const hookOf = agent => {
  const lines = fs.readFileSync(path.join(DIR, agent + '.md'), 'utf8').split(/\r?\n/), i = lines.findIndex(l => /command: >-$/.test(l));
  const body = lines.slice(i + 1); return body.slice(0, body.indexOf('---')).map(l => l.trim()).join(' ');
};
const run = (agent, command, tool = 'Bash') => spawnSync(BASH, ['-c', hookOf(agent)], { input: JSON.stringify({ tool_name: tool, tool_input: { command, description: 'sqlplus haqqında' } }), encoding: 'utf8' });

const BLOCK = ['cd app\nsqlplus x', 'sql u@db', '/opt/bin/sqlplus x',      // tapşırıqdakı nümunələr
  'sqlplus', 'cd app\r\nsqlplus x', 'cd app &&\tsqlplus x', 'a && sqlplus x', 'a; psql -c 1', 'echo "select 1" | sqlplus x', 'SQLPLUS.EXE x',
  '"C:\\Program Files\\ora\\sqlplus.exe" x', '& "C:\\ora\\bin\\sqlplus.exe" x', 'C:\\new\\sqlplus x', 'NLS_LANG=AZ sqlplus x', 'bash -c "sqlplus x"', "bash -c 'sqlplus x'", 'x=$(sqlplus x)'];
const PASS = ['grep -rn sqlplus docs/', 'cat src/mysql/config.ts', 'npm test',      // tapşırıqdakı nümunələr
  'cat a.sql', 'cd sql', 'ls sql/', './sql/run.sh', 'git log -- mysql', 'node sql.js', 'npm run sql:lint', 'mysqlx-lint', 'cat C:\\\\nsql', 'printf "a\\\\nsqlplus"'];
for (const agent of ['developer', 'app-developer']) {
  for (const c of BLOCK) test(`${agent}: bloklanır ${JSON.stringify(c)}`, () => { const r = run(agent, c); assert.equal(r.status, 2, r.stderr); assert.match(r.stderr, /bağlıdır/); });
  for (const c of PASS) test(`${agent}: keçir ${JSON.stringify(c)}`, () => { const r = run(agent, c); assert.equal(r.status, 0, r.stderr); assert.equal(r.stderr, ''); });
}
test('hər iki blok eynidir', () => assert.equal(hookOf('developer').replace('Elvin', ''), hookOf('app-developer').replace('Orxan', '')));
