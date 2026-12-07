# Input schema (vendored)

These files are copies of the JSON Schema in
[dnpsoup-python](https://github.com/cyang019/dnpsoup-python/tree/main/schema), where they
are generated from the SDK's models. The editor checks every input against
`dnpsoup-input.schema.json` before it saves or runs it, and lists the problems in a file
it opens. `src/shared/input-rules.ts` checks the rules the schema cannot express (see
the SDK's `schema/README.md`, "Validation rules").

Do not edit them here. To update:

1. Copy the four `*.schema.json` files from dnpsoup-python's `schema/`.
2. Run `npm run schema:types` to regenerate `src/shared/dnpsoup-input.ts`.
3. Point the dnpsoup-python checkout in `.github/workflows/package-macos.yml` at the
   SDK revision you copied from.

`npm test` fails when the files differ from the SDK's (CI's pinned checkout, or a
sibling `../dnpsoup-python` locally) or when the generated types are out of date.
