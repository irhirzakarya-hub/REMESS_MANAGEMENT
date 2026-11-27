import { motion } from 'framer-motion';
import React from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '@/shared/components/Modal';

export default function TrancheModal({
  isOpen,
  onClose,
  onSubmit,
  trancheTotal,
  setTrancheTotal,
  libelle,
  setLibelle,
  trancheDistributions,
  setTrancheDistributions
}) {
  const { t } = useTranslation();

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('operations.tranche_modal_title')}>
      <form onSubmit={onSubmit}>
        <div className="input-group">
          <label>{t('operations.tranche_total_amount')} *</label>
          <input type="number" min="1" className="input-field" value={trancheTotal} onChange={e => setTrancheTotal(e.target.value)} required />
        </div>
        <div className="input-group">
          <label>{t('operations.tranche_libelle')} *</label>
          <input type="text" className="input-field" value={libelle} onChange={e => setLibelle(e.target.value)} required />
        </div>

        <h4 style={{ marginTop: '20px', marginBottom: '10px' }}>{t('operations.tranche_distribution_pct')}</h4>
        {trancheDistributions.map((dist, idx) => (
           <div key={dist.budgetLineId} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
             <span style={{ flex: 1, fontSize: '0.9rem' }}>{dist.name}</span>
             <input 
               type="number" 
               min="0" max="100" 
               style={{ width: '80px' }} 
               className="input-field" 
               value={dist.percentage} 
               onChange={e => {
                 const newDist = [...trancheDistributions];
                 newDist[idx].percentage = Number(e.target.value);
                 setTrancheDistributions(newDist);
               }} 
             /> %
           </div>
        ))}

        <div style={{ padding: '10px', background: 'rgba(255,255,255,0.05)', marginTop: '10px', borderRadius: '4px', textAlign: 'right' }}>
           {t('operations.tranche_total')}: <strong style={{ color: trancheDistributions.reduce((acc, d) => acc + Number(d.percentage), 0) === 100 ? 'var(--success)' : 'var(--danger)' }}>
             {trancheDistributions.reduce((acc, d) => acc + Number(d.percentage), 0)}%
           </strong>
        </div>

        <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }}>
          {t('operations.tranche_save')}
        </motion.button>
      </form>
    </Modal>
  );
}
