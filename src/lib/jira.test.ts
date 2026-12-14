import assert from 'node:assert/strict'
import { test } from 'node:test'
import { jiraBase, ticketKeys, ticketUrl } from './jira.ts'

test('finds the keys of a title and a branch, each once, the title first', () => {
  assert.deepEqual(ticketKeys('[SSCOPS-10078] Add grid-di copy', 'feat/sscops-10078-grid-di'), ['SSCOPS-10078'])
  assert.deepEqual(ticketKeys('Fix ABC-1 and ABC-2', 'ABC-3'), ['ABC-1', 'ABC-2', 'ABC-3'])
  assert.deepEqual(ticketKeys('No key in the title', 'SSCOPS-12'), ['SSCOPS-12'])
})

test('leaves what is not a key', () => {
  assert.deepEqual(ticketKeys('Bump utf-8 handling, v1-2, x-1, X-1', null), [])
  assert.deepEqual(ticketKeys('Use SHA-256, fix CVE-2024-1234, UTF-8 and RFC-7231, bump FOO-4.17', null), [])
  assert.deepEqual(ticketKeys('no key here', 'main'), [])
  assert.deepEqual(ticketKeys(null, undefined), [])
})

test('takes a branch key only where a part of the name starts', () => {
  assert.deepEqual(ticketKeys(null, 'sscops-10078'), ['SSCOPS-10078'])
  assert.deepEqual(ticketKeys(null, 'luc/abc-12/retry'), ['ABC-12'])
  for (const branch of ['dependabot/npm_and_yarn/lodash-4.17.21', 'release-2024', 'v1-2', 'fix/utf-8-x', 'ana/pin-digest-2', 'feature/add-node-20', 'hotfix-3'])
    assert.deepEqual(ticketKeys(null, branch), [], branch)
})

test('shows four keys at most', () => {
  assert.equal(ticketKeys('AB-1 AB-2 AB-3 AB-4 AB-5').length, 4)
})

test('takes a host, an address or a ticket page as the Jira address', () => {
  assert.equal(jiraBase('acme.atlassian.net'), 'https://acme.atlassian.net')
  assert.equal(jiraBase(' https://acme.atlassian.net/ '), 'https://acme.atlassian.net')
  assert.equal(jiraBase('https://acme.atlassian.net/browse/ABC-1'), 'https://acme.atlassian.net')
  assert.equal(jiraBase('https://tools.acme.com/jira/'), 'https://tools.acme.com/jira')
  assert.equal(ticketUrl('https://acme.atlassian.net', 'ABC-1'), 'https://acme.atlassian.net/browse/ABC-1')
})

test('refuses what is not an https address', () => {
  assert.equal(jiraBase(''), null)
  assert.equal(jiraBase('http://acme.atlassian.net'), null)
  assert.equal(jiraBase('javascript://x.y/%0aalert(1)'), null)
  assert.equal(jiraBase('jira'), null)
})
