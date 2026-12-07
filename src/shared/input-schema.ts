// Checks a DNPSOUP input against the shared JSON Schema (schema/, copied from
// dnpsoup-python) and describes each problem in a line a person can act on.

import Ajv2020 from 'ajv/dist/2020'
import type { ErrorObject } from 'ajv'
import inputSchema from '../../schema/dnpsoup-input.schema.json'

export type { DNPSOUPInput as DnpsoupInput } from './dnpsoup-input'

export const schemaVersion: string = (inputSchema as Record<string, unknown>)['x-dnpsoup-schema-version'] as string

type Node = Record<string, any>

// `discriminator` + `oneOf` picks a branch by a tag such as `task`. Ajv would
// report every branch's errors; rewriting it as "tag must be one of ..." plus
// an if/then per tag reports only the branch the tag names. Both accept the
// same inputs: every branch requires the tag and allows only its own values.
function followDiscriminators (node: unknown): unknown {
  if (Array.isArray(node)) return node.map(followDiscriminators)
  if (!node || typeof node !== 'object') return node
  const out: Node = {}
  for (const [key, value] of Object.entries(node)) out[key] = followDiscriminators(value)
  if (!out.discriminator) return out
  const { propertyName: tag, mapping } = out.discriminator as { propertyName: string, mapping: Record<string, string> }
  delete out.discriminator
  delete out.oneOf
  const byTarget = new Map<string, string[]>()
  for (const [value, target] of Object.entries(mapping)) {
    byTarget.set(target, [...(byTarget.get(target) || []), value])
  }
  return {
    ...out,
    type: 'object',
    required: [tag],
    properties: { [tag]: { enum: Object.keys(mapping) } },
    allOf: [...byTarget].map(([target, values]) => ({
      if: { properties: { [tag]: { enum: values } } },
      then: { $ref: target }
    }))
  }
}

const ajv = new Ajv2020({ allErrors: true, verbose: true, strictTypes: false })
ajv.addKeyword('x-dnpsoup-schema-version')
const check = ajv.compile(followDiscriminators(inputSchema) as Node)

const quote = (names: unknown[]) => names.map(name => `"${name}"`)
const either = (names: unknown[]) => {
  const quoted = quote(names)
  return quoted.length <= 2 ? quoted.join(' or ') : quoted.slice(0, -1).join(', ') + ' or ' + quoted.at(-1)
}

function where (error: ErrorObject): string {
  const path = error.instancePath.split('/').slice(1).map(part => part.replace(/~1/g, '/').replace(/~0/g, '~'))
  return path.length ? path.join(' › ') : 'The input'
}

const onlyRequires = (branch: Node) =>
  Object.keys(branch).every(key => ['required', 'not', 'properties'].includes(key)) && Array.isArray(branch.required)

// Errors reported inside the branch `index` of the anyOf/oneOf at `error`.
// (A $ref'd definition is checked at many places, so the value's path counts too.)
const within = (inner: ErrorObject, outer: ErrorObject, schemaPrefix: string) =>
  inner !== outer && inner.schemaPath.startsWith(schemaPrefix) &&
  (inner.instancePath === outer.instancePath || inner.instancePath.startsWith(outer.instancePath + '/'))

function inBranch (errors: ErrorObject[], error: ErrorObject, index: number) {
  return errors.filter(inner => within(inner, error, `${error.schemaPath}/${index}/`))
}

function describe (error: ErrorObject, errors: ErrorObject[]): string[] {
  const at = where(error)
  const params = error.params as Node
  switch (error.keyword) {
    case 'required':
      return [`${at}: missing "${params.missingProperty}".`]
    case 'additionalProperties':
      return [`${at}: "${params.additionalProperty}" is not an allowed key.`]
    case 'propertyNames':
      return []
    case 'enum': {
      if (error.instancePath.endsWith('/propertyName')) return []
      const allowed = params.allowedValues as unknown[]
      return [`${at}: ${JSON.stringify(error.data)} is not one of ${allowed.join(', ')}.`]
    }
    case 'const':
      return [`${at}: must be ${JSON.stringify(params.allowedValue)}.`]
    case 'type':
      return [`${at}: must be ${[].concat(params.type).join(' or ')}, not ${JSON.stringify(error.data)}.`]
    case 'dependentRequired':
      return [`${at}: "${params.property}" needs "${params.missingProperty}".`]
    case 'not': {
      const forbidden = (error.schema as Node).required
      return forbidden ? [`${at}: give ${forbidden.map((n: string) => `"${n}"`).join(' or ')}, not both.`] : [`${at}: ${error.message}.`]
    }
    case 'anyOf':
    case 'oneOf': {
      const branches = error.schema as Node[]
      if (error.keyword === 'oneOf' && params.passingSchemas) {
        const names = branches.flatMap(branch => branch.required || [])
        return [`${at}: give only one of ${either(names)}.`]
      }
      if (branches.every(onlyRequires)) {
        const names = branches.flatMap(branch => branch.required)
        return [`${at}: ${error.keyword === 'oneOf' ? 'give exactly one of' : 'needs one of'} ${either(names)}.`]
      }
      // Report the branch that fits the value's type best, e.g. integer-or-number.
      const failures = branches.map((_, index) => inBranch(errors, error, index))
      const typed = failures.filter(found => !found.some(inner => inner.keyword === 'type' && inner.instancePath === error.instancePath))
      if (typed.length === 0) {
        const types = new Set(branches.map(branch => branch.type === 'integer' ? 'number' : branch.type))
        return [`${at}: must be ${[...types].join(' or ')}, not ${JSON.stringify(error.data)}.`]
      }
      const best = typed.reduce((a, b) => (b.length < a.length ? b : a))
      return report(best, errors)
    }
    case 'if':
      return []
    default:
      return [`${at}: ${error.message}.`]
  }
}

// One line per problem. Errors inside an anyOf/oneOf are left to it to describe.
function report (selected: ErrorObject[], errors: ErrorObject[]): string[] {
  const combinators = selected.filter(error => error.keyword === 'anyOf' || error.keyword === 'oneOf')
  return selected
    .filter(error => !combinators.some(outer => within(error, outer, outer.schemaPath + '/')))
    .flatMap(error => describe(error, errors))
}

// Problems with `input` as a DNPSOUP input; empty when it is valid.
export function inputProblems (input: unknown): string[] {
  if (check(input)) return []
  const errors = check.errors || []
  return [...new Set(report(errors, errors))]
}
