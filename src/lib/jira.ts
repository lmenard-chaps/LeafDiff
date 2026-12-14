// The Jira tickets a pull request names, and where your Jira is. LeafDiff doesn't talk to Jira: it only makes the link.
// The address is kept in this window's storage; without it no link is shown.
import { create } from 'zustand'

const KEY = 'leafdiff-jira'

/** The most ticket links shown for one pull request */
const MOST = 4

/**
 * An address as typed, to `https://host` (and a path, for a Jira served under one), or null when it isn't an https
 * address. `acme.atlassian.net` is taken as https.
 */
export function jiraBase(typed: string): string | null {
  const text = typed.trim()
  if (!text) return null
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`)
    if (url.protocol !== 'https:' || !url.hostname.includes('.')) return null
    // A pasted ticket page (`…/browse/ABC-1`) gives its site
    const path = url.pathname.replace(/\/browse\/.*$/i, '').replace(/\/+$/, '')
    return `${url.origin}${path}`
  } catch {
    return null
  }
}

// A key is a project (letters, then letters or digits) and a number, not part of a longer word, a version (`4.17`)
// or a longer number (`CVE-2024-1234`)
const IN_TITLE = /(?<![A-Za-z0-9-])([A-Z][A-Z0-9]{1,9})-(\d{1,7})(?![A-Za-z0-9.]|-\d)/g
// In a branch: at the start of the name or of a part of its path (`feat/sscops-1234-slug`), letters only
const IN_BRANCH = /(?<=^|\/)([A-Za-z]{2,10})-(\d{1,7})(?![A-Za-z0-9.]|-\d)/g

/** Words that look like a project and aren't one */
const NOT_PROJECTS = new Set(
  'CVE SHA UTF RFC ISO PR MR BUG FIX FEAT FEATURE HOTFIX ISSUE ISSUES PATCH RELEASE VERSION STEP PART PHASE TEST PYTHON NODE JAVA NET DOTNET HTTP TLS SSL'.split(' '),
)

/**
 * The ticket keys (`SSCOPS-1234`) a pull request names, each once, the title's first. A guess from the text alone:
 * in a title a key is in capitals, so `utf-8` isn't one; a branch name is often lowercase, so there any case counts,
 * but only where a part of the name starts (`dependabot/npm/lodash-4.17.21` and `release-2024` name no ticket).
 */
export function ticketKeys(title: string | null | undefined, branch?: string | null): string[] {
  const found: string[] = []
  for (const [text, pattern] of [[title, IN_TITLE], [branch, IN_BRANCH]] as const) {
    for (const m of (text ?? '').matchAll(pattern)) {
      const project = m[1].toUpperCase()
      const key = `${project}-${m[2]}`
      if (!NOT_PROJECTS.has(project) && !found.includes(key)) found.push(key)
    }
  }
  return found.slice(0, MOST)
}

/** A ticket's page */
export const ticketUrl = (base: string, key: string) => `${base}/browse/${key}`

function load(): string | null {
  try {
    return jiraBase(localStorage.getItem(KEY) ?? '')
  } catch {
    return null
  }
}

interface JiraState {
  /** `https://acme.atlassian.net`, or null: no link */
  base: string | null
  /** Keeps a valid address (or none, for an empty text) and says whether it was taken */
  setBase: (typed: string) => boolean
}

export const useJira = create<JiraState>((set) => ({
  base: load(),
  setBase: (typed) => {
    const base = jiraBase(typed)
    if (!base && typed.trim()) return false
    set({ base })
    try {
      if (base) localStorage.setItem(KEY, base)
      else localStorage.removeItem(KEY)
    } catch {
      // applies for this session
    }
    return true
  },
}))
