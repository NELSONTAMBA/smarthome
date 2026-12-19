import { useEffect, useState } from 'react'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { ref, onValue } from 'firebase/database'
import { auth, db } from './firebase'
import Login from './Login'
import PairKit from './PairKit'
import KitCard from './KitCard'

export default function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [kitIds, setKitIds] = useState([])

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
    const kitsRef = ref(db, `users/${user.uid}/kits`)
    return onValue(kitsRef, (snapshot) => {
      setKitIds(snapshot.exists() ? Object.keys(snapshot.val()) : [])
    })
  }, [user])

  if (loading) return <p className="center">Chargement…</p>
  if (!user) return <Login />

  return (
    <div className="app">
      <header>
        <h1>Smarthome</h1>
        <button onClick={() => signOut(auth)}>Se déconnecter</button>
      </header>

      {kitIds.length === 0 ? (
        <p className="muted" style={{ marginBottom: 24 }}>
          Aucun kit lié pour l'instant.
        </p>
      ) : (
        <ul className="kits">
          {kitIds.map((id) => <KitCard key={id} kitId={id} />)}
        </ul>
      )}

      <PairKit uid={user.uid} />
    </div>
  )
}