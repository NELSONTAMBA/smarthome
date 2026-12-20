import { useEffect, useState } from 'react'
import { ref, onValue } from 'firebase/database'
import { db } from './firebase'

export function useConnection() {
  const [connected, setConnected] = useState(true)

  useEffect(() => {
    return onValue(ref(db, '.info/connected'), (snapshot) => {
      setConnected(snapshot.val() === true)
    })
  }, [])

  return connected
}