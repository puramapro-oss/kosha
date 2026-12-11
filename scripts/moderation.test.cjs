const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')

// Execute the actual moderation module; only the external AI transport is substituted.
const source = fs.readFileSync(path.join(__dirname, '../src/lib/moderation.ts'), 'utf8')
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText
function loadModeration(fixture) {
  const exports = {}
  const mockedRequire = (name) => {
    assert.equal(name, './claude')
    return { MODEL_FAST: 'fixture', askAriaJSON: async () => {
      if (fixture instanceof Error) throw fixture
      return fixture
    } }
  }
  vm.runInNewContext(js, { exports, require: mockedRequire, console: { error() {} } })
  return exports.moderatePost
}
for (const [name, fixture] of [
  ['null', null], ['array', []], ['string score', { score: '0', reason: 'ok', categories: [] }],
  ['NaN', { score: NaN, reason: 'ok', categories: [] }],
  ['out of range', { score: -1, reason: 'ok', categories: [] }],
  ['non-string reason', { score: 5, reason: 42, categories: [] }],
  ['missing categories', { score: 5, reason: 'ok' }],
  ['non-string category', { score: 5, reason: 'ok', categories: [42] }],
]) test(`invalid response: ${name}`, async () => {
  const result = await loadModeration(fixture)('Bonjour tout le monde')
  assert.equal(result.status, 'pending_review')
  assert.equal(result.score, 50)
  assert.ok(result.categories.includes('ai_invalid_response'))
})
for (const [score, status] of [[0, 'published'], [29, 'published'], [30, 'pending_review'], [69, 'pending_review'], [70, 'blocked'], [100, 'blocked']]) {
  test(`valid score ${score}`, async () => {
    assert.equal((await loadModeration({ score, reason: 'motif', categories: [] })('Bonjour tout le monde')).status, status)
  })
}
test('provider failure', async () => {
  assert.equal((await loadModeration(new Error('fixture failure'))('Bonjour tout le monde')).status, 'pending_review')
})
