import React from 'react';
import { Activity, Folder, Wallet, TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import DataTable from '@/shared/components/DataTable';
import { useDashboardStatsQuery } from '@/modules/finance/hooks/useFinanceQueries';
import AnimatedNumber from '@/shared/components/AnimatedNumber';
import AnimatedCard from '@/shared/components/AnimatedCard';

export default function Dashboard() {
  const { t } = useTranslation();
  const { data: stats, isLoading: loading } = useDashboardStatsQuery();

  if (loading || !stats) return <div>{t('common.loading')}</div>;

  const columns = [
    { header: t('dashboard.operation'), accessor: 'libelle' },
    { header: t('dashboard.project'), accessor: 'project', render: row => row.projectId?.nom || 'N/A' },
    { header: t('dashboard.date'), accessor: 'date', render: row => new Date(row.date).toLocaleDateString() },
    { 
      header: t('dashboard.amount'), 
      accessor: 'amount', 
      render: row => (
        <span style={{ color: row.debit > 0 ? 'var(--danger)' : 'var(--success)', fontWeight: 600 }}>
          {row.debit > 0 ? '-' : '+'}{Math.max(row.debit, row.credit).toLocaleString()} MAD
        </span>
      )
    }
  ];

  return (
    <div className="animate-fade-in">
      <h1>{t('dashboard.title')}</h1>
      <p className="subtitle" style={{ marginBottom: '32px' }}>{t('dashboard.subtitle')}</p>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '32px' }}>
        <AnimatedCard delay={0.1} style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <Folder color="var(--accent-primary)" />
            <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('dashboard.total_projects')}</h3>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 700 }}>
            <AnimatedNumber value={stats.counts.projects} />
          </div>
        </AnimatedCard>

        <AnimatedCard delay={0.2} style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <Wallet color="var(--success)" />
            <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('dashboard.total_budget')}</h3>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 700 }}>
            <AnimatedNumber value={stats.financials.global_budget} suffix=" MAD" />
          </div>
        </AnimatedCard>

        <AnimatedCard delay={0.3} style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <Activity color="var(--danger)" />
            <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('dashboard.total_expenses')}</h3>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 700 }}>
            <AnimatedNumber value={stats.financials.global_expenses} suffix=" MAD" />
          </div>
        </AnimatedCard>

        <AnimatedCard delay={0.4} style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <TrendingUp color="var(--warning)" />
            <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('dashboard.execution_rate')}</h3>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 700 }}>
            <AnimatedNumber value={stats.financials.global_execution_rate} suffix="%" />
          </div>
        </AnimatedCard>
      </div>

      <h2>{t('dashboard.recent_operations')}</h2>
      <DataTable 
        columns={columns} 
        data={stats.recentOperations || []} 
        loading={false} 
        emptyText={t('finance.no_operations', 'No operations found')} 
      />
    </div>
  );
}
