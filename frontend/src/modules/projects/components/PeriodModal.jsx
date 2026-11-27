import { motion } from 'framer-motion';
import React from 'react';
import Modal from '@/shared/components/Modal';
import { useTranslation } from 'react-i18next';

export default function PeriodModal({
  isOpen,
  onClose,
  onSubmit,
  formData,
  setFormData,
  isEditing
}) {
  const { t } = useTranslation();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEditing ? t('finance.edit_period') : t('finance.new_period')}>
      <form onSubmit={onSubmit}>
        <div className="input-group">
          <label>{t('finance.period_name')} *</label>
          <input type="text" className="input-field" name="name" value={formData.name} onChange={handleChange} required />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div className="input-group">
            <label>{t('finance.start_date')} *</label>
            <input type="date" className="input-field" name="startDate" value={formData.startDate} onChange={handleChange} required />
          </div>
          <div className="input-group">
            <label>{t('finance.end_date')} *</label>
            <input type="date" className="input-field" name="endDate" value={formData.endDate} onChange={handleChange} required />
          </div>
        </div>
        <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }}>
          {t('common.save')}
        </motion.button>
      </form>
    </Modal>
  );
}
