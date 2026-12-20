import { Link } from 'react-router-dom';
import { formatDate } from '../services/api.js';
import { SourceBadge, StatusBadge } from './Badges.jsx';

export default function ParcelCard({ parcel }) {
  const m = parcel.latest;
  const online = parcel.device?.status === 'online';

  return (
    <div className="card">
      <div className="row between">
        <h3>{parcel.name}</h3>
        <StatusBadge online={online} />
      </div>
      {m ? (
        <>
          <div className="values">
            <div>
              <span className="big">{m.soilMoisture.toFixed(1)}%</span>
              <small>Humidite du sol</small>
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
            Pompe : <span className={'badge ' + (parcel.pump === 'ON' ? 'blue' : 'grey')}>{parcel.pump}</span> Mode :{' '}
            <span className="badge grey">{parcel.mode}</span> <SourceBadge source={m.meta?.source} />
          </p>
          <small>Derniere mesure : {formatDate(m.timestamp)}</small>
        </>
      ) : (
        <p>Aucune mesure pour le moment.</p>
      )}
      <p>
        <Link className="btn" to={'/parcels/' + parcel._id}>
          Details
        </Link>
      </p>
    </div>
  );
}
