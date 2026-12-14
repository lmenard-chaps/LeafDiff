import { MessageSquareQuote } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Menu } from '@/components/Menu'
import { Button } from '@/components/ui/button'
import { usable, useSavedReplies } from '@/lib/savedReplies'
import { useApp } from '@/lib/store'

const WIDTH = 288
const EDGE = 8

/** Where the menu goes: under the button, or over it when there is more room there, and never past the window */
function place(button: DOMRect): CSSProperties {
  const left = Math.max(EDGE, Math.min(button.right - WIDTH, window.innerWidth - WIDTH - EDGE))
  const below = window.innerHeight - button.bottom
  return below >= 300 || below >= button.top ? { left, top: button.bottom + 4 } : { left, bottom: window.innerHeight - button.top + 4 }
}

/**
 * Puts one of your saved replies into the comment being written. `onPick` gets the reply's text. With none saved,
 * the menu leads to Settings, where they are written. The menu is drawn over the window, not inside the comment box:
 * a diff or a panel that hides what overflows would cut it.
 */
export function SavedReplyButton({ onPick, disabled }: { onPick: (body: string) => void; disabled?: boolean }) {
  const replies = usable(useSavedReplies((s) => s.replies))
  const openSettings = useApp((s) => s.openSettings)
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState<CSSProperties>({})
  const trigger = useRef<HTMLButtonElement>(null)
  // Escape closes the menu and nothing else: heard first, so the dialog or the comment box around it stays, with
  // what is written in it
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      setOpen(false)
      trigger.current?.focus()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open])
  return (
    <span>
      <Button
        ref={trigger}
        type="button"
        size="xs"
        variant="ghost"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Put in one of your saved replies"
        onClick={() => {
          if (!open && trigger.current) setAt(place(trigger.current.getBoundingClientRect()))
          setOpen(!open)
        }}
      >
        <MessageSquareQuote /> Saved replies
      </Button>
      {open &&
        createPortal(
          <div className="fixed z-[70]" style={{ ...at, width: WIDTH, maxWidth: `calc(100vw - ${2 * EDGE}px)` }}>
            <Menu open={open} setOpen={setOpen} trigger={trigger} label="Saved replies" className="relative mt-0 w-full">
        <div className="max-h-64 overflow-y-auto">
          {replies.map((r) => (
            <button
              key={r.id}
              type="button"
              role="menuitem"
              className="flex w-full flex-col items-start gap-px rounded-[9px] px-2.5 py-1.5 text-left hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
              onClick={() => {
                setOpen(false)
                onPick(r.body)
              }}
            >
              <span className="w-full truncate text-xs font-semibold">{r.title || r.body.split('\n')[0]}</span>
              <span className="w-full truncate text-xs text-muted-foreground">{r.body.replace(/\s+/g, ' ')}</span>
            </button>
          ))}
          {replies.length === 0 && <p className="px-2.5 py-1.5 text-xs text-muted-foreground">No saved reply yet.</p>}
        </div>
        <button
          type="button"
          role="menuitem"
          className="mt-1 flex w-full rounded-[9px] border-t px-2.5 py-1.5 text-left text-xs font-medium hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
          onClick={() => {
            setOpen(false)
            openSettings('replies')
          }}
        >
          {replies.length === 0 ? 'Write your saved replies…' : 'Edit saved replies…'}
        </button>
            </Menu>
          </div>,
          document.body,
        )}
    </span>
  )
}
