import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export const cn = (...inputs) => twMerge(clsx(inputs))
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const pad = (n) => String(n).padStart(2, '0')
