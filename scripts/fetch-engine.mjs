#!/usr/bin/env node
// Download the pinned DNPSoup release bundle and unpack it for packaging.
//
//   node scripts/fetch-engine.mjs macos-arm64 build/native/stage/arm64
//
// The version and each bundle's SHA-256 are pinned in package.json under
// "dnpsoupEngine"; a download that does not match is refused. The destination
// is replaced with the bundle's files (dnpsoup_exec, its libraries, licenses).
import { execFileSync } from 'child_process'
import { createHash } from 'crypto'
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const RELEASES = 'https://github.com/cyang019/dnpsoup/releases/download'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function fail (message) {
  console.error(message)
  process.exit(1)
}

const [platform, destination] = process.argv.slice(2)
if (!platform || !destination || process.argv.length > 4) {
  fail('Usage: node scripts/fetch-engine.mjs <platform> <destination>')
}
const { version, sha256 } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')).dnpsoupEngine
if (!sha256[platform]) fail(`No pinned DNPSoup bundle for ${platform}; pinned: ${Object.keys(sha256).join(', ')}`)

const name = `dnpsoup-${version}-${platform}`
const url = `${RELEASES}/v${version}/${name}.tar.gz`
const response = await fetch(url)
if (!response.ok) fail(`Could not download ${url}: HTTP ${response.status}`)
const data = Buffer.from(await response.arrayBuffer())
const digest = createHash('sha256').update(data).digest('hex')
if (digest !== sha256[platform]) fail(`${name}.tar.gz has SHA-256 ${digest}, pinned ${sha256[platform]}`)

// unpack beside the destination so the final rename stays on one file system
mkdirSync(path.dirname(path.resolve(destination)), { recursive: true })
const temp = mkdtempSync(path.join(path.dirname(path.resolve(destination)), '.dnpsoup-engine-'))
try {
  const archive = path.join(temp, `${name}.tar.gz`)
  writeFileSync(archive, data)
  // unpack only plain paths inside the bundle folder
  for (const entry of execFileSync('tar', ['-tzf', archive], { encoding: 'utf8' }).split('\n').filter(Boolean)) {
    if (entry !== `${name}/` && (!entry.startsWith(`${name}/`) || entry.split('/').includes('..'))) {
      throw new Error(`${name}.tar.gz has an unexpected path: ${entry}`)
    }
  }
  execFileSync('tar', ['-xzf', archive, '-C', temp])
  if (!statSync(path.join(temp, name, 'dnpsoup_exec')).isFile()) {
    throw new Error(`${name}.tar.gz has no dnpsoup_exec`)
  }
  rmSync(destination, { recursive: true, force: true })
  renameSync(path.join(temp, name), destination)
} catch (error) {
  process.exitCode = 1
  console.error(error.message)
} finally {
  rmSync(temp, { recursive: true, force: true })
}
if (!process.exitCode) console.log(`DNPSoup ${version} (${platform}) is in ${destination}`)
