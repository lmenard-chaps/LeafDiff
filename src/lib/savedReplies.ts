// Saved replies: texts you write often in a review ("Please add a test for this"), kept on this computer and put into
// a comment with one click. They are LeafDiff's own list: written in Settings, copied there from your saved replies on
// GitHub, or pasted as a list to share them with a colleague. Nothing is written back to GitHub.
import { create } from 'zustand'

export interface SavedReply {
  id: string
  title: string
  body: string
}

const KEY = 'leafdiff-replies'
/** The most kept, and how long each part can be */
export const MAX_REPLIES = 100
const MAX_TITLE = 80
const MAX_BODY = 4000

const newId = () => `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

function clean(value: unknown): SavedReply | null {
  if (!value || typeof value !== 'object') return null
  const v = value as Record<string, unknown>
  // GitHub's page calls them title and body; `name` and `text` are taken too
  const title = typeof v.title === 'string' ? v.title : typeof v.name === 'string' ? v.name : ''
  const body = typeof v.body === 'string' ? v.body : typeof v.text === 'string' ? v.text : ''
  if (!body.trim()) return null
  return {
    id: typeof v.id === 'string' && v.id ? v.id.slice(0, 40) : newId(),
    title: (title.trim() || body.trim().split('\n')[0]).slice(0, MAX_TITLE),
    body: body.slice(0, MAX_BODY),
  }
}

/**
 * The replies in a pasted list: a JSON array of `{ title, body }`, as Copy all gives it. Entries without a body are
 * left out. Throws, with why, when the text isn't such a list.
 */
export function parseReplies(text: string): SavedReply[] {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('Not a list of replies: paste what Copy all gives, a JSON list of { "title": …, "body": … }')
  }
  if (!Array.isArray(data)) throw new Error('Not a list: it must start with [ and hold { "title": …, "body": … } entries')
  const replies = repliesFrom(data)
  if (replies.length === 0) throw new Error('No reply in this list: each entry needs a "body"')
  return replies
}

/** The replies among these entries (a pasted list's, or what GitHub gave): those with a text */
export const repliesFrom = (entries: unknown[]): SavedReply[] => entries.map(clean).filter((r): r is SavedReply => r !== null)

/** The list as text, to paste on another computer */
export const exportReplies = (replies: SavedReply[]) => JSON.stringify(replies.map(({ title, body }) => ({ title, body })), null, 2)

/** Adds `more` to `have`, leaving out a reply whose title and body are already there */
export function mergeReplies(have: SavedReply[], more: SavedReply[]): SavedReply[] {
  const seen = new Set(have.map((r) => `${r.title}\n${r.body}`))
  const ids = new Set(have.map((r) => r.id))
  const out = [...have]
  for (const r of more) {
    const key = `${r.title}\n${r.body}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(ids.has(r.id) ? { ...r, id: newId() } : r)
    ids.add(out[out.length - 1].id)
  }
  return out.slice(0, MAX_REPLIES)
}

/** A comment's text with a reply put in: alone, or after what is already written, a blank line between */
export const insertReply = (text: string, body: string) => (text.trim() ? `${text.trimEnd()}\n\n${body}` : body)

function load(): SavedReply[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(saved) ? saved.map(clean).filter((r): r is SavedReply => r !== null).slice(0, MAX_REPLIES) : []
  } catch {
    return []
  }
}

function save(replies: SavedReply[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(replies))
  } catch {
    // applies for this session
  }
}

interface RepliesState {
  replies: SavedReply[]
  add: () => string
  change: (id: string, patch: Partial<Pick<SavedReply, 'title' | 'body'>>) => void
  remove: (id: string) => void
  /** Adds a pasted list; says how many were new */
  merge: (more: SavedReply[]) => number
}

export const useSavedReplies = create<RepliesState>((set, get) => {
  const keep = (replies: SavedReply[]) => {
    set({ replies })
    save(replies)
  }
  return {
    replies: load(),
    add: () => {
      const id = newId()
      if (get().replies.length < MAX_REPLIES) keep([...get().replies, { id, title: '', body: '' }])
      return id
    },
    change: (id, patch) =>
      keep(
        get().replies.map((r) =>
          r.id === id ? { ...r, ...(patch.title !== undefined && { title: patch.title.slice(0, MAX_TITLE) }), ...(patch.body !== undefined && { body: patch.body.slice(0, MAX_BODY) }) } : r,
        ),
      ),
    remove: (id) => keep(get().replies.filter((r) => r.id !== id)),
    merge: (more) => {
      const before = get().replies.length
      const merged = mergeReplies(get().replies, more)
      keep(merged)
      return merged.length - before
    },
  }
})

/** The replies that can be put in a comment: those with a text */
export const usable = (replies: SavedReply[]) => replies.filter((r) => r.body.trim())
