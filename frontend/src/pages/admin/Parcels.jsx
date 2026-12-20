import { useEffect, useState } from 'react';
import api, { messageErreur } from '../../services/api.js';
import { Erreur } from '../../components/Badges.jsx';

const vide = { name: '', deviceId: '', soilMin: 35, soilMax: 60, tempMax: 35, users: [] };

export default function Parcels() {
  const [parcels, setParcels] = useState([]);
  const [devices, setDevices] = useState([]);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(vide);
  const [edition, setEdition] = useState(null);
  const [erreur, setErreur] = useState('');

  async function charger() {
    try {
      const [p, d, u] = await Promise.all([api.get('/parcels'), api.get('/devices'), api.get('/users')]);
      setParcels(p.data);
      setDevices(d.data);
      setUsers(u.data.filter((x) => x.role === 'USER'));
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  useEffect(() => {
    charger();
  }, []);

  const choisirUsers = (e) => Array.from(e.target.selectedOptions).map((o) => o.value);

  async function creer(e) {
    e.preventDefault();
    setErreur('');
    try {
      await api.post('/parcels', {
        ...form,
        soilMin: Number(form.soilMin),
        soilMax: Number(form.soilMax),
        tempMax: Number(form.tempMax)
      });
      setForm(vide);
      charger();
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  async function enregistrer(e) {
    e.preventDefault();
    setErreur('');
    try {
      await api.put('/parcels/' + edition._id, {
        name: edition.name,
        soilMin: Number(edition.soilMin),
        soilMax: Number(edition.soilMax),
        tempMax: Number(edition.tempMax),
        mode: edition.mode,
        users: edition.users
      });
      setEdition(null);
      charger();
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  async function supprimer(p) {
    if (!window.confirm('Supprimer ' + p.name + ' ?')) return;
    try {
      await api.delete('/parcels/' + p._id);
      charger();
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  function commencerEdition(p) {
    setEdition({ ...p, users: (p.users || []).map((u) => u._id) });
  }

  return (
    <div>
      <h2>Parcelles</h2>
      <Erreur texte={erreur} />

      <form className="card form" onSubmit={creer}>
        <h3>Creer une parcelle</h3>
        <input placeholder="Nom" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <select value={form.deviceId} onChange={(e) => setForm({ ...form, deviceId: e.target.value })} required>
          <option value="">-- ESP32 --</option>
          {devices.map((d) => (
            <option key={d._id} value={d.deviceId}>{d.deviceId} ({d.name})</option>
          ))}
        </select>
        <label>Seuil sol min (%) / max (%) / temperature max (°C)</label>
        <div className="row">
          <input type="number" value={form.soilMin} onChange={(e) => setForm({ ...form, soilMin: e.target.value })} />
          <input type="number" value={form.soilMax} onChange={(e) => setForm({ ...form, soilMax: e.target.value })} />
          <input type="number" value={form.tempMax} onChange={(e) => setForm({ ...form, tempMax: e.target.value })} />
        </div>
        <label>Utilisateurs autorises (Ctrl pour en choisir plusieurs)</label>
        <select multiple value={form.users} onChange={(e) => setForm({ ...form, users: choisirUsers(e) })}>
          {users.map((u) => (
            <option key={u._id} value={u._id}>{u.name} ({u.email})</option>
          ))}
        </select>
        <button className="btn" type="submit">Creer</button>
      </form>

      {edition && (
        <form className="card form" onSubmit={enregistrer}>
          <h3>Modifier {edition.deviceId}</h3>
          <input value={edition.name} onChange={(e) => setEdition({ ...edition, name: e.target.value })} required />
          <div className="row">
            <input type="number" value={edition.soilMin} onChange={(e) => setEdition({ ...edition, soilMin: e.target.value })} />
            <input type="number" value={edition.soilMax} onChange={(e) => setEdition({ ...edition, soilMax: e.target.value })} />
            <input type="number" value={edition.tempMax} onChange={(e) => setEdition({ ...edition, tempMax: e.target.value })} />
          </div>
          <select value={edition.mode} onChange={(e) => setEdition({ ...edition, mode: e.target.value })}>
            <option value="AUTO">AUTO</option>
            <option value="MANUAL">MANUAL</option>
          </select>
          <select multiple value={edition.users} onChange={(e) => setEdition({ ...edition, users: choisirUsers(e) })}>
            {users.map((u) => (
              <option key={u._id} value={u._id}>{u.name} ({u.email})</option>
            ))}
          </select>
          <div className="row">
            <button className="btn" type="submit">Enregistrer</button>
            <button className="btn light" type="button" onClick={() => setEdition(null)}>Annuler</button>
          </div>
        </form>
      )}

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nom</th>
              <th>ESP32</th>
              <th>Seuils sol</th>
              <th>Temp max</th>
              <th>Mode</th>
              <th>Utilisateurs</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {parcels.map((p) => (
              <tr key={p._id}>
                <td>{p.name}</td>
                <td>{p.deviceId}</td>
                <td>{p.soilMin}% - {p.soilMax}%</td>
                <td>{p.tempMax}°C</td>
                <td>{p.mode}</td>
                <td>{(p.users || []).map((u) => u.name).join(', ') || '-'}</td>
                <td>
                  <button className="btn-small" onClick={() => commencerEdition(p)}>Modifier</button>{' '}
                  <button className="btn-small red" onClick={() => supprimer(p)}>Supprimer</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
