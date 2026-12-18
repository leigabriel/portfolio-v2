import * as DialogPrimitive from '@radix-ui/react-dialog'
import { cn } from '@/lib/utils'

export const Dialog = DialogPrimitive.Root
export const DialogTitle = DialogPrimitive.Title
export const DialogDescription = DialogPrimitive.Description
export const DialogClose = DialogPrimitive.Close

export function DialogContent({ className, children, ...props }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-40 bg-(--bg)/70 backdrop-blur-xl data-[state=closed]:animate-[fade-out_0.35s_ease_forwards] data-[state=open]:animate-[fade-in_0.5s_ease]" />
      <DialogPrimitive.Content
        className={cn(
          'fixed z-50 outline-none data-[state=closed]:animate-[fade-out_0.3s_ease_forwards] data-[state=open]:animate-[rise-in_0.7s_var(--ease-out-expo)]',
          className,
        )}
        {...props}
      >
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}
