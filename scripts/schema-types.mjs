// Writes src/shared/dnpsoup-input.ts, the TypeScript types of schema/dnpsoup-input.schema.json.
// `npm run schema:types` regenerates it; tests/main/schema.test.ts fails when it is out of date.
import { readFile, writeFile } from 'node:fs/promises'
import { compile } from 'json-schema-to-typescript'

const schemaFile = new URL('../schema/dnpsoup-input.schema.json', import.meta.url)
export const typesFile = new URL('../src/shared/dnpsoup-input.ts', import.meta.url)

const constraintOnly = new Set(['required', 'not', 'maxProperties', 'minProperties', 'properties'])

// Types only need shapes. Drop the rules that only constrain which keys appear
// together (they compile to `unknown` maps), and titles below the named
// definitions (they compile to aliases such as `Id11`).
function forTypes (node, named = false) {
  if (Array.isArray(node)) return node.map(item => forTypes(item))
  if (!node || typeof node !== 'object') return node
  const out = {}
  for (const [key, value] of Object.entries(node)) {
    if (key === 'title' && !named) continue
    if (key === 'discriminator' || key === 'dependentRequired' || key === 'not') continue
    if (['allOf', 'anyOf', 'oneOf'].includes(key)) {
      const shapes = value.filter(branch => !Object.keys(branch).every(k => constraintOnly.has(k)) ||
        Object.keys(branch).length === 0)
      if (shapes.length === 0) continue
      out[key] = forTypes(shapes)
      continue
    }
    // A description beside a $ref would make a copy of the referenced type.
    if (key === 'description' && '$ref' in node) continue
    if (key === '$defs') {
      out[key] = Object.fromEntries(Object.entries(value).map(([name, def]) => [name, forTypes(def, true)]))
      continue
    }
    out[key] = forTypes(value)
  }
  return out
}

export async function generateTypes () {
  const schema = JSON.parse(await readFile(schemaFile, 'utf8'))
  const body = await compile(forTypes(schema, true), 'DnpsoupInput', {
    additionalProperties: false,
    bannerComment: '',
    format: true,
    strictIndexSignatures: true
  })
  return '// Generated from schema/dnpsoup-input.schema.json by scripts/schema-types.mjs.\n' +
    '// Do not edit; run `npm run schema:types`.\n\n' + body
}

// `--check` fails, writing nothing, when the committed file is out of date.
if (import.meta.url === `file://${process.argv[1]}`) {
  const types = await generateTypes()
  if (!process.argv.includes('--check')) {
    await writeFile(typesFile, types)
  } else if ((await readFile(typesFile, 'utf8')) !== types) {
    console.error('src/shared/dnpsoup-input.ts is out of date; run `npm run schema:types`.')
    process.exitCode = 1
  }
}
