import assert from 'node:assert/strict'
import { test } from 'node:test'
import { exportReplies, insertReply, mergeReplies, parseReplies, usable } from './savedReplies.ts'

test('reads a pasted list, and what Copy all gives comes back the same', () => {
  const replies = parseReplies('[{"title":"Test","body":"Please add a test."},{"name":"Nit","text":"Nit: naming."}]')
  assert.deepEqual(replies.map(({ title, body }) => ({ title, body })), [
    { title: 'Test', body: 'Please add a test.' },
    { title: 'Nit', body: 'Nit: naming.' },
  ])
  assert.deepEqual(parseReplies(exportReplies(replies)).map(({ title, body }) => ({ title, body })), replies.map(({ title, body }) => ({ title, body })))
})

test('titles a reply without a title from its first line, and leaves out one without a text', () => {
  const replies = parseReplies('[{"body":"First line\\nSecond"},{"title":"Empty","body":"  "},"text",null]')
  assert.equal(replies.length, 1)
  assert.equal(replies[0].title, 'First line')
})

test('says why a text is not a list of replies', () => {
  assert.throws(() => parseReplies('hello'), /Not a list of replies/)
  assert.throws(() => parseReplies('{"title":"a","body":"b"}'), /must start with \[/)
  assert.throws(() => parseReplies('[{"title":"a"}]'), /needs a "body"/)
})

test('adds a pasted list without doubling a reply already there', () => {
  const have = [{ id: 'a', title: 'Test', body: 'Please add a test.' }]
  const merged = mergeReplies(have, [
    { id: 'a', title: 'Other', body: 'Same id, other text.' },
    { id: 'x', title: 'Test', body: 'Please add a test.' },
  ])
  assert.equal(merged.length, 2)
  assert.notEqual(merged[1].id, 'a')
  assert.equal(merged[1].title, 'Other')
})

test('puts a reply in an empty comment or after what is written', () => {
  assert.equal(insertReply('', 'Thanks!'), 'Thanks!')
  assert.equal(insertReply('  \n', 'Thanks!'), 'Thanks!')
  assert.equal(insertReply('Looks good.\n', 'Thanks!'), 'Looks good.\n\nThanks!')
})

test('offers only the replies that have a text', () => {
  assert.deepEqual(usable([{ id: 'a', title: 'New', body: '' }, { id: 'b', title: 'Ok', body: 'Fine' }]).map((r) => r.id), ['b'])
})
