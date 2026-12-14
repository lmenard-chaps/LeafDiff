import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answerOf, askedQuestions, toggle, type, type Draft } from './questions.ts'

const input = {
  questions: [
    { question: 'Which environment?', header: 'Env', multiSelect: false, options: [{ label: 'dev', description: 'the test one' }, { label: 'prod' }] },
    { question: 'Which grids?', multiSelect: true, options: [{ label: 'a' }, { label: 'b' }] },
  ],
}
const empty: Draft = { picked: {}, typed: {} }

test('only an AskUserQuestion ask with readable questions is a question', () => {
  assert.equal(askedQuestions('Bash', input), null)
  assert.equal(askedQuestions('AskUserQuestion', { questions: 'no' }), null)
  assert.equal(askedQuestions('AskUserQuestion', { questions: [{ options: [] }] }), null)
  const questions = askedQuestions('AskUserQuestion', input)
  assert.deepEqual(questions?.map((q) => [q.question, q.multiSelect, q.options.map((o) => o.label)]), [
    ['Which environment?', false, ['dev', 'prod']],
    ['Which grids?', true, ['a', 'b']],
  ])
  assert.equal(questions?.[0].options[0].description, 'the test one')
})

test('nothing is sent until every question has an answer', () => {
  const [env, grids] = askedQuestions('AskUserQuestion', input) ?? []
  let draft = toggle(empty, env, 'dev')
  assert.equal(answerOf([env, grids], draft), null)
  draft = toggle(toggle(draft, grids, 'a'), grids, 'b')
  assert.equal(answerOf([env, grids], draft), JSON.stringify({ 'Which environment?': 'dev', 'Which grids?': 'a, b' }))
})

test('a single choice keeps one answer, picked or typed; several choices add up', () => {
  const [env, grids] = askedQuestions('AskUserQuestion', input) ?? []
  let draft = toggle(toggle(empty, env, 'dev'), env, 'prod')
  assert.deepEqual(draft.picked[env.question], ['prod'])
  draft = type(draft, env, ' staging ')
  assert.deepEqual(draft.picked[env.question], [])
  draft = type(toggle(draft, grids, 'a'), grids, 'c')
  assert.equal(answerOf([env, grids], draft), JSON.stringify({ 'Which environment?': 'staging', 'Which grids?': 'a, c' }))
  assert.equal(toggle(draft, env, 'dev').typed[env.question], '')
})
