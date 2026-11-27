import React, { useState, useEffect } from 'react';
import {
  AreaChart,
  Area,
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
import ScrollReveal from '@/shared/components/ScrollReveal';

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
      const data = payload[0].payload;
      return (
        <div style={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '12px', fontSize: '0.9rem', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)' }}>
          <p style={{ fontWeight: 'bold', marginBottom: '8px', color: 'var(--text-main)' }}>{label}</p>
          {payload.map((entry, index) => (
            <p key={index} style={{ color: entry.color, margin: '4px 0' }}>
              {entry.name}: {entry.value.toLocaleString()} MAD
            </p>
          ))}
          {data.incomes && data.incomes.length > 0 && (
            <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
              <p style={{ color: '#eab308', fontWeight: 'bold', margin: '0 0 8px 0', fontSize: '0.85rem' }}>Entrées / Tranches :</p>
              {data.incomes.map((inc, i) => (
                <p key={i} style={{ margin: '4px 0', fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between', gap: '16px' }}>
                  <span style={{ color: 'var(--text-secondary)', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={inc.libelle}>• {inc.libelle}</span>
                  <span style={{ color: '#10b981', fontWeight: 'bold' }}>+{inc.amount.toLocaleString()} MAD</span>
                </p>
              ))}
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  const CustomDot = (props) => {
    const { cx, cy, payload } = props;
    if (payload.incomes && payload.incomes.length > 0) {
      return (
        <circle cx={cx} cy={cy} r={5} fill="#eab308" stroke="#ca8a04" strokeWidth={2} style={{ cursor: 'pointer' }} />
      );
    }
    if (payload.hasActivity) {
      return <circle cx={cx} cy={cy} r={3} fill="#ef4444" strokeWidth={0} opacity={0.8} />;
    }
    return null;
  };

  const IdealCustomDot = (props) => {
    const { cx, cy, payload } = props;
    if (payload.hasActivity) {
      return <circle cx={cx} cy={cy} r={3} fill="#10b981" strokeWidth={0} opacity={0.8} />;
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
            <ScrollReveal>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data}
                  margin={{ top: 20, right: 30, left: 20, bottom: 10 }}
                >
                  <defs>
                    <linearGradient id="colorIdeal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.6} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.6} />
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis
                    dataKey="date"
                    stroke="var(--text-secondary)"
                    tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                    tickMargin={10}
                  />
                  <YAxis
                    stroke="var(--text-secondary)"
                    tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                    tickFormatter={(value) => value >= 1000 ? `${value / 1000}k` : value}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ paddingTop: '20px', fontSize: '0.9rem' }} />

                  <ReferenceLine y={0} stroke="rgba(255,255,255,0.2)" strokeWidth={1} />

                  {/* Green Area: Ideal Balance (Budget - Expenses) */}
                  <Area
                    type="monotone"
                    dataKey="idealBalance"
                    name={t('finance.ideal_balance', 'Reste Budgétaire Théorique')}
                    stroke="#10b981"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorIdeal)"
                    dot={<IdealCustomDot />}
                    activeDot={{ r: 6, strokeWidth: 0, fill: '#10b981' }}
                    isAnimationActive={true}
                    animationBegin={200}
                    animationDuration={1500}
                    animationEasing="ease-out"
                  />

                  {/* Red Area: Actual Balance (Received - Expenses) */}
                  <Area
                    type="monotone"
                    dataKey="actualBalance"
                    name={t('finance.actual_balance', 'Trésorerie Réelle ')}
                    stroke="#ef4444"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorActual)"
                    dot={<CustomDot />}
                    activeDot={{ r: 6, strokeWidth: 0, fill: '#ef4444' }}
                    isAnimationActive={true}
                    animationBegin={600}
                    animationDuration={1500}
                    animationEasing="ease-out"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </ScrollReveal>
          )}
        </div>
      )}
    </div>
  );
}
