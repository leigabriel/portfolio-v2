import { ArrowUpRight, X } from 'lucide-react'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { links } from '@/data/works'

export function ContactDialog({ open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="left-1/2 top-1/2 w-[min(92vw,760px)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-3xl bg-(--bg) p-3 shadow-2xl ring-1 ring-(--line)">
        <DialogDescription className="sr-only">Where to find Lei Gabriel online</DialogDescription>
        <div className="grid gap-3 sm:grid-cols-[0.9fr_1.1fr]">
          <img src="/works/me.webp" alt="Lei Gabriel" className="aspect-square w-full rounded-2xl object-cover sm:aspect-auto sm:h-full" />
          <div className="flex flex-col justify-between p-3 sm:p-5">
            <div className="flex items-start justify-between">
              <DialogTitle className="display text-[clamp(34px,4.4vw,56px)]">Contact</DialogTitle>
              <DialogClose asChild>
                <Button size="icon" aria-label="Close contact">
                  <X className="size-3.5" />
                </Button>
              </DialogClose>
            </div>
            <ul className="mt-10 border-t border-(--line)">
              {links.map((l) => (
                <li key={l.label} className="border-b border-(--line)">
                  <a href={l.href} target="_blank" rel="noreferrer" className="group flex items-center justify-between py-3.5">
                    <span>
                      <span className="block text-[10px] text-(--faint)">{l.label}</span>
                      <span className="ui text-[15px]">{l.value}</span>
                    </span>
                    <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
