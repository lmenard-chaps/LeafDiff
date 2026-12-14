import { useEffect, useState } from 'react'
import { Spinner } from '@/components/Spinner'

/** "12 s", "1 min 05 s": how long since `since` */
function elapsed(since: number, now: number): string {
  const s = Math.max(0, Math.round((now - since) / 1000))
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`
}

/**
 * Says the agent is at work, in words and with the time it has taken: an answer can take a minute to start, and a
 * spinner alone reads as stuck. `since` is when the question was asked (now, when not known).
 */
export function Working({ what, since }: { what: string; since?: string }) {
  const [start] = useState(() => {
    const at = since ? Date.parse(since) : NaN
    return Number.isFinite(at) ? at : Date.now()
  })
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  return (
    <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground">
      <Spinner className="size-4" label="Working" />
      <span>{what}</span>
      {/* Not read out: a live region would announce every second */}
      <span className="tabular-nums" aria-hidden>
        {elapsed(start, now)}
      </span>
    </p>
  )
}
