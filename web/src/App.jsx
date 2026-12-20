import { useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { ref, onValue } from 'firebase/database'
import { auth, db } from './firebase'
import Login from './Login'
import PairKit from './PairKit'
import KitCard from './KitCard'
import HowItWorks from './HowItWorks'
import UserMenu from './UserMenu'
import Logo from './Logo'
import ThemeToggle from './ThemeToggle'
import { useConnection } from './useConnection'

export default function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [kitIds, setKitIds] = useState([])
  const [view, setView] = useState(null)

  useEffect(() => {
    return onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
      setLoading(false)
    })
  }, [])

  useEffect(() => {
    if (!user) {
      setKitIds([])
      return
    }
    return onValue(ref(db, `users/${user.uid}/kits`), (snapshot) => {
      setKitIds(snapshot.exists() ? Object.keys(snapshot.val()) : [])
    })
  }, [user])

  const connected = useConnection()

  if (loading) return <div className="boot"><Logo size={34} /></div>
  if (!user) return <Login />

  const hasKits = kitIds.length > 0
  let current = view ?? (hasKits ? 'kits' : 'add')
  if (current === 'kits' && !hasKits) current = 'add'

  return (
    <>
      <div className="topstack">
        <header className="topbar">
          <div className="brand">
            <Logo />
            <span>Smarthome</span>
          </div>

          <nav className="tabs">
            {hasKits && (
              <button
                className={current === 'kits' ? 'tab active' : 'tab'}
                onClick={() => setView('kits')}
              >
                Mes kits
              </button>
            )}
            <button
              className={current === 'add' ? 'tab active' : 'tab'}
              onClick={() => setView('add')}
            >
              Ajouter un kit
            </button>
            <button
              className={current === 'guide' ? 'tab active' : 'tab'}
              onClick={() => setView('guide')}
            >
              Comment ça marche
            </button>
          </nav>

          <div className="topbar-right">
            <ThemeToggle />
            <UserMenu email={user.email} />
          </div>
        </header>

        {!connected && (
          <p className="offline-bar" role="status">
            Hors ligne. Les valeurs affichées sont les dernières reçues.
          </p>
        )}
      </div>

      <main>
        {current === 'kits' &&
          kitIds.map((id) => <KitCard key={id} kitId={id} uid={user.uid} />)}

        {current === 'add' && (
          <div className="narrow">
            {!hasKits && (
              <p className="lead">
                Aucun kit relié pour l'instant. Prenez l'étiquette collée sous le
                boîtier : elle porte les deux valeurs à saisir ci-dessous.
              </p>
            )}
            <PairKit uid={user.uid} onPaired={() => setView('kits')} />
          </div>
        )}

        {current === 'guide' && <HowItWorks />}
      </main>
    </>
  )
}