export default function HowItWorks() {
  return (
    <div className="guide">
      <h2>Le chemin d'une mesure</h2>
      <p>
        Le kit ne contient pas de serveur. Chaque carte parle directement à une base
        de données hébergée, et le site écoute cette même base. Il n'y a donc jamais
        de machine intermédiaire à maintenir.
      </p>

      <svg
        className="diagram"
        viewBox="0 0 760 290"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Les capteurs alimentent l'ESP8266, qui échange avec Firebase, que le navigateur écoute. La Pico 2 dialogue avec l'ESP8266 par liaison série."
      >
        <defs>
          <marker id="head" viewBox="0 0 10 10" refX="9" refY="5"
                  markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="var(--dim)" />
          </marker>
        </defs>

        <g fill="var(--panel)" stroke="var(--line)" strokeWidth="1">
          <rect x="8"   y="52"  width="150" height="64" rx="12" />
          <rect x="218" y="52"  width="150" height="64" rx="12" />
          <rect x="428" y="52"  width="150" height="64" rx="12" />
          <rect x="618" y="52"  width="134" height="64" rx="12" />
          <rect x="218" y="196" width="150" height="64" rx="12" />
        </g>

        <g fill="var(--ink)" fontFamily="Space Grotesk, sans-serif" fontSize="15" textAnchor="middle">
          <text x="83"  y="80">Capteurs</text>
          <text x="293" y="80">ESP8266</text>
          <text x="503" y="80">Firebase</text>
          <text x="685" y="80">Navigateur</text>
          <text x="293" y="224">Pico 2</text>
        </g>

        <g fill="var(--dim)" fontFamily="Inter, sans-serif" fontSize="12" textAnchor="middle">
          <text x="83"  y="100">température, lumière</text>
          <text x="293" y="100">Wi-Fi, horloge NTP</text>
          <text x="503" y="100">base + règles</text>
          <text x="685" y="100">votre écran</text>
          <text x="293" y="244">écran OLED, boutons</text>
          <text x="188" y="74">lecture</text>
          <text x="398" y="74">HTTPS</text>
          <text x="598" y="74">temps réel</text>
          <text x="320" y="160">liaison série</text>
        </g>

        <g stroke="#6b7693" strokeWidth="1.5" markerEnd="url(#head)">
          <line x1="160" y1="84" x2="214" y2="84" />
        </g>
        <g stroke="#6b7693" strokeWidth="1.5" markerStart="url(#head)" markerEnd="url(#head)">
          <line x1="372" y1="84"  x2="424" y2="84" />
          <line x1="582" y1="84"  x2="614" y2="84" />
          <line x1="293" y1="192" x2="293" y2="120" />
        </g>
      </svg>

      <h2>Pourquoi deux états par lampe</h2>
      <p>
        Un interrupteur sur l'écran n'allume rien tout seul : il écrit une intention,
        appelée <em>desired</em>. La carte la lit, actionne la sortie, puis écrit ce
        qu'elle a réellement fait, appelé <em>actual</em>. Tant que les deux diffèrent,
        le site affiche « en cours ». Si la carte est débranchée, l'écran le montre au
        lieu de prétendre que la lampe est allumée.
      </p>

      <h2>Local et distant, au même niveau</h2>
      <p>
        Les boutons physiques reliés à la Pico 2 agissent sans passer par internet. La
        commande part de la Pico vers l'ESP8266 par liaison série, l'ESP8266 la publie
        ensuite en ligne. Une coupure réseau n'éteint donc pas la maison : elle suspend
        seulement l'affichage à distance, qui se resynchronise au retour.
      </p>

      <h2>Deux valeurs sur l'étiquette</h2>
      <p>
        L'identifiant du kit est une suite longue et tirée au hasard : c'est l'adresse
        du kit dans la base. Le code, lui, ne sert qu'une fois, pour rattacher le kit à
        un compte. Une fois le kit attribué, plus personne ne peut le revendiquer, même
        en connaissant le code.
      </p>

      <h2>La sécurité n'est pas dans la page</h2>
      <p>
        Le navigateur ne décide rien. Chaque lecture et chaque écriture sont soumises à
        des règles évaluées sur le serveur : elles seules savent qui possède quel kit.
        Modifier le code de la page dans son navigateur ne donne donc aucun accès
        supplémentaire, et l'historique des mesures, une fois écrit, ne peut plus être
        modifié.
      </p>
    </div>
  )
}