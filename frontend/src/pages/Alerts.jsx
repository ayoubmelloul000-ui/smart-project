import { useEffect, useState } from 'react';
import api, { formatDate, messageErreur } from '../services/api.js';
import { Erreur } from '../components/Badges.jsx';

const couleur = { OPEN: 'red', ACK: 'orange', CLOSED: 'grey' };

export default function Alerts() {
  const [alertes, setAlertes] = useState([]);
  const [erreur, setErreur] = useState('');

  async function charger() {
    try {
      const res = await api.get('/alerts');
      setAlertes(res.data);
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  useEffect(() => {
    charger();
    const timer = setInterval(charger, 5000);
    return () => clearInterval(timer);
  }, []);

  async function acquitter(id) {
    try {
      await api.patch('/alerts/' + id + '/ack');
      charger();
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  return (
    <div>
      <h2>Alertes</h2>
      <Erreur texte={erreur} />
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Parcelle</th>
              <th>Type</th>
              <th>Message</th>
              <th>Statut</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {alertes.map((a) => (
              <tr key={a._id}>
                <td>{formatDate(a.createdAt)}</td>
                <td>{a.parcelId?.name}</td>
                <td>{a.type}</td>
                <td>{a.message}</td>
                <td><span className={'badge ' + couleur[a.status]}>{a.status}</span></td>
                <td>{a.status === 'OPEN' && <button className="btn-small" onClick={() => acquitter(a._id)}>Acquitter</button>}</td>
              </tr>
            ))}
            {alertes.length === 0 && (
              <tr>
                <td colSpan="6">Aucune alerte.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
