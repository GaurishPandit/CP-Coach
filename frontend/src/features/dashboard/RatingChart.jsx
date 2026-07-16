import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

const RANK_THRESHOLDS = [
  { value: 1200, label: 'Pupil', color: '#008000' },
  { value: 1400, label: 'Specialist', color: '#03a89e' },
  { value: 1600, label: 'Expert', color: '#0000ff' },
  { value: 1900, label: 'Cand. Master', color: '#a0a' },
  { value: 2100, label: 'Master', color: '#ff8c00' },
  { value: 2300, label: 'G. Master', color: '#ff0000' },
];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div style={{
      background: 'rgba(17,19,24,0.95)',
      border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: 8,
      padding: '10px 14px',
      fontSize: '0.85rem',
    }}>
      <p style={{ color: 'var(--text-muted)', marginBottom: 4, fontSize: '0.78rem' }}>
        {d.contestName || label}
      </p>
      <p style={{ color: 'var(--color-primary)', fontWeight: 700, fontSize: '1.1rem' }}>
        {d.rating}
      </p>
      <p style={{ color: 'var(--text-secondary)' }}>Rank #{d.rank}</p>
    </div>
  );
};

const getRatingColor = (rating) => {
  if (!rating) return '#808080';
  if (rating >= 2300) return '#ff0000';
  if (rating >= 2100) return '#ff8c00';
  if (rating >= 1900) return '#a0a';
  if (rating >= 1600) return '#0000ff';
  if (rating >= 1400) return '#03a89e';
  if (rating >= 1200) return '#008000';
  return '#808080';
};

const RatingChart = ({ data }) => {
  if (!data?.length) {
    return (
      <div style={{ height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        No contest history yet. Participate in a Codeforces round to see your rating chart.
      </div>
    );
  }

  const currentRating = data[data.length - 1]?.rating;
  const minRating = Math.max(800, Math.min(...data.map((d) => d.rating)) - 100);
  const accentColor = getRatingColor(currentRating);

  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="ratingGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={accentColor} stopOpacity={0.3} />
            <stop offset="95%" stopColor={accentColor} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
        <XAxis
          dataKey="date"
          tickFormatter={(v) => new Date(v).getFullYear()}
          tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          domain={[minRating, 'auto']}
          tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip content={<CustomTooltip />} />
        {RANK_THRESHOLDS.map((t) => (
          <ReferenceLine
            key={t.value}
            y={t.value}
            stroke={t.color}
            strokeDasharray="4 4"
            strokeOpacity={0.3}
          />
        ))}
        <Area
          type="monotone"
          dataKey="rating"
          stroke={accentColor}
          strokeWidth={2.5}
          fill="url(#ratingGradient)"
          dot={false}
          activeDot={{ r: 5, fill: accentColor, strokeWidth: 0 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
};

export default RatingChart;
