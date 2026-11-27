import { motion } from 'framer-motion';
import React, { useState } from 'react';
import Modal from '@/shared/components/Modal';
import DataLayout from '@/shared/components/DataLayout';
import { Plus, Building, Edit, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { keepPreviousData } from '@tanstack/react-query';

import { useAuth } from '@/modules/auth/context/AuthContext';
import { hasPermission } from '@/core/utils/permissions';
import {
  useBeneficiariesQuery,
  useCreateBeneficiaryMutation,
  useUpdateBeneficiaryMutation,
  useDeleteBeneficiaryMutation
} from '../hooks/useBeneficiaryQueries';
import { beneficiaryService } from '../services/beneficiaryService';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export default function Beneficiaries() {
  const { t } = useTranslation();
  const { user } = useAuth();

  const [searchTerm, setSearchTerm] = useState('');
  const { data: beneficiariesRes, isLoading } = useBeneficiariesQuery(
    { search: searchTerm },
    { placeholderData: keepPreviousData }
  );
  const createMutation = useCreateBeneficiaryMutation();
  const updateMutation = useUpdateBeneficiaryMutation();
  const deleteMutation = useDeleteBeneficiaryMutation();

  const beneficiaries = beneficiariesRes || [];

  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [telephone, setTelephone] = useState('');
  const [adresse, setAdresse] = useState('');
  const [notes, setNotes] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = { nom, email, telephone, adresse, notes };

    try {
      if (logoFile) {
        setUploadingLogo(true);
        const uploadRes = await beneficiaryService.uploadLogo(logoFile);
        if (uploadRes?.data?.id) {
          formData.logo = uploadRes.data.id;
        }
        setUploadingLogo(false);
      }

      if (editingId) {
        await updateMutation.mutateAsync({ id: editingId, data: formData });
        toast.success(t('beneficiaries.updated', 'beneficiary updated successfully'));
      } else {
        await createMutation.mutateAsync(formData);
        toast.success(t('beneficiaries.created', 'beneficiary created successfully'));
      }
      setIsModalOpen(false);
      resetForm();
    } catch (err) {
      setUploadingLogo(false);
      const msg = err?.response?.data?.error?.message || err?.response?.data?.message || err.message;
      toast.error(msg);
    }
  };

  const handleEdit = (ben) => {
    setNom(ben.nom);
    setEmail(ben.email || '');
    setTelephone(ben.telephone || '');
    setAdresse(ben.adresse || '');
    setNotes(ben.notes || '');
    setLogoFile(null);
    setEditingId(ben._id);
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('common.delete_confirm', 'Are you sure you want to delete this item?'))) return;
    try {
      await deleteMutation.mutateAsync(id);
      toast.success(t('beneficiaries.deleted', 'beneficiary deleted successfully'));
    } catch (err) {
      const msg = err?.response?.data?.error?.message || err?.response?.data?.message || err.message;
      toast.error(msg);
    }
  };

  const resetForm = () => {
    setNom('');
    setEmail('');
    setTelephone('');
    setAdresse('');
    setNotes('');
    setLogoFile(null);
    setEditingId(null);
  };

  if (isLoading && !beneficiaries.length && !searchTerm) return <div>{t('common.loading', 'Loading...')}</div>;

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1>{t('beneficiaries.title', 'Bailleurs de fonds')}</h1>
          <p className="subtitle">{t('beneficiaries.subtitle', 'Gérez les bailleurs de fonds, les partenaires et autres bénéficiaires.')}</p>
        </div>
        {hasPermission(user, 'owner') && (
          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="btn btn-primary" onClick={() => {
            resetForm(); setIsModalOpen(true);
          }}>
            <Plus size={18} /> {t('beneficiaries.new', 'Nouveau bailleur de fonds')}
          </motion.button>
        )}
      </div>

      <DataLayout
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        renderTable={() => (
          <div className="glass-panel table-container">
            <table className="table">
            <thead>
              <tr>
                <th>{t('beneficiaries.name', 'Name')}</th>
                <th>{t('beneficiaries.contact', 'Contact')}</th>
                <th>{t('beneficiaries.created_by', 'Created By')}</th>
                <th style={{ textAlign: 'right' }}></th>
              </tr>
            </thead>
            <tbody>
              {beneficiaries.length === 0 ? (
                <tr><td colSpan="4" style={{ textAlign: 'center', padding: '32px' }}>{t('beneficiaries.no_data', 'Aucun bailleur de fonds trouvé.')}</td></tr>
              ) : beneficiaries.map(ben => (
                <tr key={ben._id}>
                  <td style={{ fontWeight: 600 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      {ben.logo ? (
                        <img
                          src={`${baseURL}/files/${ben.logo}?token=${localStorage.getItem('token')}`}
                          alt={ben.nom}
                          style={{ width: '40px', height: '40px', borderRadius: '6px', objectFit: 'contain', border: '1px solid var(--border-color)', padding: '2px', background: '#fff' }}
                          onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'block'; }}
                        />
                      ) : (
                        <div style={{ width: '40px', height: '40px', borderRadius: '6px', background: 'var(--accent-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Building size={18} color="var(--accent-primary)" />
                        </div>
                      )}
                      <span style={{ display: ben.logo ? 'none' : 'none' }}>
                        <Building size={18} color="var(--accent-primary)" />
                      </span>
                      <div>
                        <div>{ben.nom}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '0.85rem' }}>
                      {ben.email && <span>{ben.email}</span>}
                      {ben.telephone && <span>{ben.telephone}</span>}
                      {!ben.email && !ben.telephone && <span style={{ color: 'var(--text-secondary)' }}>-</span>}
                    </div>
                  </td>
                  <td>{ben.createdBy?.fullName || 'N/A'}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      {hasPermission(user, 'owner') && (
                        <>
                          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn" title={t('common.edit')} onClick={() => handleEdit(ben)}>
                            <Edit size={18} />
                          </motion.button>
                          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn danger" title={t('common.delete')} onClick={() => handleDelete(ben._id)}>
                            <Trash2 size={18} />
                          </motion.button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            </table>
          </div>
        )}
        renderGrid={() => (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
            {beneficiaries.length === 0 ? (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', background: 'var(--bg-secondary)', borderRadius: '12px', color: 'var(--text-secondary)' }}>
                {t('beneficiaries.no_data', 'Aucun bailleur de fonds trouvé.')}
              </div>
            ) : beneficiaries.map(ben => (
              <div key={ben._id} className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', transition: 'transform 0.2s, box-shadow 0.2s', cursor: 'pointer' }} onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)'; }} onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }}>
                <div style={{ position: 'relative', width: '100%', display: 'flex', justifyContent: 'center' }}>
                  {ben.logo ? (
                    <img
                      src={`${baseURL}/files/${ben.logo}?token=${localStorage.getItem('token')}`}
                      alt={ben.nom}
                      style={{ width: '100%', height: '140px', borderRadius: '8px', objectFit: 'contain', border: '1px solid var(--border-color)', padding: '8px', background: '#fff' }}
                      onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                    />
                  ) : (
                    <div style={{ width: '100%', height: '140px', borderRadius: '8px', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border-color)' }}>
                      <Building size={48} color="var(--text-secondary)" />
                    </div>
                  )}
                  <span style={{ display: 'none', width: '100%', height: '140px', borderRadius: '8px', background: 'var(--bg-secondary)', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border-color)' }}>
                    <Building size={48} color="var(--text-secondary)" />
                  </span>
                </div>
                
                <div style={{ textAlign: 'center' }}>
                  <h3 style={{ margin: '0 0 8px 0', fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)' }}>{ben.nom}</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {ben.email && <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{ben.email}</div>}
                    {ben.telephone && <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{ben.telephone}</div>}
                  </div>
                </div>

                <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--border-color)', width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    {ben.createdBy?.fullName || 'N/A'}
                  </div>
                  {hasPermission(user, 'owner') && (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn" title={t('common.edit')} onClick={(e) => { e.stopPropagation(); handleEdit(ben); }}>
                        <Edit size={16} />
                      </motion.button>
                      <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn danger" title={t('common.delete')} onClick={(e) => { e.stopPropagation(); handleDelete(ben._id); }}>
                        <Trash2 size={16} />
                      </motion.button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      />

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? t('beneficiaries.edit', 'Modifier bailleur de fonds') : t('beneficiaries.new', 'Nouveau bailleur de fonds')}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="input-group">
            <label>{t('beneficiaries.name', 'Name')} *</label>
            <input type="text" className="input-field" value={nom} onChange={e => setNom(e.target.value)} required />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="input-group">
              <label>{t('beneficiaries.email', 'Email')}</label>
              <input type="email" className="input-field" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <div className="input-group">
              <label>{t('beneficiaries.phone', 'Phone')}</label>
              <input type="text" className="input-field" value={telephone} onChange={e => setTelephone(e.target.value)} />
            </div>
          </div>

          <div className="input-group">
            <label>{t('beneficiaries.address', 'Address')}</label>
            <input type="text" className="input-field" value={adresse} onChange={e => setAdresse(e.target.value)} />
          </div>

          <div className="input-group">
            <label>{t('beneficiaries.logo', 'Logo / Image')}</label>
            {editingId && beneficiaries.find(b => b._id === editingId)?.logo && (
              <div style={{ marginBottom: '8px' }}>
                <img
                  src={`${baseURL}/files/${beneficiaries.find(b => b._id === editingId).logo}?token=${localStorage.getItem('token')}`}
                  alt="Current Logo"
                  style={{ width: '64px', height: '64px', borderRadius: '6px', objectFit: 'contain', border: '1px solid var(--border-color)', padding: '4px', background: '#fff' }}
                  onError={(e) => { e.target.style.display = 'none'; }}
                />
              </div>
            )}
            <input type="file" className="input-field" accept="image/*" onChange={e => setLogoFile(e.target.files[0])} />
          </div>

          <div className="input-group">
            <label>{t('beneficiaries.notes', 'Notes')}</label>
            <textarea className="input-field" value={notes} onChange={e => setNotes(e.target.value)} rows="2"></textarea>
          </div>

          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '8px' }} disabled={createMutation.isPending || updateMutation.isPending || uploadingLogo}>
            {uploadingLogo ? t('common.uploading', 'Uploading...') : (editingId ? t('common.save', 'Save') : t('common.create', 'Create'))}
          </motion.button>
        </form>
      </Modal>
    </div>
  );
}
