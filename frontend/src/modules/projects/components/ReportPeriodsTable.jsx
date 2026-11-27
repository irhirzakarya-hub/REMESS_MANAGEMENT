import { motion } from 'framer-motion';
import React from 'react';
import { Edit, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function ReportPeriodsTable({ periods, onOpenPeriodModal, onDeletePeriod }) {
  const { t } = useTranslation();

  return (
    <>
      <h2 style={{ marginTop: '48px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>{t('finance.report_periods')}</span>
        <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="btn btn-primary" onClick={() => onOpenPeriodModal()} style={{ fontSize: '0.9rem', padding: '6px 12px' }}>
          + {t('finance.new_period')}
        </motion.button>
      </h2>
      
      <div className="glass-panel table-container" style={{ marginBottom: '48px' }}>
        <table className="table">
          <thead>
            <tr>
              <th>{t('finance.period_name')}</th>
              <th>{t('finance.start_date')}</th>
              <th>{t('finance.end_date')}</th>
              <th style={{ textAlign: 'right' }}></th>
            </tr>
          </thead>
          <tbody>
            {periods.length === 0 ? (
              <tr><td colSpan="4" style={{ textAlign: 'center', padding: '16px' }}>{t('common.no_data')}</td></tr>
            ) : periods.map(p => (
              <tr key={p._id}>
                <td style={{ fontWeight: 500 }}>{p.name}</td>
                <td>{new Date(p.startDate).toLocaleDateString()}</td>
                <td>{new Date(p.endDate).toLocaleDateString()}</td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                    <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn" onClick={() => onOpenPeriodModal(p)}><Edit size={16} /></motion.button>
                    <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn danger" onClick={() => onDeletePeriod(p._id)}><Trash2 size={16} /></motion.button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
