import { motion } from 'framer-motion';
import React from 'react';
import Modal from '@/shared/components/Modal';
import { useTranslation } from 'react-i18next';
import { AlertTriangle } from 'lucide-react';

export default function ConfirmModal({ isOpen, onClose, onConfirm, title, message }) {
  const { t } = useTranslation();

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div style={{ padding: '8px 0', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        
        <h2 style={{ 
          marginTop: 0, 
          marginBottom: '24px', 
          color: 'var(--danger)', 
          textAlign: 'center',
          fontSize: '1.5rem',
          fontWeight: '700'
        }}>
          {title || t('common.confirm')}
        </h2>

        {/* Warning Icon with Orange/Red Gradient Background */}
        <div style={{ 
          width: '72px', height: '72px', borderRadius: '50%', 
          background: 'linear-gradient(135deg, rgba(255,174,14,0.15), rgba(239,68,68,0.15))', 
          color: 'var(--accent-primary)', // Orange icon
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          marginBottom: '20px',
          border: '1px solid rgba(255, 174, 14, 0.2)',
          boxShadow: '0 0 20px rgba(239, 68, 68, 0.1) inset'
        }}>
          <AlertTriangle size={36} strokeWidth={2.5} style={{ filter: 'drop-shadow(0 2px 4px rgba(255,174,14,0.3))' }} />
        </div>

        <p style={{ marginBottom: '32px', fontSize: '1.15rem', color: 'var(--text-main)', lineHeight: '1.6', fontWeight: '500' }}>
          {message}
        </p>

        <div style={{ display: 'flex', gap: '16px', width: '100%' }}>
          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} 
            className="btn" 
            onClick={onClose} 
            style={{ 
              flex: 1, 
              background: 'rgba(255, 255, 255, 0.03)', 
              color: 'var(--text-secondary)',
              border: '1px solid rgba(255, 255, 255, 0.05)',
              transition: 'all 0.2s'
            }}
            onMouseOver={(e) => { e.currentTarget.style.color = 'var(--text-main)'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)' }}
            onMouseOut={(e) => { e.currentTarget.style.color = 'var(--text-secondary)'; e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)' }}
          >
            {t('common.cancel', 'إلغاء')}
          </motion.button>
          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} 
            className="btn" 
            onClick={() => { onConfirm(); onClose(); }} 
            style={{ 
              flex: 1, 
              background: 'linear-gradient(135deg, var(--accent-primary), var(--danger))', 
              color: '#fff',
              border: 'none',
              fontWeight: '600',
              boxShadow: '0 4px 15px rgba(239, 68, 68, 0.4)'
            }}
          >
            {t('common.confirm', 'تأكيد')}
          </motion.button>
        </div>
      </div>
    </Modal>
  );
}
