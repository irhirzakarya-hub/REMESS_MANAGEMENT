import { motion } from 'framer-motion';
import React, { useEffect, useState } from 'react';
import { X, Download } from 'lucide-react';

export default function FilePreviewModal({ isOpen, onClose, fileUrl, filename, contentType }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => setShow(true), 10);
    } else {
      setShow(false);
    }
  }, [isOpen]);

  if (!isOpen && !show) return null;

  const isImage = contentType?.startsWith('image/');
  const isPdf = contentType === 'application/pdf';

  return (
    <div 
      style={{
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: show ? 'rgba(0, 0, 0, 0.5)' : 'rgba(0, 0, 0, 0)',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        backdropFilter: show ? 'blur(4px)' : 'blur(0px)',
        transition: 'all 0.3s ease',
        opacity: show ? 1 : 0,
        pointerEvents: isOpen ? 'auto' : 'none'
      }}
      onClick={onClose}
    >
      {/* ── Header ── */}
      <div 
        style={{
          padding: '16px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          background: 'linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 100%)',
          transform: show ? 'translateY(0)' : 'translateY(-20px)',
          transition: 'all 0.3s ease'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <span style={{ color: '#fff', fontWeight: 600, fontSize: '1.1rem', textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>
          {filename}
        </span>
        <div style={{ display: 'flex', gap: '12px' }}>
          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} 
            className="icon-btn" 
            onClick={() => window.open(fileUrl.includes('?') ? `${fileUrl}&download=1` : `${fileUrl}?download=1`, '_blank')}
            title="Télécharger"
            style={{ background: 'rgba(255,255,255,0.1)', color: '#fff' }}
          >
            <Download size={20} />
          </motion.button>
          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} 
            className="icon-btn danger" 
            onClick={onClose}
            title="Fermer"
            style={{ background: 'rgba(239,68,68,0.2)' }}
          >
            <X size={20} />
          </motion.button>
        </div>
      </div>

      {/* ── Content ── */}
      <div 
        style={{ 
          flex: 1, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          padding: '24px',
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: show ? 'scale(1) translateY(0)' : 'scale(0.95) translateY(20px)',
            transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {isImage ? (
            <img 
              src={fileUrl} 
              alt={filename} 
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                objectFit: 'contain',
                borderRadius: '8px',
                boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
                border: '1px solid rgba(255,255,255,0.1)'
              }} 
            />
          ) : isPdf ? (
            <iframe
              src={fileUrl}
              title={filename}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                borderRadius: '8px',
                backgroundColor: '#fff',
                boxShadow: '0 20px 40px rgba(0,0,0,0.4)'
              }}
            />
          ) : (
            <div style={{ color: '#fff', textAlign: 'center' }}>
              <p>Aperçu non disponible pour ce type de fichier.</p>
              <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} 
                className="btn primary" 
                onClick={() => window.open(fileUrl.includes('?') ? `${fileUrl}&download=1` : `${fileUrl}?download=1`, '_blank')}
                style={{ marginTop: '16px' }}
              >
                <Download size={18} /> Télécharger le fichier
              </motion.button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
