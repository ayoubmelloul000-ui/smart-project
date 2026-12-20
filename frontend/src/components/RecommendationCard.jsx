// VALEUR AJOUTÉE : estimation de la durée d'irrigation et recommandations
import { fmtNum } from '../services/format';

const STATUS = {
  IRRIGATE_NOW: ['red', '💧 Irriguer maintenant'],
  SOON: ['orange', '⏳ Irrigation bientôt nécessaire'],
  NOT_NEEDED: ['green', '✅ Pas d\'irrigation nécessaire'],
  UNKNOWN: ['', '— Données insuffisantes'],
};

export default function RecommendationCard({ reco, onRefresh }) {
  if (!reco) return <div className="card"><h2>Recommandation</h2><p className="muted">Chargement…</p></div>;
  const [color, label] = STATUS[reco.status] || STATUS.UNKNOWN;
  return (
    <div className="card reco">
      <div className="card-head">
        <h2>Estimation & recommandation</h2>
        <button className="btn small" onClick={onRefresh}>↻ Actualiser</button>
      </div>
      <span className={`badge ${color} reco-status`}>{label}</span>
      <div className="kv">
        <div><b>{fmtNum(reco.estimatedMinutes)} min</b><span>Durée estimée</span></div>
        <div><b>{fmtNum(reco.estimatedWaterLiters)} L</b><span>Eau estimée</span></div>
        <div><b>{reco.nextIrrigationInMin != null ? `~${reco.nextIrrigationInMin} min` : '—'}</b><span>Prochaine irrigation</span></div>
      </div>
      <ul>{reco.recommendations.map((r) => <li key={r}>{r}</li>)}</ul>
      <small>
        Gain moyen : {fmtNum(reco.gainPerMin)} %/min ({reco.gainSource === 'cycles' ? `${reco.cyclesUsed} derniers cycles` : 'valeur par défaut'})
        · séchage : {reco.dryingRatePerMin != null ? `${fmtNum(reco.dryingRatePerMin, 2)} %/min` : '—'}
        · formule : {reco.formula}
      </small>
    </div>
  );
}
