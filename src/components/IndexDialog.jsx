import { useState } from 'react'
import { X } from 'lucide-react'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { works } from '@/data/works'
import { cn, pad } from '@/lib/utils'

export function IndexDialog({ open, onOpenChange, onPick }) {
  const [hover, setHover] = useState(-1)
  const w = hover >= 0 ? works[hover] : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="inset-0 flex flex-col px-[clamp(16px,2.6vw,40px)] pb-6 pt-[clamp(14px,2.2vw,32px)]">
        <DialogTitle className="sr-only">Index</DialogTitle>
        <DialogDescription className="sr-only">All work, newest first. Select one to travel to it.</DialogDescription>
        <div className="flex items-start justify-end">
          <DialogClose asChild>
            <Button size="icon" aria-label="Close index">
              <X className="size-3.5" />
            </Button>
          </DialogClose>
        </div>

        <ul className="mt-2 flex min-h-0 flex-1 flex-col justify-center overflow-y-auto" onMouseLeave={() => setHover(-1)}>
          {works.map((x, i) => (
            <li key={x.id}>
              <button
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onClick={() => onPick(i)}
                className={cn(
                  'group flex w-full items-baseline gap-[2vw] border-b border-(--line) py-[0.5vh] text-left transition-opacity duration-300',
                  hover >= 0 && hover !== i && 'opacity-30',
                )}
              >
                <span className="ui w-8 shrink-0 text-[10px] tabular-nums text-(--muted)">{pad(i + 1)}</span>
                <span className="display flex-1 text-[clamp(26px,min(5.4vh,4.6vw),64px)]">{x.title}</span>
                <span className="ui hidden w-32 text-[11px] text-(--muted) sm:block">{x.category}</span>
                <span className="size-2 shrink-0 self-center rounded-full" style={{ background: x.accent }} />
              </button>
            </li>
          ))}
        </ul>

        <div
          className={cn(
            'pointer-events-none fixed bottom-[clamp(16px,3vw,40px)] right-[clamp(16px,2.6vw,40px)] hidden w-[16vw] max-w-[260px] overflow-hidden rounded-xl shadow-2xl transition-[opacity,transform] duration-500 lg:block',
            w ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
          )}
          style={{ aspectRatio: w ? w.ratio : 1, background: w?.accent, padding: 4 }}
        >
          {w && <img src={w.image} alt="" className="size-full rounded-[9px] object-cover" />}
        </div>
      </DialogContent>
    </Dialog>
  )
}
