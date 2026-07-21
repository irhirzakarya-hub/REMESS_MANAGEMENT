import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { PieChart, TrendingUp, TrendingDown, Layers, Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { generateExcelReport, generateAnnexe7Report } from '../utils/exportExcel';

export default function Reports() {
  const { t } = useTranslation();
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [reportPeriods, setReportPeriods] = useState([]);
  const [selectedPeriodId, setSelectedPeriodId] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exportTemplate, setExportTemplate] = useState('standard');

  useEffect(() => {
    api.get('/projects').then(res => {
      setProjects(res.data.data);
      setLoading(false);
      
      const savedProjectId = localStorage.getItem('lastSelectedProjectId');
      const projectExists = res.data.data.some(p => p._id === savedProjectId);
      const initialProject = projectExists ? savedProjectId : '';
      
      setSelectedProjectId(initialProject);
      fetchPeriods(initialProject);
      fetchReport(initialProject);
    });
  }, []);

  const fetchPeriods = async (projectId) => {
    if (!projectId) {
      setReportPeriods([]);
      return;
    }
    try {
      const res = await api.get(`/finance/report-periods?projectId=${projectId}`);
      setReportPeriods(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchReport = async (projectId, periodId = '') => {
    setLoading(true);
    try {
      let url = projectId ? `/finance/report?projectId=${projectId}` : '/finance/report';
      if (periodId) {
        url += `&reportPeriodId=${periodId}`;
      }
      const res = await api.get(url);
      setReport(res.data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const handleProjectChange = (e) => {
    const val = e.target.value;
    setSelectedProjectId(val);
    setSelectedPeriodId('');
    localStorage.setItem('lastSelectedProjectId', val);
    fetchPeriods(val);
    fetchReport(val, '');
  };

  const handlePeriodChange = (e) => {
    const val = e.target.value;
    setSelectedPeriodId(val);
    fetchReport(selectedProjectId, val);
  };

  if (!report && loading) return <div>{t('reports.generating')}</div>;

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
        <div>
          <h1>{t('reports.title')}</h1>
          <p className="subtitle">{t('reports.subtitle')}</p>
        </div>
        
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
          <select 
            className="input-field" 
            style={{ width: 'auto', marginBottom: 0 }}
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
              style={{ width: 'auto', marginBottom: 0 }}
              value={selectedPeriodId}
              onChange={handlePeriodChange}
            >
              <option value="">{t('finance.all_periods')} (Global)</option>
              {reportPeriods.map(p => (
                <option key={p._id} value={p._id}>{p.name} ({new Date(p.startDate).toLocaleDateString()} - {new Date(p.endDate).toLocaleDateString()})</option>
              ))}
            </select>
          )}

          {report && (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', background: 'rgba(255,255,255,0.05)', padding: '4px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)' }}>
              <select 
                style={{ background: 'transparent', color: 'white', border: 'none', outline: 'none', padding: '0 8px', fontSize: '0.9rem', cursor: 'pointer' }}
                value={exportTemplate}
                onChange={e => setExportTemplate(e.target.value)}
              >
                <option value="standard" style={{ color: 'black' }}>Modèle Standard (REMESS)</option>
                <option value="annexe7" style={{ color: 'black' }}>Modèle ONG (Annexe VII)</option>
              </select>
              <button 
                className="btn btn-primary" 
                style={{ padding: '8px 16px', display: 'flex', gap: '8px', background: 'var(--success)' }}
                onClick={() => {
                  const proj = projects.find(p => p._id === selectedProjectId);
                  const projName = proj ? proj.nom : '';
                  const period = reportPeriods.find(p => p._id === selectedPeriodId);
                  const periodName = period ? period.name : '';
                  
                  if (exportTemplate === 'annexe7') {
                    generateAnnexe7Report(report, projName, periodName, t);
                  } else {
                    generateExcelReport(report, projName, periodName, t);
                  }
                }}
              >
                <Download size={18} /> {t('common.export') || 'Exporter'}
              </button>
            </div>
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
              <div style={{ fontSize: '1.8rem', fontWeight: 700 }}>{report.data.resume.budget_total.toLocaleString()} MAD</div>
            </div>
            
            <div className="glass-panel" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <TrendingUp color="var(--success)" />
                <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('reports.total_incomes')}</h3>
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--success)' }}>+{report.data.resume.total_credit.toLocaleString()} MAD</div>
            </div>

            <div className="glass-panel" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <TrendingDown color="var(--danger)" />
                <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('reports.total_expenses')}</h3>
              </div>
              <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--danger)' }}>-{report.data.resume.total_debit.toLocaleString()} MAD</div>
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
                  <h3 style={{ margin: 0 }}>{cat.categoryName}</h3>
                  <div style={{ display: 'flex', gap: '24px', textAlign: 'right' }}>
                    <div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t('reports.available')}</div>
                      <div style={{ fontWeight: 600 }}>{cat.solde_restant.toLocaleString()} MAD</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t('reports.execution')}</div>
                      <div style={{ fontWeight: 600 }}>{cat.taux_execution}%</div>
                    </div>
                  </div>
                </div>

                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th style={{ padding: '8px 16px' }}>{t('common.date')}</th>
                        <th style={{ padding: '8px 16px' }}>{t('finance.ref')}</th>
                        <th style={{ padding: '8px 16px' }}>{t('finance.description')}</th>
                        <th style={{ padding: '8px 16px', textAlign: 'right' }}>{t('finance.amount')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cat.operations.length === 0 ? (
                        <tr><td colSpan="4" style={{ textAlign: 'center', padding: '16px' }}>{t('finance.no_operations')}</td></tr>
                      ) : cat.operations.map(op => (
                        <tr key={op.numero_operation}>
                          <td style={{ padding: '12px 16px', fontSize: '0.85rem' }}>{new Date(op.date).toLocaleDateString()}</td>
                          <td style={{ padding: '12px 16px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{op.numero_operation}</td>
                          <td style={{ padding: '12px 16px' }}>{op.libelle}</td>
                          <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: op.debit > 0 ? 'var(--danger)' : 'var(--success)' }}>
                            {op.debit > 0 ? '-' : '+'}{Math.max(op.debit, op.credit).toLocaleString()} MAD
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
