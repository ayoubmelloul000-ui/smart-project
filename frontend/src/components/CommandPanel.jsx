import { useState } from 'react';
import api, { messageErreur } from '../services/api.js';
import { Erreur } from './Badges.jsx';

export default function CommandPanel({ parcel, onDone }) {
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');

  async function envoyer(action, value) {
    setErreur('');
    setMessage('Commande envoyee...');
    try {
      const res = await api.post('/parcels/' + parcel._id + '/commands', { action, value });
      // attend l'ack de l'ESP32 puis relit le statut
      setTimeout(async () => {
        const liste = await api.get('/commands?limit=5');
        const cmd = liste.data.find((c) => c.commandId === res.data.commandId);
        if (cmd?.status === 'OK') setMessage('Commande acceptee par l\'ESP32');
        else if (cmd?.status === 'REJECTED') setMessage('');
        else setMessage('En attente de reponse de l\'ESP32...');
        if (cmd?.status === 'REJECTED') setErreur('Refusee par l\'ESP32 : ' + (cmd.reason || ''));
        onDone();
      }, 2500);
    } catch (err) {
      setMessage('');
      setErreur(messageErreur(err));
    }
  }

  const manuel = parcel.mode === 'MANUAL';

  return (
    <div className="card">
      <h3>Commandes</h3>
      <p>
        Mode actuel : <b>{parcel.mode}</b>
      </p>
      <div className="row">
        <button className={parcel.mode === 'AUTO' ? 'btn' : 'btn light'} onClick={() => envoyer('MODE', 'AUTO')}>
          Mode AUTO
        </button>
        <button className={manuel ? 'btn' : 'btn light'} onClick={() => envoyer('MODE', 'MANUAL')}>
          Mode MANUEL
        </button>
      </div>
      <p>
        Pompe : <b>{parcel.pump}</b>
      </p>
      <div className="row">
        <button className="btn" disabled={!manuel} onClick={() => envoyer('PUMP', 'ON')}>
          Pompe ON
        </button>
        <button className="btn light" disabled={!manuel} onClick={() => envoyer('PUMP', 'OFF')}>
          Pompe OFF
        </button>
      </div>
      {!manuel && <small>Passez en mode MANUEL pour commander la pompe.</small>}
      {message && <p className="info">{message}</p>}
      <Erreur texte={erreur} />
    </div>
  );
}
