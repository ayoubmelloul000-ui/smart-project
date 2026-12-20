import { useEffect, useState } from 'react';
import api, { formatDate, messageErreur } from '../services/api.js';
import { Erreur } from '../components/Badges.jsx';

const couleur = { OK: 'green', PENDING: 'orange', REJECTED: 'red', TIMEOUT: 'grey' };

export default function Commands() {
  const [commandes, setCommandes] = useState([]);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    function charger() {
      api
        .get('/commands?limit=100')
        .then((res) => setCommandes(res.data))
        .catch((err) => setErreur(messageErreur(err)));
    }
    charger();
    const timer = setInterval(charger, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div>
      <h2>Historique des commandes</h2>
      <Erreur texte={erreur} />
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Parcelle</th>
              <th>Utilisateur</th>
              <th>Action</th>
              <th>Statut</th>
              <th>Raison</th>
            </tr>
          </thead>
          <tbody>
            {commandes.map((c) => (
              <tr key={c._id}>
                <td>{formatDate(c.createdAt)}</td>
                <td>{c.parcelId?.name}</td>
                <td>{c.userId?.name || 'systeme'}</td>
                <td>
                  {c.action} {c.value || (c.soilMin != null ? c.soilMin + '-' + c.soilMax : '')}
                </td>
                <td><span className={'badge ' + couleur[c.status]}>{c.status}</span></td>
                <td>{c.reason || ''}</td>
              </tr>
            ))}
            {commandes.length === 0 && (
              <tr>
                <td colSpan="6">Aucune commande.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
