import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { loadSharedEslint } from './shared-eslint.mjs'

async function fixture(t) {
  const folder = await mkdtemp(path.join(tmpdir(), 'kosha-preset-'))
  t.after(() => rm(folder, { recursive: true, force: true }))
  const project = path.join(folder, 'app')
  const files = {
    'package.json': Buffer.from('{"name":"@purama/eslint-config","type":"module"}'),
    'index.mjs': Buffer.from('export default [{ rules: { eqeqeq: "error" } }]'),
  }
  const manifest = {
    schemaVersion: 1, repository: 'puramapro-oss/purama-master', commit: '1'.repeat(40),
    files: Object.entries(files).map(([name, bytes]) => ({
      path: 'packages/eslint-config-purama/' + name, bytes: bytes.length,
      sha256: createHash('sha256').update(bytes).digest('hex'),
    })),
  }
  const requests = []
  async function fetchFile(repository, commit, sourcePath) {
    requests.push([repository, commit, sourcePath])
    return files[path.basename(sourcePath)]
  }
  return { folder, files, requests, options: { project, manifest, fetchFile, sourceRoot: '' } }
}

test('le clone autonome récupère les fichiers verrouillés une fois puis vérifie le cache hors ligne', async t => {
  const { requests, options } = await fixture(t)
  const { repository, commit, files } = options.manifest
  const expected = [{ rules: { eqeqeq: 'error' } }]
  assert.deepEqual(await loadSharedEslint(options), expected)
  assert.deepEqual(requests, files.map(file => [repository, commit, file.path]))
  const offline = { ...options, fetchFile: () => assert.fail('réseau inattendu') }
  assert.deepEqual(await loadSharedEslint(offline), expected)
  const cache = path.join(options.project, 'node_modules/.cache/purama-eslint', commit + '.json')
  const snapshot = JSON.parse(await readFile(cache, 'utf8'))
  snapshot['index.mjs'] = Buffer.from('throw new Error("ne doit pas être évalué")').toString('base64')
  await writeFile(cache, JSON.stringify(snapshot))
  await assert.rejects(loadSharedEslint(offline), /Empreinte/)
})

test('aucun code non vérifié n’est accepté depuis GitHub ou une source explicite', async t => {
  const { folder, files, options } = await fixture(t)
  const source = path.join(folder, 'packages', 'eslint-config-purama')
  await mkdir(source, { recursive: true })
  for (const [name, bytes] of Object.entries(files)) await writeFile(path.join(source, name), bytes)
  const offline = { ...options, fetchFile: () => assert.fail('réseau inattendu') }
  assert.deepEqual(await loadSharedEslint({ ...offline, sourceRoot: folder }), [{ rules: { eqeqeq: 'error' } }])
  await writeFile(path.join(source, 'index.mjs'), 'throw new Error("ne doit pas être évalué")')
  await assert.rejects(loadSharedEslint({ ...offline, sourceRoot: folder }), /Empreinte/)
  await assert.rejects(loadSharedEslint({ ...options, fetchFile: () => Buffer.from('invalide') }), /Empreinte/)
})
