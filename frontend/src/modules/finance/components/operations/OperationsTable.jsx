import { motion } from 'framer-motion';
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
            <th>Dates (Paiement / Pièce)</th>
            <th>{t('operations.journal')}</th>
            <th>{t('operations.description')}</th>
            <th>{t('operations.budget_line')}</th>
            <th>Modalité paiement</th>
            <th>{t('operations.amount')}</th>
            <th style={{ textAlign: 'right' }}></th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
              <tr><td colSpan="9" style={{ textAlign: 'center', padding: '32px' }}>{t('common.loading')}</td></tr>
          ) : operations.length === 0 ? (
            <tr><td colSpan="9" style={{ textAlign: 'center', padding: '32px' }}>{t('operations.no_operations')}</td></tr>
          ) : operations.map((op, index) => (
            <React.Fragment key={op._id}>
              {/* ── Ligne principale ── */}
              <motion.tr 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05, duration: 0.3 }}
                style={{ borderBottom: expandedRow === op._id ? 'none' : undefined }}
              >
                <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{op.numero_operation}</td>
                <td style={{ fontWeight: 'bold' }}>{op.code_imputation || '-'}</td>
                <td style={{ fontSize: '0.85rem', whiteSpace: 'nowrap' }}>
                  <div style={{ marginBottom: '2px' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Paiement:</span> {op.date_paiement ? new Date(op.date_paiement).toLocaleDateString('fr-FR', { timeZone: 'UTC' }) : '-'}
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-secondary)' }}>Pièce:</span> {op.date_piece ? new Date(op.date_piece).toLocaleDateString('fr-FR', { timeZone: 'UTC' }) : '-'}
                  </div>
                </td>
                <td>
                  <span className="badge">{op.journalType}</span>
                </td>
                <td style={{ fontWeight: 500 }}>{op.libelle}</td>
                <td style={{ color: 'var(--text-secondary)' }}>
                  {op.ligne_budgetaire_id ? `${op.ligne_budgetaire_id.code} - ${op.ligne_budgetaire_id.intitule}` : '-'}
                </td>
                <td>
                  <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)' }}>
                    {op.modalite_paiement || '-'}
                  </span>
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
                    <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }}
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
                    </motion.button>

                    {hasPermission(user, 'operations.update') && (
                      <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn" title={t('operations.edit')} onClick={() => onEdit(op)}>
                        <Edit size={18} />
                      </motion.button>
                    )}
                    {hasPermission(user, 'operations.delete') && (
                      <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn danger" title={t('operations.delete')} onClick={() => onDelete(op._id)}>
                        <Trash2 size={18} />
                      </motion.button>
                    )}
                  </div>
                </td>
              </motion.tr>

              {/* ── Ligne expandée: Pièces Justificatives ── */}
              {expandedRow === op._id && (
                <tr>
                  <td colSpan="8" style={{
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
