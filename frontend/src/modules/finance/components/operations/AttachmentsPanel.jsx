import { motion } from 'framer-motion';
/**
 * AttachmentsPanel.jsx
 * 
 * Panneau de gestion des pièces justificatives (factures, reçus, PDF)
 * pour une opération donnée.
 * 
 * Props:
 *  - operationId: string (ID de l'opération)
 *  - attachments: Array<{ fileId, filename, contentType, uploadedAt }>
 *  - onUploaded: () => void  (callback après upload)
 *  - onDeleted: () => void   (callback après suppression)
 *  - canEdit: boolean
 */

import React, { useRef, useState } from 'react';
import { Paperclip, Upload, Trash2, FileText, Image, Eye, Download, Loader } from 'lucide-react';
import ConfirmModal from '@/shared/components/ConfirmModal';
import FilePreviewModal from '@/modules/finance/components/operations/FilePreviewModal';
import { useUploadAttachmentMutation, useDeleteAttachmentMutation } from '@/modules/finance/hooks/useFinanceQueries';
import { financeService } from '@/modules/finance/services/financeService';
import { toast } from 'sonner';
import api from '@/core/api/client';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const getFileIcon = (contentType) => {
  if (!contentType) return <FileText size={16} />;
  if (contentType.startsWith('image/')) return <Image size={16} color="#3b82f6" />;
  if (contentType === 'application/pdf') return <FileText size={16} color="#ef4444" />;
  return <FileText size={16} />;
};

const formatSize = (size) => {
  if (!size) return '';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

export default function AttachmentsPanel({ operationId, attachments = [], canEdit = false }) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [confirmModalConfig, setConfirmModalConfig] = useState({ isOpen: false, onConfirm: () => {}, title: '', message: '' });
  const [previewConfig, setPreviewConfig] = useState({ isOpen: false, fileId: null, filename: '', contentType: '' });

  const uploadMutation = useUploadAttachmentMutation();
  const deleteMutation = useDeleteAttachmentMutation();

  const handleFileSelect = (file) => {
    if (!file) return;

    const allowed = ['image/png', 'image/jpeg', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      toast.error('Format non supporté. Utilisez PNG, JPG ou PDF (max 5 MB).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Fichier trop volumineux (max 5 MB).');
      return;
    }

    const toastId = toast.loading(`📎 Upload de "${file.name}"...`);
    uploadMutation.mutate(
      { operationId, file },
      {
        onSuccess: () => {
          toast.dismiss(toastId);
          toast.success('✅ Fichier joint avec succès !');
        },
        onError: (err) => {
          toast.dismiss(toastId);
          toast.error(err?.response?.data?.error?.message || err?.response?.data?.message || err.message);
        }
      }
    );
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleDeleteClick = (fileId, filename) => {
    setConfirmModalConfig({
      isOpen: true,
      title: 'Supprimer la pièce jointe',
      message: `Êtes-vous sûr de vouloir supprimer la facture "${filename}" ? Cette action est définitive.`,
      onConfirm: () => {
        deleteMutation.mutate(
          { operationId, fileId: fileId.toString() },
          {
            onSuccess: () => toast.success('🗑️ Fichier supprimé.'),
            onError: (err) => toast.error(err?.response?.data?.error?.message || err?.response?.data?.message || err.message)
          }
        );
      }
    });
  };

  const handleView = (att) => {
    setPreviewConfig({
      isOpen: true,
      fileId: att.fileId,
      filename: att.filename,
      contentType: att.contentType
    });
  };

  const handleDownload = (fileId) => {
    const token = localStorage.getItem('token');
    window.open(`${API_BASE}/files/${fileId}?download=1&token=${token}`, '_blank');
  };

  return (
    <div style={{ marginTop: '8px' }}>
      {/* ── Liste des pièces ── */}
      {attachments.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '10px', marginBottom: '16px' }}>
          {attachments.map((att, i) => (
            <div
              key={att.fileId || i}
              style={{
                display: 'flex', alignItems: 'center', gap: '12px',
                padding: '10px', borderRadius: '8px',
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid var(--border-color)'
              }}
            >
              {/* Miniature (Thumbnail) */}
              {att.contentType?.startsWith('image/') ? (
                <div style={{ 
                  width: '50px', height: '50px', borderRadius: '6px', overflow: 'hidden', 
                  flexShrink: 0, border: '1px solid var(--border-color)', background: '#000'
                }}>
                  <img 
                    src={`${API_BASE}/files/${att.fileId}?token=${localStorage.getItem('token')}`} 
                    alt={att.filename} 
                    style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }} 
                    onClick={() => handleView(att)}
                  />
                </div>
              ) : (
                <div style={{ 
                  width: '50px', height: '50px', borderRadius: '6px', background: 'rgba(0,0,0,0.2)', 
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  border: '1px solid var(--border-color)'
                }}>
                  {getFileIcon(att.contentType)}
                </div>
              )}

              {/* Infos */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', overflow: 'hidden' }}>
                <span 
                  style={{ fontSize: '0.85rem', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', cursor: 'pointer' }}
                  onClick={() => handleView(att)}
                  title={att.filename}
                >
                  {att.filename}
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  {new Date(att.uploadedAt).toLocaleDateString()}
                </span>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }}
                  className="icon-btn"
                  title="Voir l'image/fichier"
                  onClick={() => handleView(att)}
                  style={{ padding: '6px' }}
                >
                  <Eye size={16} />
                </motion.button>
                <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }}
                  className="icon-btn"
                  title="Télécharger"
                  onClick={() => handleDownload(att.fileId)}
                  style={{ padding: '6px' }}
                >
                  <Download size={16} />
                </motion.button>
                {canEdit && (
                  <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }}
                    className="icon-btn danger"
                    title="Supprimer"
                    onClick={() => handleDeleteClick(att.fileId, att.filename)}
                    disabled={deleteMutation.isPending}
                    style={{ padding: '6px' }}
                  >
                    <Trash2 size={16} />
                  </motion.button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '8px', fontStyle: 'italic' }}>
          Aucune pièce jointe
        </div>
      )}

      {/* ── Zone de dépôt / Upload ── */}
      {canEdit && (
        <>
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            style={{
              border: `2px dashed ${isDragging ? 'var(--accent-primary)' : 'var(--border-color)'}`,
              borderRadius: '8px',
              padding: '12px',
              textAlign: 'center',
              cursor: 'pointer',
              background: isDragging ? 'rgba(255,174,14,0.05)' : 'transparent',
              transition: 'all 0.2s',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
            }}
          >
            {uploadMutation.isPending ? (
              <><Loader size={15} style={{ animation: 'spin 1s linear infinite' }} /> Upload en cours...</>
            ) : (
              <><Upload size={15} color="var(--accent-primary)" />
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Glisser une facture ici ou <span style={{ color: 'var(--accent-primary)', textDecoration: 'underline' }}>cliquer</span> (PDF, PNG, JPG — max 5 MB)
              </span></>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg"
            style={{ display: 'none' }}
            onChange={(e) => handleFileSelect(e.target.files[0])}
          />
        </>
      )}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>

      {/* ── Modal de Confirmation ── */}
      <ConfirmModal
        isOpen={confirmModalConfig.isOpen}
        onClose={() => setConfirmModalConfig({ ...confirmModalConfig, isOpen: false })}
        onConfirm={confirmModalConfig.onConfirm}
        title={confirmModalConfig.title}
        message={confirmModalConfig.message}
      />

      {/* ── File Preview Overlay ── */}
      <FilePreviewModal
        isOpen={previewConfig.isOpen}
        onClose={() => setPreviewConfig({ ...previewConfig, isOpen: false })}
        fileUrl={previewConfig.fileId ? `${API_BASE}/files/${previewConfig.fileId}?token=${localStorage.getItem('token')}` : ''}
        filename={previewConfig.filename}
        contentType={previewConfig.contentType}
      />
    </div>
  );
}
