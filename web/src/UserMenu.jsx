import { useEffect, useRef, useState } from 'react'
import { signOut } from 'firebase/auth'
import { auth } from './firebase'

export default function UserMenu({ email }) {
  const [open, setOpen] = useState(false)
  const boxRef = useRef(null)

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event) {
      if (boxRef.current && !boxRef.current.contains(event.target)) setOpen(false)
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div className="usermenu" ref={boxRef}>
      <button
        className="avatar"
        onClick={() => setOpen(!open)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Compte"
      >
        {email.charAt(0).toUpperCase()}
      </button>

      {open && (
        <div className="usermenu-panel" role="menu">
          <p className="usermenu-email">{email}</p>
          <button className="usermenu-action" onClick={() => signOut(auth)}>
            Se déconnecter
          </button>
        </div>
      )}
    </div>
  )
}