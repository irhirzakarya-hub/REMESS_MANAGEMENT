import { motion } from 'framer-motion';
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRightLeft, AlertTriangle, CheckCircle2 } from 'lucide-react';
import Modal from '@/shared/components/Modal';
import { useTransferBudgetMutation } from '@/modules/finance/hooks/useFinanceQueries';

export default function BudgetTransferModal({ isOpen, onClose, projectId, budgetLines = [] }) {
  const { t } = useTranslation();
  const transferMutation = useTransferBudgetMutation();

  const [sourceLineId, setSourceLineId] = useState('');
  const [destinationLineId, setDestinationLineId] = useState('');
  const [transferMode, setTransferMode] = useState('amount'); // 'amount' | 'percentage'
  const [amount, setAmount] = useState('');
  const [percentage, setPercentage] = useState('');
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSourceLineId('');
      setDestinationLineId('');
      setTransferMode('amount');
      setAmount('');
      setPercentage('');
      setReason('');
    }
  }, [isOpen]);

  const sourceLine = budgetLines.find(l => l._id === sourceLineId);
  const availableBudget = sourceLine 
    ? Math.max(0, (sourceLine.solde_restant !== undefined ? sourceLine.solde_restant : ((sourceLine.budget_prevu || 0) - (sourceLine.depenses_reelles || 0))))
    : 0;

  const parsedAmount = parseFloat(amount) || 0;
  const parsedPercentage = parseFloat(percentage) || 0;

  const calculatedTransferAmount = transferMode === 'percentage'
    ? Math.round((availableBudget * (parsedPercentage / 100)) * 100) / 100
    : parsedAmount;

  const isExceeding = calculatedTransferAmount > availableBudget;
  const isValidAmount = calculatedTransferAmount > 0 && !isExceeding;
  const isSameLine = sourceLineId && destinationLineId && sourceLineId === destinationLineId;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isValidAmount || isSameLine || !projectId || !sourceLineId || !destinationLineId) return;

    transferMutation.mutate({
      projectId,
      sourceLineId,
      destinationLineId,
      transferMode,
      amount: calculatedTransferAmount,
      percentage: parsedPercentage,
      reason
    }, {
      onSuccess: () => {
        onClose();
      }
    });
  };

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onClose} 
      title={t('budget.transfer_title', 'Budget Transfer between Lines')}
    >
      <form onSubmit={handleSubmit}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

          {/* Source Line Selection */}
          <div className="input-group">
            <label>{t('budget.source_line', 'Source Line (From)')} *</label>
            <select
              className="input-field"
              value={sourceLineId}
              onChange={e => setSourceLineId(e.target.value)}
              required
            >
              <option value="">{t('budget.select_source_line', '-- Select Source Line --')}</option>
              {budgetLines.map(line => {
                const avail = line.solde_restant !== undefined ? line.solde_restant : ((line.budget_prevu || 0) - (line.depenses_reelles || 0));
                return (
                  <option key={line._id} value={line._id}>
                    {line.code} - {line.intitule} ({t('budget.available', 'Available')}: {avail.toLocaleString()} MAD)
                  </option>
                );
              })}
            </select>
          </div>

          {/* Available Budget Display Banner */}
          {sourceLine && (
            <div style={{
              padding: '12px 16px',
              borderRadius: '8px',
              background: 'rgba(59, 130, 246, 0.1)',
              border: '1px solid rgba(59, 130, 246, 0.25)',
              display: 'flex',
              justify: 'space-between',
              alignItems: 'center'
            }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                {t('budget.available_for_transfer', 'Available for Transfer')}:
              </span>
              <strong style={{ fontSize: '1.05rem', color: '#3b82f6' }}>
                {availableBudget.toLocaleString()} MAD
              </strong>
            </div>
          )}

          {/* Transfer Mode Toggle (Amount vs Percentage) */}
          <div className="input-group">
            <label>{t('budget.transfer_mode', 'Transfer Method')}</label>
            <div style={{ display: 'flex', gap: '12px' }}>
              <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }}
                type="button"
                className={`btn ${transferMode === 'amount' ? 'btn-primary' : 'btn-secondary'}`}
                style={{ flex: 1, padding: '8px', fontSize: '0.85rem' }}
                onClick={() => setTransferMode('amount')}
              >
                {t('budget.mode_amount', 'Fixed Amount (MAD)')}
              </motion.button>
              <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }}
                type="button"
                className={`btn ${transferMode === 'percentage' ? 'btn-primary' : 'btn-secondary'}`}
                style={{ flex: 1, padding: '8px', fontSize: '0.85rem' }}
                onClick={() => setTransferMode('percentage')}
              >
                {t('budget.mode_percentage', 'Percentage (%)')}
              </motion.button>
            </div>
          </div>

          {/* Amount or Percentage Input */}
          {transferMode === 'amount' ? (
            <div className="input-group">
              <label>{t('budget.transfer_amount', 'Transfer Amount (MAD)')} *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={availableBudget}
                className="input-field"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="0.00"
                required
              />
            </div>
          ) : (
            <div className="input-group">
              <label>{t('budget.transfer_percentage', 'Transfer Percentage (%)')} *</label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="100"
                className="input-field"
                value={percentage}
                onChange={e => setPercentage(e.target.value)}
                placeholder="e.g. 20%"
                required
              />
              {parsedPercentage > 0 && sourceLine && (
                <div style={{ fontSize: '0.8rem', color: '#3b82f6', marginTop: '4px' }}>
                  ≈ {calculatedTransferAmount.toLocaleString()} MAD ({parsedPercentage}% {t('budget.of_available', 'of available budget')})
                </div>
              )}
            </div>
          )}

          {/* Warning Banner if Exceeding */}
          {isExceeding && (
            <div style={{
              padding: '10px 14px',
              borderRadius: '8px',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#ef4444',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <AlertTriangle size={18} />
              <span>
                {t('budget.exceeds_warning', 'Error: The requested transfer amount exceeds the available budget!')}
              </span>
            </div>
          )}

          {/* Destination Line Selection */}
          <div className="input-group">
            <label>{t('budget.destination_line', 'Destination Line (To)')} *</label>
            <select
              className="input-field"
              value={destinationLineId}
              onChange={e => setDestinationLineId(e.target.value)}
              required
            >
              <option value="">{t('budget.select_destination_line', '-- Select Destination Line --')}</option>
              {budgetLines
                .filter(l => l._id !== sourceLineId)
                .map(line => {
                  const avail = line.solde_restant !== undefined ? line.solde_restant : ((line.budget_prevu || 0) - (line.depenses_reelles || 0));
                  return (
                    <option key={line._id} value={line._id}>
                      {line.code} - {line.intitule} ({t('budget.available', 'Available')}: {avail.toLocaleString()} MAD)
                    </option>
                  );
                })}
            </select>
          </div>

          {/* Reason / Motif */}
          <div className="input-group">
            <label>{t('budget.transfer_reason', 'Transfer Reason / Motif')}</label>
            <textarea
              className="input-field"
              rows="2"
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder={t('budget.reason_placeholder', 'e.g. Reallocating unused budget to cover extra activity expenses')}
            />
          </div>

          {/* Form Actions */}
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '12px' }}>
            <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} type="button" className="btn btn-secondary" onClick={onClose}>
              {t('common.cancel', 'Cancel')}
            </motion.button>
            <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} 
              type="submit" 
              className="btn btn-primary" 
              disabled={!isValidAmount || isSameLine || transferMutation.isPending || !sourceLineId || !destinationLineId}
              style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
            >
              <ArrowRightLeft size={16} />
              {transferMutation.isPending ? t('common.loading', 'Processing...') : t('budget.confirm_transfer', 'Confirm Transfer')}
            </motion.button>
          </div>

        </div>
      </form>
    </Modal>
  );
}
