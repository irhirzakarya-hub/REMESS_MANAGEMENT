import React from 'react';
import { useTranslation } from 'react-i18next';
import useSettingsStore from '@/core/store/useSettingsStore';

export default function CategoriesBreakdown({ report, currency = 'MAD' }) {
  const { t } = useTranslation();
  const { settings } = useSettingsStore();
  const alertThreshold = settings?.budgetAlertThreshold || 80;

  if (!report || !report.data || !report.data.categories || report.data.categories.length === 0) {
    return (
      <div className="glass-panel" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        {t('finance.no_categories_data')}
      </div>
    );
  }

  return (
    <div style={{ marginTop: '32px' }}>
      <h2 style={{ fontSize: '1.4rem', color: 'var(--text-primary)', margin: '0 0 16px 0' }}>
        {t('finance.budget_line_breakdown', 'Répartition par Ligne Budgétaire')}
      </h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {report.data.categories
          .filter(rawCat => rawCat.categoryName !== 'finance.uncategorized')
          .map((rawCat, index) => {
          const cat = { ...rawCat };
          const progress = cat.taux_execution;
          return (
            <div key={index} className="glass-panel" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)' }}>
                <h3 style={{ margin: 0 }}>{cat.categoryName}</h3>
                <div style={{ display: 'flex', gap: '24px', textAlign: 'right' }}>
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t('finance.available')}</div>
                    <div style={{ fontWeight: 600 }}>
                      {cat.solde_restant.toLocaleString()} {currency}
                      <span style={{ marginLeft: '8px', fontSize: '0.85rem', color: (100 - progress) >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                        ({(100 - progress).toFixed(1).replace('.0', '')}%)
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ marginBottom: '24px', position: 'relative' }}>
                <div style={{ position: 'relative', height: '18px', marginBottom: '4px' }}>
                  <div style={{
                    position: 'absolute',
                    bottom: '0',
                    left: `${Math.min(progress, 100)}%`,
                    transform: 'translateX(-50%)',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: progress >= 100 ? 'var(--danger)' : progress >= alertThreshold ? 'var(--warning)' : 'var(--success)',
                    transition: 'left 0.5s ease',
                    whiteSpace: 'nowrap'
                  }}>
                    {progress}%
                  </div>
                </div>
                <div style={{ width: '100%', background: 'rgba(255,255,255,0.05)', height: '12px', borderRadius: '6px', overflow: 'hidden' }}>
                  <div 
                    style={{ 
                      width: `${Math.min(progress, 100)}%`, 
                      background: progress >= 100 ? 'var(--danger)' : progress >= alertThreshold ? 'var(--warning)' : 'var(--success)', 
                      height: '100%',
                      transition: 'width 0.5s ease'
                    }}
                  ></div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
                  <span>0 {currency}</span>
                  <span>{(cat.budget_prevu || 0).toLocaleString()} {currency}</span>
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
                    ) : cat.operations.map((op, i) => (
                      <tr key={op._id || i}>
                        <td style={{ padding: '12px 16px', fontSize: '0.85rem' }}>{new Date(op.date).toLocaleDateString()}</td>
                        <td style={{ padding: '12px 16px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{op.numero_operation}</td>
                        <td style={{ padding: '12px 16px' }}>{op.libelle}</td>
                        <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: op.debit > 0 ? 'var(--danger)' : 'var(--success)' }}>
                          {op.debit > 0 ? '-' : '+'}{Math.max(op.debit, op.credit).toLocaleString()} {currency}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
