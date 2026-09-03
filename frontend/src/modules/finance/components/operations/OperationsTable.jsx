import React, { useState } from 'react';
import { Edit, Trash2, Paperclip, ChevronDown, ChevronUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/modules/auth/context/AuthContext';
import { hasPermission } from '@/core/utils/permissions';
import AttachmentsPanel from '@/modules/finance/components/operations/AttachmentsPanel';

export default function OperationsTable({ 
  operations, 
  loading, 
  onEdit, 
  onDelete,
  currency = 'MAD'
}) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [expandedRow, setExpandedRow] = useState(null);

  const toggleExpand = (id) => {
    setExpandedRow(prev => prev === id ? null : id);
  };

  return (
    <div className="glass-panel table-container">
      <table className="table">
        <thead>
          <tr>
            <th>{t('operations.no')}</th>
            <th>Code</th>
            <th>{t('operations.date')}</th>
            <th>{t('operations.journal')}</th>
            <th>{t('operations.description')}</th>
            <th>{t('operations.budget_line')}</th>
            <th>{t('operations.amount')}</th>
            <th style={{ textAlign: 'right' }}></th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
              <tr><td colSpan="8" style={{ textAlign: 'center', padding: '32px' }}>{t('common.loading')}</td></tr>
          ) : operations.length === 0 ? (
            <tr><td colSpan="8" style={{ textAlign: 'center', padding: '32px' }}>{t('operations.no_operations')}</td></tr>
          ) : operations.map(op => (
            <React.Fragment key={op._id}>
              {/* ── Ligne principale ── */}
              <tr style={{ borderBottom: expandedRow === op._id ? 'none' : undefined }}>
                <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{op.numero_operation}</td>
                <td style={{ fontWeight: 'bold' }}>{op.code_imputation || '-'}</td>
                <td style={{ fontSize: '0.9rem' }}>{new Date(op.date).toLocaleDateString()}</td>
                <td>
                  <span className="badge">{op.journalType}</span>
                </td>
                <td style={{ fontWeight: 500 }}>{op.libelle}</td>
                <td style={{ color: 'var(--text-secondary)' }}>
                  {op.ligne_budgetaire_id ? `${op.ligne_budgetaire_id.code} - ${op.ligne_budgetaire_id.intitule}` : '-'}
                </td>
                <td style={{ 
                  color: op.debit > 0 ? 'var(--danger)' : 'var(--success)', 
                  fontWeight: 700 
                }}>
                  {op.debit > 0 ? '-' : '+'}{Math.max(op.debit, op.credit).toLocaleString()} {currency}
                </td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', alignItems: 'center' }}>
                    {/* ── Bouton Pièces Justificatives ── */}
                    <button
                      className="icon-btn"
                      title="Pièces justificatives (factures)"
                      onClick={() => toggleExpand(op._id)}
                      style={{ position: 'relative' }}
                    >
                      <Paperclip size={16} />
                      {op.attachments && op.attachments.length > 0 && (
                        <span style={{
                          position: 'absolute', top: '-4px', right: '-4px',
                          background: 'var(--accent-primary)', color: '#000',
                          borderRadius: '50%', width: '14px', height: '14px',
                          fontSize: '9px', fontWeight: 700,
                          display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}>
                          {op.attachments.length}
                        </span>
                      )}
                      {expandedRow === op._id
                        ? <ChevronUp size={10} style={{ position: 'absolute', bottom: '-2px', right: '-2px' }} />
                        : null
                      }
                    </button>

                    {hasPermission(user, 'operations.update') && (
                      <button className="icon-btn" title={t('operations.edit')} onClick={() => onEdit(op)}>
                        <Edit size={18} />
                      </button>
                    )}
                    {hasPermission(user, 'operations.delete') && (
                      <button className="icon-btn danger" title={t('operations.delete')} onClick={() => onDelete(op._id)}>
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>

              {/* ── Ligne expandée: Pièces Justificatives ── */}
              {expandedRow === op._id && (
                <tr>
                  <td colSpan="7" style={{
                    padding: '0 16px 16px 48px',
                    background: 'rgba(255,255,255,0.02)',
                    borderBottom: '1px solid var(--border-color)'
                  }}>
                    <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: 600 }}>
                        📎 Pièces Justificatives — {op.numero_operation}
                      </p>
                      <AttachmentsPanel
                        operationId={op._id}
                        attachments={op.attachments || []}
                        canEdit={hasPermission(user, 'operations.update')}
                      />
                    </div>
                  </td>
                </tr>
              )}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
