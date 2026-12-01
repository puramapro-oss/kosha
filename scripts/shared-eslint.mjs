import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const root = fileURLToPath(new URL('../', import.meta.url))
const pinned = JSON.parse(await readFile(new URL('../tooling/shared-packages.lock.json', import.meta.url), 'utf8'))
const run = promisify(execFile)
const filenames = ['package.json', 'index.mjs']

async function githubFile(repository, commit, sourcePath) {
  try {
    const { stdout } = await run('gh', ['api', '--hostname', 'github.com',
      '-H', 'Accept: application/vnd.github.raw+json', `repos/${repository}/contents/${sourcePath}?ref=${commit}`,
    ], { encoding: 'buffer', maxBuffer: 64 * 1024, timeout: 30000 })
    return stdout
  } catch {
    throw new Error(`Le preset ESLint nécessite un accès GitHub en lecture à ${repository}. Authentifiez gh ou définissez PURAMA_SHARED_SOURCE vers une copie du dépôt.`)
  }
}

async function readIfPresent(file) {
  try { return await readFile(file) } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}

function verifiedModule(files, manifest) {
  for (const name of filenames) {
    const bytes = files[name]
    const entry = manifest.files.find(file => file.path === `packages/eslint-config-purama/${name}`)
    if (!Buffer.isBuffer(bytes) || bytes.length !== entry?.bytes ||
        createHash('sha256').update(bytes).digest('hex') !== entry.sha256) {
      return null
    }
  }
  return files['index.mjs']
}

function requireVerified(files, manifest) {
  const code = verifiedModule(files, manifest)
  if (!code) throw new Error('Empreinte du preset ESLint incorrecte.')
  return code
}

async function localFiles(directory) {
  const entries = await Promise.all(filenames.map(async name => [name, await readIfPresent(path.join(directory, name))]))
  return Object.fromEntries(entries)
}

export async function loadSharedEslint({ project = root, manifest = pinned, fetchFile = githubFile,
  sourceRoot = process.env.PURAMA_SHARED_SOURCE } = {}) {
  if (manifest.schemaVersion !== 1 || manifest.repository !== 'puramapro-oss/purama-master' ||
      !/^[a-f0-9]{40}$/.test(manifest.commit) || manifest.files.length !== filenames.length) {
    throw new Error('Manifeste du preset ESLint invalide.')
  }

  // Seuls les deux fichiers du paquet verrouillé sont lus, y compris dans un workspace existant.
  const local = await localFiles(path.join(sourceRoot || path.resolve(project, '..'), 'packages', 'eslint-config-purama'))
  let code = sourceRoot ? requireVerified(local, manifest) : verifiedModule(local, manifest)
  if (!code) {
    const directory = path.join(project, 'node_modules', '.cache', 'purama-eslint')
    const cacheFile = path.join(directory, manifest.commit + '.json')
    const cached = await readIfPresent(cacheFile)
    if (cached) {
      const snapshot = JSON.parse(cached.toString('utf8'))
      code = requireVerified(Object.fromEntries(filenames.map(name => [name, Buffer.from(snapshot[name], 'base64')])), manifest)
    } else {
      const files = {}
      for (const name of filenames) {
        files[name] = await fetchFile(manifest.repository, manifest.commit, `packages/eslint-config-purama/${name}`)
      }
      code = requireVerified(files, manifest)
      // Une écriture atomique permet à deux processus ESLint de partager le cache.
      await mkdir(directory, { recursive: true, mode: 0o700 })
      const staging = await mkdtemp(path.join(directory, '.prepare-'))
      try {
        const snapshot = Object.fromEntries(filenames.map(name => [name, files[name].toString('base64')]))
        const tempFile = path.join(staging, 'source.json')
        await writeFile(tempFile, JSON.stringify(snapshot), { mode: 0o600, flag: 'wx' })
        await rename(tempFile, cacheFile)
      } finally {
        await rm(staging, { recursive: true, force: true })
      }
    }
  }
  // Ce preset ESM autonome est évalué à partir des octets dont l’empreinte vient d’être vérifiée.
  const { default: preset } = await import(`data:text/javascript;base64,${code.toString('base64')}`)
  return preset
}
