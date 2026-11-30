import { type ReactNode, useEffect, useState } from 'react'
import './Expander.css'

export const EXPANDER_CLOSE_MS = 190

interface ExpanderProps {
  open: boolean
  children: ReactNode
}

export function Expander({ open, children }: ExpanderProps) {
  const [kept, setKept] = useState(children)
  const [rendered, setRendered] = useState(open)
  const [openedAfterMount, setOpenedAfterMount] = useState(false)

  if (open && children !== kept) {
    setKept(children)
  }

  if (open && !rendered) {
    setRendered(true)
    setOpenedAfterMount(true)
  }

  useEffect(() => {
    if (open || !rendered) {
      return
    }

    const timer = setTimeout(() => setRendered(false), EXPANDER_CLOSE_MS)

    return () => clearTimeout(timer)
  }, [open, rendered])

  if (!rendered) {
    return null
  }

  return (
    <div className="expander" data-open={open || undefined} data-animate={openedAfterMount || undefined}>
      <div className="expander-inner" inert={!open}>
        {open ? children : kept}
      </div>
    </div>
  )
}
