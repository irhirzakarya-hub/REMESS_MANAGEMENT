/**
 * BudgetAlertsBanner.jsx
 * 
 * Affiche un bandeau d'alertes lorsque des lignes budgétaires dépassent
 * le seuil d'alerte (80% par défaut) ou le budget (100%).
 * 
 * Props:
 *  - projectId: string
 *  - threshold: number (default 80)
 *  - currency: string (default 'MAD')
 */

import React, { useState } from 'react';
import { AlertTriangle, XCircle, ChevronDown, ChevronUp, Bell } from 'lucide-react';
import { useBudgetAlertsQuery } from '@/modules/finance/hooks/useFinanceQueries';

export default function BudgetAlertsBanner({ projectId, threshold = 80, currency = 'MAD' }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { data: alerts = [], isLoading } = useBudgetAlertsQuery(projectId, threshold);

  if (isLoading || alerts.length === 0) return null;

  const critical = alerts.filter(a => a.severity === 'critical');
  const warning  = alerts.filter(a => a.severity === 'warning');

  const bannerColor  = critical.length > 0 ? 'rgba(239,68,68,0.12)'   : 'rgba(245,158,11,0.12)';
  const borderColor  = critical.length > 0 ? 'rgba(239,68,68,0.4)'    : 'rgba(245,158,11,0.4)';
  const iconColor    = critical.length > 0 ? '#ef4444'                 : '#f59e0b';
  const Icon         = critical.length > 0 ? XCircle                   : AlertTriangle;

  return (
    <div style={{
      background: bannerColor,
      border: `1px solid ${borderColor}`,
      borderRadius: '12px',
      padding: '14px 18px',
      marginBottom: '24px',
      transition: 'all 0.2s ease'
    }}>
      {/* ── En-tête ── */}
      <div
        style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <Icon size={18} color={iconColor} />
        <span style={{ fontWeight: 600, color: iconColor, flex: 1, fontSize: '0.9rem' }}>
          {critical.length > 0 && `⛔ ${critical.length} ligne(s) dépassent 100% du budget`}
          {critical.length > 0 && warning.length > 0 && '  —  '}
          {warning.length > 0 && `⚠️ ${warning.length} ligne(s) dépassent ${threshold}%`}
        </span>
        <Bell size={14} color={iconColor} style={{ opacity: 0.7 }} />
        {isExpanded ? <ChevronUp size={16} color={iconColor} /> : <ChevronDown size={16} color={iconColor} />}
      </div>

      {/* ── Détail des alertes ── */}
      {isExpanded && (
        <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {alerts.map(alert => (
            <div
              key={alert._id}
              style={{
                display: 'grid',
                gridTemplateColumns: '90px 1fr 130px 130px 80px',
                gap: '12px',
                alignItems: 'center',
                padding: '10px 12px',
                background: alert.severity === 'critical'
                  ? 'rgba(239,68,68,0.08)'
                  : 'rgba(245,158,11,0.08)',
                borderRadius: '8px',
                borderLeft: `3px solid ${alert.severity === 'critical' ? '#ef4444' : '#f59e0b'}`
              }}
            >
              {/* Code */}
              <span style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {alert.code}
              </span>

              {/* Intitulé */}
              <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>
                {alert.intitule.length > 45 ? alert.intitule.substring(0, 45) + '…' : alert.intitule}
              </span>

              {/* Budget / Dépensé */}
              <div style={{ fontSize: '0.8rem', textAlign: 'right' }}>
                <div style={{ color: 'var(--text-secondary)' }}>
                  Budget: <span style={{ fontWeight: 600 }}>{alert.budget_prevu.toLocaleString()} {currency}</span>
                </div>
                <div style={{ color: '#ef4444' }}>
                  Dépensé: <span style={{ fontWeight: 600 }}>{alert.depenses_reelles.toLocaleString()} {currency}</span>
                </div>
              </div>

              {/* Solde restant */}
              <div style={{ fontSize: '0.8rem', textAlign: 'right' }}>
                <span style={{
                  color: alert.solde_restant < 0 ? '#ef4444' : '#f59e0b',
                  fontWeight: 700
                }}>
                  {alert.solde_restant >= 0 ? '+' : ''}{alert.solde_restant.toLocaleString()} {currency}
                </span>
              </div>

              {/* Taux */}
              <div style={{ textAlign: 'right' }}>
                <span style={{
                  display: 'inline-block',
                  padding: '3px 8px',
                  borderRadius: '20px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  background: alert.severity === 'critical' ? 'rgba(239,68,68,0.2)' : 'rgba(245,158,11,0.2)',
                  color: alert.severity === 'critical' ? '#ef4444' : '#f59e0b'
                }}>
                  {alert.taux_consomme}%
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
