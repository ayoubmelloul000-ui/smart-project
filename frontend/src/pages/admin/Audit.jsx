import { useEffect, useState } from 'react';
import api, { formatDate, messageErreur } from '../../services/api.js';
import { Erreur } from '../../components/Badges.jsx';

export default function Audit() {
  const [lignes, setLignes] = useState([]);
  const [erreur, setErreur] = useState('');

  useEffect(() => {
    api
      .get('/admin/audit?limit=200')
      .then((res) => setLignes(res.data))
      .catch((err) => setErreur(messageErreur(err)));
  }, []);

  return (
    <div>
      <h2>Journal d'audit</h2>
      <Erreur texte={erreur} />
      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Utilisateur</th>
              <th>Action</th>
              <th>Cible</th>
              <th>IP</th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l) => (
              <tr key={l._id}>
                <td>{formatDate(l.createdAt)}</td>
                <td>{l.email || '-'}</td>
                <td>{l.action}</td>
                <td>{l.target}</td>
                <td>{l.ip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
