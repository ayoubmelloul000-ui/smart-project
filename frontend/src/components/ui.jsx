// Petits composants d'interface réutilisables
import { useEffect } from 'react';
import { COMMAND_STATUS } from '../services/format';

export function Badge({ color = '', children, title }) {
  return <span className={`badge ${color}`} title={title}>{children}</span>;
}

export function SourceBadge({ source }) {
  if (!source) return null;
  return source === 'simulated'
    ? <Badge color="purple" title="Valeurs simulées (mode simulation du firmware)">◆ Simulé</Badge>
    : <Badge color="green" title="Mesures issues des capteurs réels">● Réel</Badge>;
}

export function DeviceStatus({ status }) {
  if (status === 'ONLINE') return <Badge color="green"><span className="dot pulse" /> En ligne</Badge>;
  if (status === 'OFFLINE') return <Badge color="red"><span className="dot" /> Hors ligne</Badge>;
  return <Badge><span className="dot" /> Inconnu</Badge>;
}

export function ModeBadge({ mode }) {
  return mode === 'AUTO' ? <Badge color="blue">⚙ AUTO</Badge> : <Badge color="orange">✋ MANUEL</Badge>;
}

export function PumpState({ pump }) {
  return pump === 'ON'
    ? <span className="pump on"><span className="drop">💧</span> Pompe ON</span>
    : <span className="pump">⏸ Pompe OFF</span>;
}

export function SeverityBadge({ severity }) {
  const map = { CRITICAL: ['red', 'Critique'], WARNING: ['orange', 'Attention'], INFO: ['blue', 'Info'] };
  const [c, l] = map[severity] || ['', severity];
  return <Badge color={c}>{l}</Badge>;
}

export function AlertStatus({ status }) {
  const map = { NEW: ['red', 'Nouvelle'], ACKNOWLEDGED: ['orange', 'Acquittée'], CLOSED: ['', 'Clôturée'] };
  const [c, l] = map[status] || ['', status];
  return <Badge color={c}>{l}</Badge>;
}

export function CommandStatus({ status, reason }) {
  const [c, l] = COMMAND_STATUS[status] || ['', status];
  return <Badge color={c} title={reason || ''}>{l}{reason ? ` · ${reason}` : ''}</Badge>;
}

export function Stat({ label, value, unit, hint }) {
  return (
    <div className="card stat">
      <span className="label">{label}</span>
      <span className="value">{value}{unit && <small> {unit}</small>}</span>
      {hint && <small>{hint}</small>}
    </div>
  );
}

export function SoilMeter({ value, min, max }) {
  const v = typeof value === 'number' ? Math.max(0, Math.min(100, value)) : 0;
  return (
    <div>
      <div className="meter" title={`Seuils : ${min} % – ${max} %`}>
        <div className="fill" style={{ width: `${v}%` }} />
        <div className="mark" style={{ left: `${min}%` }} />
        <div className="mark" style={{ left: `${max}%` }} />
      </div>
      <div className="meter-legend"><span>Sec</span><span>min {min} % · max {max} %</span><span>Humide</span></div>
    </div>
  );
}

export function Modal({ title, onClose, children, footer }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="card-head"><h2>{title}</h2><button className="btn small" onClick={onClose}>✕</button></div>
        {children}
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function ErrorBox({ error }) {
  return error ? <div className="alert-box error">{error}</div> : null;
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>;
}

export function PeriodFilter({ range, onRange, from, to, onCustom }) {
  const opts = [['1h', '1 h'], ['6h', '6 h'], ['24h', '24 h'], ['7d', '7 j'], ['custom', 'Période…']];
  return (
    <div className="row">
      <div className="seg">
        {opts.map(([k, l]) => <button key={k} className={range === k ? 'on' : ''} onClick={() => onRange(k)}>{l}</button>)}
      </div>
      {range === 'custom' && (
        <>
          <input type="datetime-local" value={from} onChange={(e) => onCustom(e.target.value, to)} style={{ width: 'auto' }} />
          <span className="muted">→</span>
          <input type="datetime-local" value={to} onChange={(e) => onCustom(from, e.target.value)} style={{ width: 'auto' }} />
        </>
      )}
    </div>
  );
}
