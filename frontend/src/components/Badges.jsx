export function SourceBadge({ source }) {
  if (source === 'simulated') return <span className="badge orange">Simule</span>;
  if (source === 'real') return <span className="badge green">Reel</span>;
  return null;
}

export function StatusBadge({ online }) {
  return online ? <span className="badge green">En ligne</span> : <span className="badge red">Hors ligne</span>;
}

export function Erreur({ texte }) {
  return texte ? <p className="error">{texte}</p> : null;
}
