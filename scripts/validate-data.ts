/**
 * Build-time validation script for skill-graph.json.
 * Runs as part of `npm run build` and fails the build on validation errors.
 *
 * Usage: npx tsx scripts/validate-data.ts
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { validateGraph } from '../src/engine/validate-graph.ts'

const dataPath = resolve(import.meta.dirname, '../src/data/skill-graph.json')

console.log(`Validating skill graph: ${dataPath}`)

let rawData: string
try {
  rawData = readFileSync(dataPath, 'utf-8')
} catch (err) {
  console.error(`❌ Failed to read skill-graph.json: ${(err as Error).message}`)
  process.exit(1)
}

let graph: unknown
try {
  graph = JSON.parse(rawData)
} catch (err) {
  console.error(`❌ Failed to parse skill-graph.json: ${(err as Error).message}`)
  process.exit(1)
}

const result = validateGraph(graph as Parameters<typeof validateGraph>[0])

if (result.valid) {
  console.log(`✓ Skill graph is valid.`)
  console.log(`  Roles: ${(graph as { roles: unknown[] }).roles.length}`)
  console.log(`  Skills: ${(graph as { skills: unknown[] }).skills.length}`)
  process.exit(0)
} else {
  console.error(`❌ Skill graph validation failed with ${result.errors.length} error(s):\n`)
  for (const error of result.errors) {
    console.error(`  [${error.type}] ${error.message}`)
  }
  process.exit(1)
}
