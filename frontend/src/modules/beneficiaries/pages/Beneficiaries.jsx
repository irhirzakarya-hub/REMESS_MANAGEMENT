import React, { useState } from 'react';
import Modal from '@/shared/components/Modal';
import { Plus, Building, Edit, Trash2, Search } from 'lucide-react';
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
  const [type, setType] = useState('beneficiary');
  const [email, setEmail] = useState('');
  const [telephone, setTelephone] = useState('');
  const [adresse, setAdresse] = useState('');
  const [notes, setNotes] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = { nom, type, email, telephone, adresse, notes };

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
    setType(ben.type || 'beneficiary');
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
    setType('beneficiary');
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
          <h1>{t('beneficiaries.title', 'beneficiaries')}</h1>
          <p className="subtitle">{t('beneficiaries.subtitle', 'Manage donors, partners, and other beneficiaries.')}</p>
        </div>
        {hasPermission(user, 'owner') && (
          <button className="btn btn-primary" onClick={() => {
            resetForm(); setIsModalOpen(true);
          }}>
            <Plus size={18} /> {t('beneficiaries.new', 'New beneficiary')}
          </button>
        )}
      </div>

      <div style={{ marginBottom: '20px', display: 'flex', gap: '10px' }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: '300px' }}>
          <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input
            type="text"
            className="input-field"
            placeholder={t('common.search', 'Search...')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ paddingLeft: '40px', width: '100%', marginBottom: 0 }}
          />
        </div>
      </div>

      <div className="glass-panel table-container">
        <table className="table">
          <thead>
            <tr>
              <th>{t('beneficiaries.name', 'Name')}</th>
              <th>{t('beneficiaries.type', 'Type')}</th>
              <th>{t('beneficiaries.contact', 'Contact')}</th>
              <th>{t('beneficiaries.created_by', 'Created By')}</th>
              <th style={{ textAlign: 'right' }}></th>
            </tr>
          </thead>
          <tbody>
            {beneficiaries.length === 0 ? (
              <tr><td colSpan="5" style={{ textAlign: 'center', padding: '32px' }}>{t('beneficiaries.no_data', 'No beneficiaries found.')}</td></tr>
            ) : beneficiaries.map(ben => (
              <tr key={ben._id}>
                <td style={{ fontWeight: 600 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {ben.logo ? (
                      <img
                        src={`${baseURL}/files/${ben.logo}?token=${localStorage.getItem('token')}`}
                        alt={ben.nom}
                        style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--border-color)' }}
                        onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'block'; }}
                      />
                    ) : (
                      <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--accent-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Building size={16} color="var(--accent-primary)" />
                      </div>
                    )}
                    <span style={{ display: ben.logo ? 'none' : 'none' }}>
                      <Building size={16} color="var(--accent-primary)" />
                    </span>
                    <div>
                      <div>{ben.nom}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 400 }}>{t(`beneficiaries.types.${ben.type}`, ben.type)}</div>
                    </div>
                  </div>
                </td>
                <td style={{ textTransform: 'capitalize' }}>{ben.type}</td>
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
                        <button className="icon-btn" title={t('common.edit')} onClick={() => handleEdit(ben)}>
                          <Edit size={18} />
                        </button>
                        <button className="icon-btn danger" title={t('common.delete')} onClick={() => handleDelete(ben._id)}>
                          <Trash2 size={18} />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? t('beneficiaries.edit', 'Edit beneficiary') : t('beneficiaries.new', 'New beneficiary')}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="input-group">
            <label>{t('beneficiaries.name', 'Name')} *</label>
            <input type="text" className="input-field" value={nom} onChange={e => setNom(e.target.value)} required />
          </div>

          <div className="input-group">
            <label>{t('beneficiaries.type', 'Type')} *</label>
            <select className="input-field" value={type} onChange={e => setType(e.target.value)} required>
              <option value="beneficiary">{t('beneficiaries.types.beneficiary', 'Bénéficiaire')}</option>
              <option value="partenaire">{t('beneficiaries.types.partenaire', 'Partenaire')}</option>
              <option value="autre">{t('beneficiaries.types.autre', 'Autre')}</option>
            </select>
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
                  style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--border-color)' }}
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

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '8px' }} disabled={createMutation.isPending || updateMutation.isPending || uploadingLogo}>
            {uploadingLogo ? t('common.uploading', 'Uploading...') : (editingId ? t('common.save', 'Save') : t('common.create', 'Create'))}
          </button>
        </form>
      </Modal>
    </div>
  );
}
