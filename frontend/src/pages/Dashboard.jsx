import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { messageErreur } from '../services/api.js';
import ParcelCard from '../components/ParcelCard.jsx';
import { Erreur } from '../components/Badges.jsx';

export default function Dashboard() {
  const [parcels, setParcels] = useState([]);
  const [alertes, setAlertes] = useState(0);
  const [erreur, setErreur] = useState('');

  async function charger() {
    try {
      const [p, a] = await Promise.all([api.get('/parcels'), api.get('/alerts?status=OPEN')]);
      setParcels(p.data);
      setAlertes(a.data.length);
      setErreur('');
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  // temps reel : rafraichissement toutes les 5 secondes
  useEffect(() => {
    charger();
    const timer = setInterval(charger, 2000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div>
      <h2>Tableau de bord</h2>
      <Erreur texte={erreur} />
      {alertes > 0 && (
        <p className="alert-banner">
          {alertes} alerte(s) ouverte(s) — <Link to="/alerts">voir</Link>
        </p>
      )}
      {parcels.length === 0 && !erreur && <p>Aucune parcelle autorisee pour votre compte.</p>}
      <div className="grid">
        {parcels.map((p) => (
          <ParcelCard key={p._id} parcel={p} />
        ))}
      </div>
    </div>
  );
}
