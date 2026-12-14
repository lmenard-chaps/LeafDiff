import { Trash2 } from 'lucide-react'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Spinner } from '@/components/Spinner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api, messageOf, type Connector } from '@/lib/api'
import { useConnectors } from '@/lib/queries'
import { exportReplies, MAX_REPLIES, parseReplies, repliesFrom, usable, useSavedReplies } from '@/lib/savedReplies'

/** Settings › Saved replies: the texts you put into comments with one click. Kept on this computer. */
export function SavedRepliesSettings() {
  const { replies, add, change, remove, merge } = useSavedReplies()
  const [pasting, setPasting] = useState(false)
  const [pasted, setPasted] = useState('')
  const [note, setNote] = useState<{ text: string; bad: boolean } | null>(null)
  const [focus, setFocus] = useState<string | null>(null)
  const added = (n: number) => (n === 0 ? 'Nothing new: you already have these.' : `${n} ${n === 1 ? 'reply' : 'replies'} added.`)
  // Your saved replies on GitHub, copied here once: nothing is written back
  const github = (useConnectors().data ?? []).filter((c) => c.kind === 'github')
  const fromGithub = useMutation({
    mutationFn: (connector: Connector) => api.savedReplies(connector.id),
    onMutate: () => setNote(null),
    onSuccess: (list, connector) => setNote(list.length === 0 ? { text: `No saved reply on ${connector.name}.`, bad: false } : { text: added(merge(repliesFrom(list))), bad: false }),
    onError: (e) => setNote({ text: messageOf(e), bad: true }),
  })

  const copyAll = async () => {
    try {
      await navigator.clipboard.writeText(exportReplies(usable(replies)))
      setNote({ text: 'Copied: paste it in Import on another computer.', bad: false })
    } catch {
      setNote({ text: 'Could not copy to the clipboard.', bad: true })
    }
  }
  const importAll = () => {
    try {
      setNote({ text: added(merge(parseReplies(pasted))), bad: false })
      setPasted('')
      setPasting(false)
    } catch (e) {
      setNote({ text: e instanceof Error ? e.message : 'Not a list of replies.', bad: true })
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      <p className="text-[0.8125rem] leading-[1.55] text-muted-foreground">
        Texts you write often in a review. Saved replies, beside a comment you are writing, puts one in. They are kept on this computer. Import from GitHub copies the ones you
        saved there; later changes on either side stay where they were made.
      </p>
      {replies.length === 0 && <p className="rounded-[12px] bg-muted px-3 py-3 text-sm text-muted-foreground">No saved reply yet.</p>}
      <ul className="flex flex-col gap-2">
        {replies.map((r) => (
          <li key={r.id} className="flex flex-col gap-1.5 rounded-[12px] bg-muted p-2.5">
            <div className="flex items-center gap-2">
              <Input
                aria-label="Title"
                placeholder="Title, as the menu shows it"
                autoFocus={focus === r.id}
                value={r.title}
                onChange={(e) => change(r.id, { title: e.target.value })}
              />
              <Button type="button" variant="ghost" size="icon-sm" aria-label={`Delete the reply ${r.title || 'without a title'}`} title="Delete" onClick={() => remove(r.id)}>
                <Trash2 />
              </Button>
            </div>
            <textarea
              aria-label={`Text of ${r.title || 'the reply'}`}
              placeholder="The text put into your comment. Markdown works."
              rows={Math.min(8, Math.max(2, r.body.split('\n').length))}
              value={r.body}
              onChange={(e) => change(r.id, { body: e.target.value })}
              className="resize-y rounded-[10px] border border-transparent bg-background px-2.5 py-2 text-sm outline-none focus:border-ring"
            />
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" disabled={replies.length >= MAX_REPLIES} onClick={() => setFocus(add())}>
          Add a reply
        </Button>
        {github.map((c) => (
          <Button key={c.id} type="button" variant="outline" size="sm" disabled={fromGithub.isPending} onClick={() => fromGithub.mutate(c)}>
            {fromGithub.isPending && fromGithub.variables?.id === c.id && <Spinner />}
            Import from {github.length > 1 ? c.name : 'GitHub'}
          </Button>
        ))}
        <Button type="button" variant="ghost" size="sm" aria-expanded={pasting} onClick={() => (setPasting(!pasting), setNote(null))}>
          Paste a list…
        </Button>
        <Button type="button" variant="ghost" size="sm" disabled={usable(replies).length === 0} onClick={() => void copyAll()}>
          Copy all
        </Button>
        {note && (
          <span role={note.bad ? 'alert' : 'status'} className={note.bad ? 'text-xs text-[var(--sev-high)]' : 'text-xs text-muted-foreground'}>
            {note.text}
          </span>
        )}
      </div>
      {pasting && (
        <form
          className="flex flex-col gap-2 rounded-[12px] bg-muted p-2.5"
          onSubmit={(e) => {
            e.preventDefault()
            importAll()
          }}
        >
          <label htmlFor="replies-import" className="text-xs text-muted-foreground">
            Paste a list that Copy all gave, yours or a colleague's. It is added to what you have.
          </label>
          <textarea
            id="replies-import"
            autoFocus
            rows={5}
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            placeholder={'[\n  { "title": "Add a test", "body": "Please add a test for this." }\n]'}
            className="resize-y rounded-[10px] border border-transparent bg-background px-2.5 py-2 font-mono text-xs outline-none focus:border-ring"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setPasting(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={!pasted.trim()}>
              Add them
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
