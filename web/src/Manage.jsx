import PairKit from './PairKit'
import KitSettings from './KitSettings'

export default function Manage({ uid, email, kitIds, onAdded }) {
  return (
    <div className="manage">
      <PairKit uid={uid} email={email} onPaired={onAdded} />

      {kitIds.length === 0 ? (
        <p className="muted">
          Vous n'avez aucun kit pour le moment. Ajoutez-en un ci-dessus pour
          pouvoir le configurer, le partager ou le retirer.
        </p>
      ) : (
        kitIds.map((id) => <KitSettings key={id} kitId={id} uid={uid} />)
      )}
    </div>
  )
}