import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

const CustomTooltip = ({ active, payload }) => {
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
      <p style={{ color: 'var(--text-primary)', fontWeight: 600, marginBottom: 4 }}>{d.tag}</p>
      <p style={{ color: 'var(--text-secondary)' }}>Solved: <strong style={{ color: 'var(--color-success)' }}>{d.solved}</strong> / {d.attempts}</p>
      <p style={{ color: 'var(--text-secondary)' }}>Fail Rate: <strong style={{ color: d.failRatio > 50 ? 'var(--color-danger)' : 'var(--color-warning)' }}>{d.failRatio}%</strong></p>
    </div>
  );
};

const getBarColor = (failRatio) => {
  if (failRatio > 60) return '#ef4444';
  if (failRatio > 40) return '#f59e0b';
  if (failRatio > 20) return '#3b82f6';
  return '#10b981';
};

const TopicChart = ({ data, mode = 'failRatio' }) => {
  if (!data?.length) {
    return (
      <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        No topic data yet. Sync your Codeforces submissions to see topic breakdown.
      </div>
    );
  }

  const chartData = data
    .slice(0, 12)
    .map((d) => ({ ...d, tag: d.tag.length > 18 ? d.tag.slice(0, 17) + '…' : d.tag }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 24, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
        <XAxis
          type="number"
          domain={[0, 100]}
          tickFormatter={(v) => `${v}%`}
          tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="tag"
          width={130}
          tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
        <Bar dataKey="failRatio" radius={[0, 4, 4, 0]} maxBarSize={18}>
          {chartData.map((entry, index) => (
            <Cell key={index} fill={getBarColor(entry.failRatio)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
};

export default TopicChart;
