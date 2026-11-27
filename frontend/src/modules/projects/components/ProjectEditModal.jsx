import { motion } from 'framer-motion';
import React from 'react';
import Modal from '@/shared/components/Modal';
import { useTranslation } from 'react-i18next';

export default function ProjectEditModal({
  isOpen,
  onClose,
  onSubmit,
  formData,
  setFormData,
  bankAccounts = []        // ← يُمرَّر من ProjectDetails
}) {
  const { t } = useTranslation();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('projects.edit_project')}>
      <form onSubmit={onSubmit}>
        <div className="input-group">
          <label>{t('projects.name')} *</label>
          <input type="text" className="input-field" name="nom" value={formData.nom} onChange={handleChange} required />
        </div>
        <div className="input-group">
          <label>{t('projects.description')}</label>
          <textarea className="input-field" name="description" value={formData.description} onChange={handleChange} rows="3"></textarea>
        </div>
        <div className="input-group">
          <label>{t('projects.funder', 'Bailleur')}</label>
          <input type="text" className="input-field" name="bailleur" value={formData.bailleur || ''} onChange={handleChange} />
        </div>
        <div className="input-group">
          <label>{t('projects.budget_conventionne', 'Budget Conventionné')} *</label>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input type="number" min="0" className="input-field" style={{ flex: 1 }} name="budgetConventionne" value={formData.budgetConventionne} onChange={handleChange} required />
            <select className="input-field" style={{ width: '100px' }} name="devise" value={formData.devise || 'MAD'} onChange={handleChange} required>
              <option value="MAD">MAD (درهم)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
            </select>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div className="input-group">
            <label>Start Date *</label>
            <input type="date" className="input-field" name="dateDebut" value={formData.dateDebut} onChange={handleChange} required />
          </div>
          <div className="input-group">
            <label>End Date</label>
            <input type="date" className="input-field" name="dateFin" value={formData.dateFin} onChange={handleChange} />
          </div>
        </div>
        <div className="input-group">
          <label>{t('projects.status')} *</label>
          <select className="input-field" name="statut" value={formData.statut} onChange={handleChange} required>
            <option value="planifié">{t('projects.status_planned')}</option>
            <option value="en cours">{t('projects.status_in_progress')}</option>
            <option value="clôturé">{t('projects.status_closed')}</option>
            <option value="suspendu">{t('projects.status_suspended')}</option>
          </select>
        </div>
        <div className="input-group">
          <label>{t('projects.bankAccounts', 'Compte Bancaire')}</label>
          <select
            className="input-field"
            name="bankAccount"
            value={formData.bankAccount || ''}
            onChange={handleChange}
          >
            <option value="">{t('common.select', 'Select...')} — Aucun</option>
            {bankAccounts.map(acc => (
              <option key={acc._id} value={acc._id}>{acc.nom} — {acc.banque}</option>
            ))}
          </select>
        </div>
        <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }}>
          {t('common.save')}
        </motion.button>
      </form>
    </Modal>
  );
}
