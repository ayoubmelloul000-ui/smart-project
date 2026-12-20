import { useState } from 'react';
import api, { messageErreur } from '../services/api.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { Erreur } from '../components/Badges.jsx';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [alerts, setAlerts] = useState(user.preferences?.alerts ?? true);
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');

  async function enregistrer(e) {
    e.preventDefault();
    setMessage('');
    setErreur('');
    try {
      const res = await api.put('/auth/me', { name, alerts });
      setUser(res.data);
      setMessage('Profil enregistre');
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  return (
    <div>
      <h2>Mon profil</h2>
      <form className="card form" onSubmit={enregistrer}>
        <p>
          Email : <b>{user.email}</b> — Role : <b>{user.role}</b>
        </p>
        <label>Nom</label>
        <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
        <label>
          <input type="checkbox" checked={alerts} onChange={(e) => setAlerts(e.target.checked)} /> Recevoir les alertes
        </label>
        {message && <p className="info">{message}</p>}
        <Erreur texte={erreur} />
        <button className="btn" type="submit">
          Enregistrer
        </button>
      </form>
    </div>
  );
}
