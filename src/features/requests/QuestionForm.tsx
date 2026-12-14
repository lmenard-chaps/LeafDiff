import { Check } from 'lucide-react'
import { useState } from 'react'
import { answerOf, toggle, type, type AskedQuestion, type Draft } from '@/lib/questions'
import { cn } from '@/lib/utils'

/**
 * An agent's questions, each with its options to press and a line for another answer. Send gives the answers to the
 * agent; it is off until every question has one.
 */
export function QuestionForm({ questions, pending, onSend, onSkip }: { questions: AskedQuestion[]; pending: boolean; onSend: (answer: string) => void; onSkip: () => void }) {
  const [draft, setDraft] = useState<Draft>({ picked: {}, typed: {} })
  const answer = answerOf(questions, draft)

  return (
    <form
      className="flex flex-col gap-3 pl-[2.375rem]"
      onSubmit={(e) => {
        e.preventDefault()
        if (answer && !pending) onSend(answer)
      }}
    >
      {questions.map((q) => {
        const picked = draft.picked[q.question] ?? []
        const described = q.options.filter((o) => o.description)
        return (
          <fieldset key={q.question} className="flex min-w-0 flex-col gap-1.5">
            <legend className="mb-1.5 text-[0.8125rem]">
              {q.question}
              {q.multiSelect && <span className="text-muted-foreground"> (several can apply)</span>}
            </legend>
            {q.options.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {q.options.map((o) => {
                  const on = picked.includes(o.label)
                  return (
                    <button
                      key={o.label}
                      type="button"
                      aria-pressed={on}
                      title={o.description}
                      onClick={() => setDraft((d) => toggle(d, q, o.label))}
                      className={cn(
                        'flex h-8 items-center gap-1.5 rounded-[9px] px-3 text-[0.8125rem] font-medium whitespace-nowrap transition-colors',
                        on ? 'bg-primary text-primary-foreground' : 'bg-card shadow-[inset_0_0_0_1px_var(--line)] hover:bg-accent',
                      )}
                    >
                      {on && <Check aria-hidden className="size-3.5" />}
                      {o.label}
                    </button>
                  )
                })}
              </div>
            )}
            {described.length > 0 && (
              <ul className="flex flex-col text-xs text-muted-foreground">
                {described.map((o) => (
                  <li key={o.label}>
                    <span className="font-medium">{o.label}</span>: {o.description}
                  </li>
                ))}
              </ul>
            )}
            <input
              aria-label={`Another answer to: ${q.question}`}
              placeholder={q.options.length > 0 ? 'Or another answer' : 'Your answer'}
              value={draft.typed[q.question] ?? ''}
              onChange={(e) => setDraft((d) => type(d, q, e.target.value))}
              className="h-8 rounded-[9px] bg-card px-2.5 text-[0.8125rem] shadow-[inset_0_0_0_1px_var(--line)] outline-none placeholder:text-muted-foreground focus-visible:shadow-[inset_0_0_0_2px_var(--ring)]"
            />
          </fieldset>
        )
      })}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="submit"
          disabled={!answer || pending}
          className="h-8 rounded-[9px] bg-primary px-3 text-[0.8125rem] font-semibold whitespace-nowrap text-primary-foreground disabled:opacity-60"
        >
          {questions.length > 1 ? 'Send answers' : 'Send answer'}
        </button>
        <button
          type="button"
          disabled={pending}
          title="The agent decides by itself and says what it assumed"
          onClick={onSkip}
          className="h-8 rounded-[9px] px-3 text-[0.8125rem] font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-accent disabled:opacity-60"
        >
          Don't answer
        </button>
      </div>
    </form>
  )
}
