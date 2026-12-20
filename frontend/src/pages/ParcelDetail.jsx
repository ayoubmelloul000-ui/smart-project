import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { formatDate, messageErreur } from '../services/api.js';
import HistoryChart from '../components/HistoryChart.jsx';
import CommandPanel from '../components/CommandPanel.jsx';
import { Erreur, SourceBadge, StatusBadge } from '../components/Badges.jsx';

export default function ParcelDetail() {
  const { id } = useParams();
  const [parcel, setParcel] = useState(null);
  const [period, setPeriod] = useState('5m');
  const [history, setHistory] = useState([]);
  const [cycles, setCycles] = useState([]);
  const [reco, setReco] = useState(null);
  const [erreur, setErreur] = useState('');

  async function chargerLive() {
    try {
      const [p, c, r] = await Promise.all([
        api.get('/parcels/' + id),
        api.get('/parcels/' + id + '/cycles'),
        api.get('/parcels/' + id + '/recommendation')
      ]);
      setParcel(p.data);
      setCycles(c.data);
      setReco(r.data);
      setErreur('');
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  async function chargerHistorique() {
    try {
      const h = await api.get('/parcels/' + id + '/history?period=' + period);
      setHistory(h.data);
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  useEffect(() => {
    chargerLive();
    const timer = setInterval(chargerLive, 2000);
    return () => clearInterval(timer);
  }, [id]);

  useEffect(() => {
    chargerHistorique();
    const timer = setInterval(chargerHistorique, 3000);
    return () => clearInterval(timer);
  }, [id, period]);

  if (erreur && !parcel) {
    return (
      <div>
        <Erreur texte={erreur} />
        <Link to="/">Retour</Link>
      </div>
    );
  }
  if (!parcel) return <p>Chargement...</p>;

  const m = parcel.latest;
  const contientSimule = history.some((h) => h.sources?.includes('simulated'));

  return (
    <div>
      <p>
        <Link to="/">← Retour</Link>
      </p>
      <div className="row between">
        <h2>{parcel.name}</h2>
        <StatusBadge online={parcel.device?.status === 'online'} />
      </div>
      <Erreur texte={erreur} />

      <div className="grid">
        <div className="card">
          <h3>Mesures en direct</h3>
          {m ? (
            <>
              <div className="values">
                <div>
                  <span className="big">{m.soilMoisture.toFixed(1)}%</span>
                  <small>Sol (seuils {parcel.soilMin}-{parcel.soilMax}%)</small>
                </div>
                <div>
                  <span className="big">{m.temperature.toFixed(1)}°C</span>
                  <small>Temperature</small>
                </div>
                <div>
                  <span className="big">{m.airHumidity.toFixed(0)}%</span>
                  <small>Humidite air</small>
                </div>
              </div>
              <p>
                Source : <SourceBadge source={m.meta?.source} />
              </p>
              <small>Mesure du {formatDate(m.timestamp)}</small>
            </>
          ) : (
            <p>Aucune mesure.</p>
          )}
        </div>

        <CommandPanel parcel={parcel} onDone={chargerLive} />

        <div className="card">
          <h3>Recommandation d'irrigation</h3>
          {reco && reco.available ? (
            <>
              <p className={reco.urgent ? 'error' : ''}>{reco.message}</p>
              {reco.needed && <p>Duree estimee : <b>{reco.estimatedSec} s</b></p>}
            </>
          ) : (
            <p>{reco?.message || '...'}</p>
          )}
        </div>
      </div>

      <div className="card">
        <div className="row between">
          <h3>Historique</h3>
          <select value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="5m">5 minutes (secondes)</option>
            <option value="15m">15 minutes (secondes)</option>
            <option value="1h">Derniere heure</option>
            <option value="24h">24 heures</option>
            <option value="7d">7 jours</option>
            <option value="30d">30 jours</option>
          </select>
        </div>
        {contientSimule && <p className="badge orange">Cette periode contient des donnees simulees</p>}
        <HistoryChart data={history} period={period} />
      </div>

      <div className="card">
        <h3>Journal des cycles d'irrigation</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Debut</th>
                <th>Fin</th>
                <th>Duree</th>
                <th>Mode</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {cycles.map((c) => (
                <tr key={c._id}>
                  <td>{formatDate(c.startedAt)}</td>
                  <td>{c.endedAt ? formatDate(c.endedAt) : 'en cours'}</td>
                  <td>{c.durationSec != null ? c.durationSec + ' s' : '-'}</td>
                  <td>{c.mode}</td>
                  <td><SourceBadge source={c.source} /></td>
                </tr>
              ))}
              {cycles.length === 0 && (
                <tr>
                  <td colSpan="5">Aucun cycle.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
