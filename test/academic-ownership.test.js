import test from 'node:test'
import assert from 'node:assert/strict'
import { courses, materials, flashcards, quiz, mockTemplates } from '../src/data.js'
const valid = new Set(courses.map(c => c.id))
for (const [name, rows] of Object.entries({materials, flashcards, quiz, mockTemplates})) {
  test(`${name} has explicit qualification ownership and unique IDs`, () => {
    assert.ok(rows.length)
    assert.equal(new Set(rows.map(r => r.id)).size, rows.length)
    for (const row of rows) assert.ok(valid.has(row.course), `${row.id}: invalid qualification`)
  })
}
