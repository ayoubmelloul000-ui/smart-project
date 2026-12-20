import { useEffect, useState } from 'react';
import api, { formatDate, messageErreur } from '../../services/api.js';
import { Erreur, StatusBadge } from '../../components/Badges.jsx';

export default function Devices() {
  const [devices, setDevices] = useState([]);
  const [form, setForm] = useState({ deviceId: '', name: '' });
  const [erreur, setErreur] = useState('');

  async function charger() {
    try {
      const res = await api.get('/devices');
      setDevices(res.data);
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  useEffect(() => {
    charger();
    const timer = setInterval(charger, 5000);
    return () => clearInterval(timer);
  }, []);

  async function creer(e) {
    e.preventDefault();
    setErreur('');
    try {
      await api.post('/devices', form);
      setForm({ deviceId: '', name: '' });
      charger();
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  async function renommer(d) {
    const name = window.prompt('Nouveau nom', d.name);
    if (!name) return;
    try {
      await api.put('/devices/' + d._id, { name });
      charger();
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  async function supprimer(d) {
    if (!window.confirm('Supprimer ' + d.deviceId + ' ?')) return;
    try {
      await api.delete('/devices/' + d._id);
      charger();
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  return (
    <div>
      <h2>Equipements ESP32</h2>
      <Erreur texte={erreur} />

      <form className="card form" onSubmit={creer}>
        <h3>Enregistrer un ESP32</h3>
        <input placeholder="deviceId (ex: esp32-irr-02)" value={form.deviceId} onChange={(e) => setForm({ ...form, deviceId: e.target.value })} required />
        <input placeholder="Nom" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <button className="btn" type="submit">Ajouter</button>
      </form>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>deviceId</th>
              <th>Nom</th>
              <th>Etat</th>
              <th>Derniere activite</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {devices.map((d) => (
              <tr key={d._id}>
                <td>{d.deviceId}</td>
                <td>{d.name}</td>
                <td><StatusBadge online={d.status === 'online'} /></td>
                <td>{formatDate(d.lastSeen)}</td>
                <td>
                  <button className="btn-small" onClick={() => renommer(d)}>Renommer</button>{' '}
                  <button className="btn-small red" onClick={() => supprimer(d)}>Supprimer</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
