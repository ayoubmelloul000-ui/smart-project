import { useEffect, useState } from 'react';
import api, { formatDate, messageErreur } from '../../services/api.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { Erreur } from '../../components/Badges.jsx';

export default function Users() {
  const { user: moi } = useAuth();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'USER' });
  const [erreur, setErreur] = useState('');

  async function charger() {
    try {
      const res = await api.get('/users');
      setUsers(res.data);
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  useEffect(() => {
    charger();
  }, []);

  async function creer(e) {
    e.preventDefault();
    setErreur('');
    try {
      await api.post('/users', form);
      setForm({ name: '', email: '', password: '', role: 'USER' });
      charger();
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  async function modifier(id, donnees) {
    setErreur('');
    try {
      await api.put('/users/' + id, donnees);
      charger();
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  async function supprimer(u) {
    if (!window.confirm('Supprimer ' + u.email + ' ?')) return;
    try {
      await api.delete('/users/' + u._id);
      charger();
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  return (
    <div>
      <h2>Utilisateurs</h2>
      <Erreur texte={erreur} />

      <form className="card form" onSubmit={creer}>
        <h3>Creer un utilisateur</h3>
        <input placeholder="Nom" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        <input type="password" placeholder="Mot de passe (8 car. min, lettres et chiffres)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
          <option value="USER">USER</option>
          <option value="ADMIN">ADMIN</option>
        </select>
        <button className="btn" type="submit">Creer</button>
      </form>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nom</th>
              <th>Email</th>
              <th>Role</th>
              <th>Actif</th>
              <th>Cree le</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>
                  <select value={u.role} disabled={u._id === moi._id} onChange={(e) => modifier(u._id, { role: e.target.value })}>
                    <option value="USER">USER</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </td>
                <td>
                  <input type="checkbox" checked={u.active} disabled={u._id === moi._id} onChange={(e) => modifier(u._id, { active: e.target.checked })} />
                </td>
                <td>{formatDate(u.createdAt)}</td>
                <td>{u._id !== moi._id && <button className="btn-small red" onClick={() => supprimer(u)}>Supprimer</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
