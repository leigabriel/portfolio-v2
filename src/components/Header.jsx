import { Moon, Sun, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { works } from '@/data/works'
import { cn } from '@/lib/utils'

export function Header({ theme, onTheme, onIndex, onContact, caseOpen, onClose, visible }) {
  return (
    <header
      className={cn(
        'pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between px-[clamp(16px,2.6vw,40px)] pt-[clamp(14px,2.2vw,32px)] transition-opacity duration-700',
        visible ? 'opacity-100' : 'opacity-0',
      )}
    >
      <div className="pointer-events-auto leading-none">
        <a href="/" aria-label="Lei Gabriel" className="display text-[clamp(18px,1.6vw,24px)] text-(--fg)">
          Lei Gabriel<sup className="ml-px align-super text-[0.55em]">*</sup>
        </a>
        <p className="ui mt-1.5 text-[clamp(9px,0.72vw,11px)] text-(--muted)">Web developer, graphic designer</p>
      </div>

      <div className="pointer-events-auto relative h-7">
        <nav
          className={cn(
            'absolute right-0 top-0 flex items-center gap-1.5 transition-[opacity,transform,filter] duration-500',
            caseOpen && 'pointer-events-none -translate-y-1 opacity-0 blur-sm',
          )}
        >
          <Button size="icon" onClick={onTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
            {theme === 'dark' ? <Moon className="size-3.5" /> : <Sun className="size-3.5" />}
          </Button>
          <Button onClick={onIndex}>
            Index<sup className="text-[8px] text-(--muted)">{works.length}</sup>
          </Button>
          <Button onClick={onContact}>Contact</Button>
        </nav>
        <Button
          size="icon"
          onClick={onClose}
          aria-label="Close case"
          className={cn(
            'absolute right-0 top-0 transition-[opacity,transform,filter] duration-500',
            !caseOpen && 'pointer-events-none translate-y-1 opacity-0 blur-sm',
          )}
        >
          <X className="size-3.5" />
        </Button>
      </div>
    </header>
  )
}
