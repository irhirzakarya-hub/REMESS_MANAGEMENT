import { motion } from 'framer-motion';
import React, { useEffect, useState } from 'react';
import { PieChart, TrendingUp, TrendingDown, Layers, Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { generateExcelReport, generateAnnexe7Report } from '@/shared/utils/exportExcel';
import DataTable from '@/shared/components/DataTable';

// Queries
import { useProjectsQuery } from '@/modules/projects/hooks/useProjectsQuery';
import { useReportPeriodsQuery, useReportQuery } from '@/modules/finance/hooks/useFinanceQueries';

import { useAuth } from '@/modules/auth/context/AuthContext';
import { hasPermission } from '@/core/utils/permissions';

export default function Reports() {
  const { t } = useTranslation();
  const { user } = useAuth();

  const [selectedProjectId, setSelectedProjectId] = useState(localStorage.getItem('lastSelectedProjectId') || '');
  const [selectedPeriodId, setSelectedPeriodId] = useState('');
  const [exportTemplate, setExportTemplate] = useState('standard');

  const { data: projects = [], isLoading: loadingProjects } = useProjectsQuery();
  const { data: reportPeriods = [] } = useReportPeriodsQuery(selectedProjectId);
  const { data: report, isLoading: loadingReport } = useReportQuery(selectedProjectId, selectedPeriodId);

  useEffect(() => {
    if (projects.length > 0 && selectedProjectId) {
      const projectExists = projects.some(p => p._id === selectedProjectId);
      if (!projectExists) setSelectedProjectId('');
    }
  }, [projects, selectedProjectId]);

  const handleProjectChange = (e) => {
    const val = e.target.value;
    setSelectedProjectId(val);
    setSelectedPeriodId('');
    localStorage.setItem('lastSelectedProjectId', val);
  };

  const selectedProjectObj = projects.find(p => p._id === selectedProjectId);
  const currency = selectedProjectObj?.devise || 'MAD';

  if (loadingProjects) return <div>{t('common.loading')}</div>;
  if (!report && loadingReport) return <div>{t('reports.generating')}</div>;

  const columns = [
    { header: t('common.date'), accessor: 'date', render: row => <span style={{ fontSize: '0.85rem' }}>{new Date(row.date).toLocaleDateString()}</span> },
    { header: t('finance.ref'), accessor: 'numero_operation', render: row => <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{row.numero_operation}</span> },
    { header: t('finance.description'), accessor: 'libelle' },
    {
      header: t('finance.amount'),
      accessor: 'amount',
      align: 'right',
      render: row => (
        <span style={{ fontWeight: 600, color: row.debit > 0 ? 'var(--danger)' : 'var(--success)' }}>
          {row.debit > 0 ? '-' : '+'}{Math.max(row.debit, row.credit).toLocaleString()} {currency}
        </span>
      )
    }
  ];

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginBottom: '32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1>{t('reports.title')}</h1>
            <p className="subtitle">{t('reports.subtitle')}</p>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            {report && hasPermission(user, 'reports.export') && (
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', background: 'var(--bg-secondary)', padding: '4px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <select
                  style={{ background: 'transparent', color: 'var(--text-primary)', border: 'none', outline: 'none', padding: '0 8px', fontSize: '0.85rem', cursor: 'pointer' }}
                  value={exportTemplate}
                  onChange={e => setExportTemplate(e.target.value)}
                >
                  <option value="standard">{t('reports.template_standard', 'Standard Model (REMESS)')}</option>
                  <option value="annexe7">{t('reports.template_annexe7', 'NGO Model (Annexe VII)')}</option>
                </select>
                <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }}
                  className="btn btn-primary"
                  style={{ padding: '8px 12px', fontSize: '0.85rem', display: 'flex', gap: '8px', background: 'var(--success)' }}
                  onClick={() => {
                    const projName = selectedProjectObj ? selectedProjectObj.nom : '';
                    const period = reportPeriods.find(p => p._id === selectedPeriodId);
                    const periodName = period ? period.name : '';

                    if (exportTemplate === 'annexe7') {
                      generateAnnexe7Report(report, projName, periodName, t);
                    } else {
                      generateExcelReport(report, projName, periodName, t);
                    }
                  }}
                >
                  <Download size={16} /> {t('operations.export')}
                </motion.button>
              </div>
            )}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '16px', display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            className="input-field"
            style={{ width: 'auto', marginBottom: 0, padding: '8px 12px', fontSize: '0.85rem' }}
            value={selectedProjectId}
            onChange={handleProjectChange}
          >
            <option value="">{t('reports.global_all')}</option>
            {projects.map(p => (
              <option key={p._id} value={p._id}>{p.nom}</option>
            ))}
          </select>

          {selectedProjectId && (
            <select
              className="input-field"
              style={{ width: 'auto', marginBottom: 0, padding: '8px 12px', fontSize: '0.85rem' }}
              value={selectedPeriodId}
              onChange={(e) => setSelectedPeriodId(e.target.value)}
            >
              <option value="">{t('finance.all_periods')} (Global)</option>
              {reportPeriods.map(p => (
                <option key={p._id} value={p._id}>{p.name} ({new Date(p.startDate).toLocaleDateString()} - {new Date(p.endDate).toLocaleDateString()})</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {report && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '32px' }}>
            <div className="glass-panel" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <Layers color="var(--accent-primary)" />
                <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('reports.total_budget')}</h3>
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 700 }}>{(report.data.resume.budget_conventionne || report.data.resume.budget_total || 0).toLocaleString()} {currency}</div>
            </div>

            <div className="glass-panel" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <TrendingUp color="var(--success)" />
                <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('reports.total_incomes')}</h3>
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--success)' }}>+{report.data.resume.total_credit.toLocaleString()} {currency}</div>
            </div>

            <div className="glass-panel" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <TrendingDown color="var(--danger)" />
                <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('reports.total_expenses')}</h3>
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--danger)' }}>-{report.data.resume.total_debit.toLocaleString()} {currency}</div>
            </div>

            <div className="glass-panel" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <PieChart color="var(--warning)" />
                <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('reports.execution_rate')}</h3>
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 700 }}>{report.data.resume.taux_execution_global}%</div>
            </div>
          </div>

          <h2 style={{ marginTop: '48px', marginBottom: '24px' }}>{t('reports.breakdown')}</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {report.data.categories.map((cat, index) => (
              <div key={index} className="glass-panel" style={{ padding: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)' }}>
                  <h3 style={{ margin: 0 }}>
                    {cat.categoryName === 'finance.uncategorized' ? t('finance.uncategorized') : cat.categoryName}
                  </h3>
                  <div style={{ display: 'flex', gap: '24px', textAlign: 'right' }}>
                    <div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t('reports.available')}</div>
                      <div style={{ fontWeight: 600 }}>{cat.solde_restant.toLocaleString()} {currency}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t('reports.execution')}</div>
                      <div style={{ fontWeight: 600 }}>{cat.taux_execution}%</div>
                    </div>
                  </div>
                </div>

                <DataTable
                  columns={columns}
                  data={cat.operations}
                  loading={false}
                  emptyText={t('finance.no_operations')}
                />
              </div>
            ))}
          </div>
        </>
      )}
    </div>);
}
