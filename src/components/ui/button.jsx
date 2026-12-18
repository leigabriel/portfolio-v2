import { Slot } from '@radix-ui/react-slot'
import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'ui inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full outline-none transition-[background-color,color,opacity,transform] duration-300 focus-visible:ring-2 focus-visible:ring-(--fg) disabled:pointer-events-none disabled:opacity-30 active:scale-95',
  {
    variants: {
      variant: {
        pill: 'bg-(--pill) text-(--fg) backdrop-blur-md hover:bg-(--pill-hover)',
        solid: 'bg-(--solid) text-(--solid-fg) hover:opacity-80',
        ghost: 'bg-transparent text-(--fg) hover:bg-(--pill)',
      },
      size: {
        sm: 'h-7 px-3 text-[11px]',
        md: 'h-8 px-4 text-[12px]',
        icon: 'size-7 text-[11px]',
        iconSm: 'size-6',
      },
    },
    defaultVariants: { variant: 'pill', size: 'sm' },
  },
)

export function Button({ className, variant, size, asChild = false, ...props }) {
  const Comp = asChild ? Slot : 'button'
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />
}
