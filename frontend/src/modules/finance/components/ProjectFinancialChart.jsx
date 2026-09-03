import React, { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import api from '@/core/api/client';
import { useTranslation } from 'react-i18next';

export default function ProjectFinancialChart({ projectId }) {
  const { t } = useTranslation();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchChartData = async () => {
    try {
      setLoading(true);
      let url = `/finance/project-chart?projectId=${projectId}`;
      if (startDate) url += `&startDate=${startDate}`;
      if (endDate) url += `&endDate=${endDate}`;

      const res = await api.get(url);
      setData(res.data.data);
    } catch (err) {
      console.error('Error fetching chart data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (projectId) {
      fetchChartData();
    }
  }, [projectId, startDate, endDate]);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass-panel" style={{ padding: '12px', fontSize: '0.9rem' }}>
          <p style={{ fontWeight: 'bold', marginBottom: '8px' }}>{label}</p>
          {payload.map((entry, index) => (
            <p key={index} style={{ color: entry.color, margin: '4px 0' }}>
              {entry.name}: {entry.value.toLocaleString()} MAD
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="glass-panel" style={{ padding: '24px', marginTop: '32px', marginBottom: '32px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '1.4rem', margin: 0, color: 'var(--text-primary)' }}>{t('finance.financial_evolution', 'Évolution Financière')}</h2>
        <div style={{ display: 'flex', gap: '16px' }}>
          <div className="input-group" style={{ margin: 0 }}>
            <input
              type="date"
              className="input-field"
              style={{ padding: '8px' }}
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              title={t('finance.start_date', 'Date de début')}
            />
          </div>
          <div className="input-group" style={{ margin: 0 }}>
            <input
              type="date"
              className="input-field"
              style={{ padding: '8px' }}
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              title={t('finance.end_date', 'Date de fin')}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ height: '400px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {t('common.loading', 'Loading...')}
        </div>
      ) : (
        <div style={{ height: '400px', width: '100%' }}>
          {data.length === 0 ? (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
              {t('common.no_data', 'No data available')}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                margin={{ top: 20, right: 30, left: 20, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.1} vertical={false} />
                <XAxis
                  dataKey="date"
                  stroke="var(--text-secondary)"
                  tick={{ fill: 'var(--text-secondary)' }}
                  tickMargin={10}
                />
                <YAxis
                  stroke="var(--text-secondary)"
                  tick={{ fill: 'var(--text-secondary)' }}
                  tickFormatter={(value) => value >= 1000 ? `${value / 1000}k` : value}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ paddingTop: '20px' }} />

                <ReferenceLine y={0} stroke="var(--text-primary)" strokeWidth={1} opacity={0.5} />

                {/* Green Line: Ideal Balance (Budget - Expenses) */}
                <Line
                  type="monotone"
                  dataKey="idealBalance"
                  name={t('finance.ideal_balance', 'Reste Budgétaire Théorique')}
                  stroke="var(--success)"
                  strokeWidth={3}
                  dot={{ r: 4, fill: 'var(--success)', strokeWidth: 0 }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                />

                {/* Red Line: Actual Balance (Received - Expenses) */}
                <Line
                  type="monotone"
                  dataKey="actualBalance"
                  name={t('finance.actual_balance', 'Trésorerie Réelle (Cash Flow)')}
                  stroke="var(--danger)"
                  strokeWidth={3}
                  dot={{ r: 4, fill: 'var(--danger)', strokeWidth: 0 }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      )}
    </div>
  );
}
