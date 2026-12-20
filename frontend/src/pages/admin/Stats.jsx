import { useEffect, useState } from 'react';
import api, { messageErreur } from '../../services/api.js';
import { Erreur } from '../../components/Badges.jsx';

export default function Stats() {
  const [s, setS] = useState(null);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    api
      .get('/admin/stats')
      .then((res) => setS(res.data))
      .catch((err) => setErreur(messageErreur(err)));
  }, []);

  if (!s) return <Erreur texte={erreur} />;

  const tuile = (titre, valeur) => (
    <div className="card center-text">
      <span className="big">{valeur}</span>
      <small>{titre}</small>
    </div>
  );

  return (
    <div>
      <h2>Statistiques</h2>
      <div className="grid">
        {tuile('Utilisateurs', s.users)}
        {tuile('Parcelles', s.parcels)}
        {tuile('ESP32 en ligne', s.online + ' / ' + s.devices)}
        {tuile('Alertes ouvertes', s.alertesOuvertes)}
        {tuile('Mesures (24 h)', s.mesures24h)}
      </div>

      <div className="grid">
        <div className="card">
          <h3>Commandes par statut</h3>
          <ul>{s.commandes.map((c) => <li key={c._id}>{c._id} : {c.count}</li>)}</ul>
        </div>
        <div className="card">
          <h3>Mesures par source (24 h)</h3>
          <ul>{s.parSource.map((c) => <li key={c._id}>{c._id === 'simulated' ? 'simulees' : 'reelles'} : {c.count}</li>)}</ul>
        </div>
        <div className="card">
          <h3>Repartition humidite du sol (24 h)</h3>
          <ul>
            {s.repartitionSol.map((b) => (
              <li key={b._id}>{b._id === 'autre' ? 'autre' : b._id + ' - ' + (b._id === 75 ? 100 : b._id + 25) + ' %'} : {b.count}</li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3>Irrigation par parcelle</h3>
          <ul>
            {s.dureeParParcelle.map((p, i) => (
              <li key={i}>{p.parcel} : {p.cycles} cycle(s), {p.totalSec} s</li>
            ))}
            {s.dureeParParcelle.length === 0 && <li>Aucun cycle termine.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
