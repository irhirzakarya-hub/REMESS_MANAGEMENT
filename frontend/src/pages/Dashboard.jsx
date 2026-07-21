import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { Activity, Folder, Wallet, TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();

  useEffect(() => {
    api.get('/dashboard/stats').then(res => {
      setStats(res.data.data);
      setLoading(false);
    });
  }, []);

  if (loading) return <div>{t('common.loading')}</div>;

  return (
    <div className="animate-fade-in">
      <h1>{t('dashboard.title')}</h1>
      <p className="subtitle" style={{ marginBottom: '32px' }}>{t('dashboard.subtitle')}</p>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '32px' }}>
        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <Folder color="var(--accent-primary)" />
            <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('dashboard.total_projects')}</h3>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 700 }}>{stats.counts.projects}</div>
        </div>

        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <Wallet color="var(--success)" />
            <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('dashboard.total_budget')}</h3>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 700 }}>{stats.financials.global_budget.toLocaleString()} MAD</div>
        </div>

        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <Activity color="var(--danger)" />
            <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('dashboard.total_expenses')}</h3>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 700 }}>{stats.financials.global_expenses.toLocaleString()} MAD</div>
        </div>

        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <TrendingUp color="var(--warning)" />
            <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('dashboard.execution_rate')}</h3>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 700 }}>{stats.financials.global_execution_rate}%</div>
        </div>
      </div>

      <h2>{t('dashboard.recent_operations')}</h2>
      <div className="glass-panel" style={{ overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)' }}>
              <th style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontWeight: 500 }}>{t('dashboard.operation')}</th>
              <th style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontWeight: 500 }}>{t('dashboard.project')}</th>
              <th style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontWeight: 500 }}>{t('dashboard.date')}</th>
              <th style={{ padding: '16px 24px', color: 'var(--text-secondary)', fontWeight: 500 }}>{t('dashboard.amount')}</th>
            </tr>
          </thead>
          <tbody>
            {stats.recentOperations.map(op => (
              <tr key={op._id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={{ padding: '16px 24px' }}>{op.libelle}</td>
                <td style={{ padding: '16px 24px' }}>{op.projectId?.nom || 'N/A'}</td>
                <td style={{ padding: '16px 24px' }}>{new Date(op.date).toLocaleDateString()}</td>
                <td style={{ padding: '16px 24px', color: op.debit > 0 ? 'var(--danger)' : 'var(--success)', fontWeight: 600 }}>
                  {op.debit > 0 ? '-' : '+'}{Math.max(op.debit, op.credit)} MAD
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
