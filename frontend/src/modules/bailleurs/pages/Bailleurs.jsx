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
  usebailleursQuery,
  useCreatebailleurMutation,
  useUpdatebailleurMutation,
  useDeletebailleurMutation
} from '../hooks/usebailleurQueries';
import { bailleurService } from '../services/bailleurService';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export default function Bailleurs() {
  const { t } = useTranslation();
  const { user } = useAuth();

  const [searchTerm, setSearchTerm] = useState('');
  const { data: bailleursRes, isLoading } = usebailleursQuery(
    { search: searchTerm },
    { placeholderData: keepPreviousData }
  );
  const createMutation = useCreatebailleurMutation();
  const updateMutation = useUpdatebailleurMutation();
  const deleteMutation = useDeletebailleurMutation();

  const Bailleurs = bailleursRes || [];

  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [nom, setNom] = useState('');
  const [type, setType] = useState('bailleur');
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
        const uploadRes = await bailleurService.uploadLogo(logoFile);
        if (uploadRes?.data?.id) {
          formData.logo = uploadRes.data.id;
        }
        setUploadingLogo(false);
      }

      if (editingId) {
        await updateMutation.mutateAsync({ id: editingId, data: formData });
        toast.success(t('Bailleurs.updated', 'bailleur updated successfully'));
      } else {
        await createMutation.mutateAsync(formData);
        toast.success(t('Bailleurs.created', 'bailleur created successfully'));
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
    setType(ben.type || 'bailleur');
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
      toast.success(t('Bailleurs.deleted', 'bailleur deleted successfully'));
    } catch (err) {
      const msg = err?.response?.data?.error?.message || err?.response?.data?.message || err.message;
      toast.error(msg);
    }
  };

  const resetForm = () => {
    setNom('');
    setType('bailleur');
    setEmail('');
    setTelephone('');
    setAdresse('');
    setNotes('');
    setLogoFile(null);
    setEditingId(null);
  };

  if (isLoading && !Bailleurs.length && !searchTerm) return <div>{t('common.loading', 'Loading...')}</div>;

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1>{t('Bailleurs.title', 'Bailleurs')}</h1>
          <p className="subtitle">{t('Bailleurs.subtitle', 'Manage donors, partners, and other Bailleurs.')}</p>
        </div>
        {hasPermission(user, 'bailleurs.create') && (
          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="btn btn-primary" onClick={() => {
            resetForm(); setIsModalOpen(true);
          }}>
            <Plus size={18} /> {t('Bailleurs.new', 'New bailleur')}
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
                  <th>{t('Bailleurs.name', 'Name')}</th>
                  <th>{t('Bailleurs.type', 'Type')}</th>
                  <th>{t('Bailleurs.contact', 'Contact')}</th>
                  <th>{t('Bailleurs.created_by', 'Created By')}</th>
                  <th style={{ textAlign: 'right' }}></th>
                </tr>
              </thead>
              <tbody>
                {Bailleurs.length === 0 ? (
                  <tr><td colSpan="5" style={{ textAlign: 'center', padding: '32px' }}>{t('Bailleurs.no_data', 'No Bailleurs found.')}</td></tr>
                ) : Bailleurs.map(ben => (
                  <tr key={ben._id}>
                    <td style={{ fontWeight: 600 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        {ben.logo ? (
                          <img
                            src={`${baseURL}/files/${ben.logo}?token=${localStorage.getItem('token')}`}
                            alt={ben.nom}
                            style={{ width: '32px', height: '32px', borderRadius: '8px', objectFit: 'contain', background: '#fff', border: '1px solid var(--border-color)' }}
                            onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                          />
                        ) : null}
                        <div style={{ display: ben.logo ? 'none' : 'flex', width: '32px', height: '32px', borderRadius: '8px', background: 'var(--accent-bg)', alignItems: 'center', justifyContent: 'center' }}>
                          <Building size={16} color="var(--accent-primary)" />
                        </div>
                        <div>
                          <div>{ben.nom}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 400 }}>{t(`Bailleurs.types.${ben.type}`, ben.type)}</div>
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
                        {(hasPermission(user, 'bailleurs.update') || hasPermission(user, 'bailleurs.delete')) && (
                          <>
                            {hasPermission(user, 'bailleurs.update') && (
                              <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn" title={t('common.edit')} onClick={() => handleEdit(ben)}>
                                <Edit size={18} />
                              </motion.button>
                            )}
                            {hasPermission(user, 'bailleurs.delete') && (
                              <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn danger" title={t('common.delete')} onClick={() => handleDelete(ben._id)}>
                                <Trash2 size={18} />
                              </motion.button>
                            )}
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
            {Bailleurs.length === 0 ? (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', background: 'var(--bg-secondary)', borderRadius: '12px', color: 'var(--text-secondary)' }}>
                {t('Bailleurs.no_data', 'No Bailleurs found.')}
              </div>
            ) : Bailleurs.map(ben => (
              <div key={ben._id} className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', transition: 'transform 0.2s, box-shadow 0.2s' }} onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 10px 25px -5px rgba(0, 0, 0, 0.1)'; }} onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', textAlign: 'center' }}>
                  {ben.logo ? (
                    <img
                      src={`${baseURL}/files/${ben.logo}?token=${localStorage.getItem('token')}`}
                      alt={ben.nom}
                      style={{ width: '80px', height: '80px', borderRadius: '12px', objectFit: 'contain', background: '#fff', border: '1px solid var(--border-color)', padding: '4px' }}
                      onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                    />
                  ) : null}
                  <div style={{ display: ben.logo ? 'none' : 'flex', width: '80px', height: '80px', borderRadius: '12px', background: 'var(--accent-bg)', alignItems: 'center', justifyContent: 'center' }}>
                    <Building size={40} color="var(--accent-primary)" />
                  </div>
                  
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 600, color: 'var(--text-primary)' }}>{ben.nom}</h3>
                    <div style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '12px', background: 'rgba(255,255,255,0.1)', border: '1px solid var(--border-color)', fontSize: '0.75rem', marginTop: '6px', textTransform: 'capitalize' }}>
                      {t(`Bailleurs.types.${ben.type}`, ben.type)}
                    </div>
                  </div>
                </div>

                <div style={{ background: 'var(--bg-secondary)', padding: '12px', borderRadius: '8px', fontSize: '0.85rem', flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {ben.email && <div><strong style={{ color: 'var(--text-secondary)' }}>Email:</strong> {ben.email}</div>}
                  {ben.telephone && <div><strong style={{ color: 'var(--text-secondary)' }}>Tel:</strong> {ben.telephone}</div>}
                  {ben.adresse && <div><strong style={{ color: 'var(--text-secondary)' }}>Adr:</strong> {ben.adresse}</div>}
                  {!ben.email && !ben.telephone && !ben.adresse && <div style={{ color: 'var(--text-secondary)', fontStyle: 'italic', textAlign: 'center' }}>Aucun contact</div>}
                </div>

                <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                  {(hasPermission(user, 'bailleurs.update') || hasPermission(user, 'bailleurs.delete')) && (
                    <>
                      {hasPermission(user, 'bailleurs.update') && (
                        <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn" title={t('common.edit')} onClick={() => handleEdit(ben)}>
                          <Edit size={16} />
                        </motion.button>
                      )}
                      {hasPermission(user, 'bailleurs.delete') && (
                        <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn danger" title={t('common.delete')} onClick={() => handleDelete(ben._id)}>
                          <Trash2 size={16} />
                        </motion.button>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      />

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? t('Bailleurs.edit', 'Edit bailleur') : t('Bailleurs.new', 'New bailleur')}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="input-group">
            <label>{t('Bailleurs.name', 'Name')} *</label>
            <input type="text" className="input-field" value={nom} onChange={e => setNom(e.target.value)} required />
          </div>

          <div className="input-group">
            <label>{t('Bailleurs.type', 'Type')} *</label>
            <select className="input-field" value={type} onChange={e => setType(e.target.value)} required>
              <option value="bailleur">{t('Bailleurs.types.bailleur', 'Bailleur')}</option>
              <option value="partenaire">{t('Bailleurs.types.partenaire', 'Partenaire')}</option>
              <option value="autre">{t('Bailleurs.types.autre', 'Autre')}</option>
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="input-group">
              <label>{t('Bailleurs.email', 'Email')}</label>
              <input type="email" className="input-field" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <div className="input-group">
              <label>{t('Bailleurs.phone', 'Phone')}</label>
              <input type="text" className="input-field" value={telephone} onChange={e => setTelephone(e.target.value)} />
            </div>
          </div>

          <div className="input-group">
            <label>{t('Bailleurs.address', 'Address')}</label>
            <input type="text" className="input-field" value={adresse} onChange={e => setAdresse(e.target.value)} />
          </div>

          <div className="input-group">
            <label>{t('Bailleurs.logo', 'Logo / Image')}</label>
            {editingId && Bailleurs.find(b => b._id === editingId)?.logo && (
              <div style={{ marginBottom: '8px' }}>
                <img
                  src={`${baseURL}/files/${Bailleurs.find(b => b._id === editingId).logo}?token=${localStorage.getItem('token')}`}
                  alt="Current Logo"
                  style={{ width: '48px', height: '48px', borderRadius: '8px', objectFit: 'contain', background: '#fff', border: '1px solid var(--border-color)' }}
                  onError={(e) => { e.target.style.display = 'none'; }}
                />
              </div>
            )}
            <input type="file" className="input-field" accept="image/*" onChange={e => setLogoFile(e.target.files[0])} />
          </div>

          <div className="input-group">
            <label>{t('Bailleurs.notes', 'Notes')}</label>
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
