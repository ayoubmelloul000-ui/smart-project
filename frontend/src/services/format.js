// Formats d'affichage (français)
export const fmtNum = (v, digits = 1) => (v === null || v === undefined || Number.isNaN(v) ? '—' : Number(v).toFixed(digits).replace('.', ','));

export const fmtDate = (d) => (d ? new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—');

export const fmtTime = (d) => (d ? new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '');

export function fmtAgo(d) {
  if (!d) return 'jamais';
  const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 5) return 'à l\'instant';
  if (s < 60) return `il y a ${s} s`;
  if (s < 3600) return `il y a ${Math.round(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.round(s / 3600)} h`;
  return `il y a ${Math.round(s / 86400)} j`;
}

export function fmtDuration(sec) {
  if (sec === null || sec === undefined) return '—';
  if (sec < 60) return `${sec} s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s ? `${m} min ${s} s` : `${m} min`;
}

export const ALERT_LABELS = {
  SOIL_DRY: 'Sol trop sec',
  SOIL_TOO_WET: 'Sol saturé',
  TEMP_HIGH: 'Température élevée',
  SENSOR_ERROR: 'Erreur capteur',
  DEVICE_OFFLINE: 'ESP32 hors ligne',
  PUMP_TIMEOUT: 'Arrêt de sécurité pompe',
  CONFIG_REJECTED: 'Configuration refusée',
};

export const TRIGGER_LABELS = {
  AUTO: 'Automatique', MANUAL: 'Manuel', TIMER: 'Minuterie', SAFETY: 'Sécurité', MODE_CHANGE: 'Changement de mode', UNKNOWN: '—',
};

export const COMMAND_STATUS = {
  PENDING: ['orange', 'En attente'], EXECUTED: ['green', 'Exécutée'], REJECTED: ['red', 'Refusée'], TIMEOUT: ['red', 'Sans réponse'], FAILED: ['red', 'Échec'],
};
