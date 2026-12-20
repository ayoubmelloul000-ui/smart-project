import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export default function HistoryChart({ data, period }) {
  const format = (t) => {
    const d = new Date(t);
    if (period === '5m' || period === '15m') return d.toLocaleTimeString('fr-FR');
    return period === '1h' || period === '24h'
      ? d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
      : d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) + ' ' + d.getHours() + 'h';
  };

  if (data.length === 0) return <p>Aucune donnee sur cette periode.</p>;

  return (
    <div style={{ width: '100%', height: 300 }}>
      <ResponsiveContainer>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="time" tickFormatter={format} minTickGap={30} />
          <YAxis yAxisId="left" domain={[0, 100]} unit="%" />
          <YAxis yAxisId="right" orientation="right" unit="°C" />
          <Tooltip labelFormatter={(t) => new Date(t).toLocaleString('fr-FR')} />
          <Legend />
          <Line yAxisId="left" type="monotone" dataKey="soilMoisture" name="Sol (%)" stroke="#2e7d32" dot={false} isAnimationActive={false} />
          <Line yAxisId="left" type="monotone" dataKey="airHumidity" name="Air (%)" stroke="#1976d2" dot={false} isAnimationActive={false} />
          <Line yAxisId="right" type="monotone" dataKey="temperature" name="Temp (°C)" stroke="#e65100" dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
