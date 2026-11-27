import { motion } from 'framer-motion';
import React, { useState } from 'react';
import Modal from '@/shared/components/Modal';
import DataLayout from '@/shared/components/DataLayout';
import { Plus, Landmark, Edit, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useAuth } from '@/modules/auth/context/AuthContext';
import { hasPermission } from '@/core/utils/permissions';
import {
  useBankAccountsQuery,
  useCreateBankAccountMutation,
  useUpdateBankAccountMutation,
  useDeleteBankAccountMutation
} from '../hooks/useBankAccountQueries';
import { useNavigate } from 'react-router-dom';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import api from '@/core/api/client';

export default function BankAccounts() {
  const { t } = useTranslation();
  const { user } = useAuth();
  
  const [searchTerm, setSearchTerm] = useState('');
  const { data: bankAccounts = [], isLoading } = useBankAccountsQuery({ search: searchTerm }, { placeholderData: keepPreviousData });
  const createMutation = useCreateBankAccountMutation();
  const updateMutation = useUpdateBankAccountMutation();
  const deleteMutation = useDeleteBankAccountMutation();

  const navigate = useNavigate();
  const [expandedAccId, setExpandedAccId] = useState(null);

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const res = await api.get('/projects');
      if (res.data.data && res.data.data.docs) {
        return res.data.data.docs;
      }
      return res.data.data || [];
    }
  });

  const [isModalOpen, setIsModalOpen] = useState(false);

  
  // Form State
  const [nom, setNom] = useState('');
  const [banque, setBanque] = useState('');
  const [rib, setRib] = useState('');
  const [devise, setDevise] = useState('MAD');
  const [solde_initial, setSoldeInitial] = useState(0);
  const [notes, setNotes] = useState('');
  const [editingId, setEditingId] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = { nom, banque, rib, devise, solde_initial: Number(solde_initial), notes };
    
    try {
      if (editingId) {
        await updateMutation.mutateAsync({ id: editingId, data: formData });
        toast.success(t('bankAccounts.updated', 'Bank account updated successfully'));
      } else {
        await createMutation.mutateAsync(formData);
        toast.success(t('bankAccounts.created', 'Bank account created successfully'));
      }
      setIsModalOpen(false);
      resetForm();
    } catch (err) {
      const msg = err?.response?.data?.error?.message || err?.response?.data?.message || err.message;
      toast.error(msg);
    }
  };

  const handleEdit = (acc) => {
    setNom(acc.nom);
    setBanque(acc.banque);
    setRib(acc.rib);
    setDevise(acc.devise || 'MAD');
    setSoldeInitial(acc.solde_initial || 0);
    setNotes(acc.notes || '');
    setEditingId(acc._id);
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('common.delete_confirm', 'Are you sure you want to delete this item?'))) return;
    try {
      await deleteMutation.mutateAsync(id);
      toast.success(t('bankAccounts.deleted', 'Bank account deleted successfully'));
    } catch (err) {
      const msg = err?.response?.data?.error?.message || err?.response?.data?.message || err.message;
      toast.error(msg);
    }
  };

  const resetForm = () => {
    setNom('');
    setBanque('');
    setRib('');
    setDevise('MAD');
    setSoldeInitial(0);
    setNotes('');
    setEditingId(null);
  };

  if (isLoading) return <div>{t('common.loading', 'Loading...')}</div>;

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1>{t('bankAccounts.title', 'Bank Accounts')}</h1>
          <p className="subtitle">{t('bankAccounts.subtitle', 'Manage project bank accounts and balances.')}</p>
        </div>
        {hasPermission(user, 'bankAccounts.create') && (
          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="btn btn-primary" onClick={() => {
            resetForm(); setIsModalOpen(true);
          }}>
            <Plus size={18} /> {t('bankAccounts.new', 'New Bank Account')}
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
                  <th>{t('bankAccounts.name', 'Account Name')}</th>
                  <th>{t('bankAccounts.bank', 'Bank details')}</th>
                  <th>{t('bankAccounts.balance', 'Current Balance')}</th>
                  <th>{t('bankAccounts.linked', 'Linked Projects')}</th>
                  <th style={{ textAlign: 'right' }}></th>
                </tr>
              </thead>
              <tbody>
                {bankAccounts.length === 0 ? (
                  <tr><td colSpan="5" style={{ textAlign: 'center', padding: '32px' }}>{t('bankAccounts.no_data', 'No bank accounts found.')}</td></tr>
                ) : bankAccounts.map(acc => (
                  <tr key={acc._id}>
                    <td style={{ fontWeight: 600 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Landmark size={16} color="var(--accent-primary)" />
                        {acc.nom}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '0.85rem' }}>
                        <span style={{ fontWeight: 500 }}>{acc.banque}</span>
                        <span style={{ color: 'var(--text-secondary)' }}>RIB: {acc.rib}</span>
                      </div>
                    </td>
                    <td style={{ fontWeight: 600, color: acc.solde_actuel < 0 ? 'var(--danger)' : 'inherit' }}>
                      {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: acc.devise || 'MAD' }).format(acc.solde_actuel)}
                    </td>
                    <td>
                       <div 
                         className={`status badge badge-active`} 
                         style={{ fontSize: '0.75rem', cursor: 'pointer', display: 'inline-block' }}
                         onClick={() => setExpandedAccId(expandedAccId === acc._id ? null : acc._id)}
                       >
                         {projects.filter(p => (p.bankAccount?._id || p.bankAccount)?.toString() === acc._id?.toString()).length} {t('common.projects', 'Projects')}
                       </div>
                       {expandedAccId === acc._id && (
                         <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px', minWidth: '200px' }}>
                           {projects.filter(p => (p.bankAccount?._id || p.bankAccount)?.toString() === acc._id?.toString()).map(p => (
                             <div 
                               key={p._id} 
                               style={{ 
                                 padding: '10px 12px', 
                                 backgroundColor: 'rgba(255, 255, 255, 0.03)', 
                                 border: '1px solid var(--border-color)', 
                                 borderRadius: '8px', 
                                 cursor: 'pointer',
                                 display: 'flex',
                                 flexDirection: 'column',
                                 gap: '6px',
                                 transition: 'all 0.2s ease',
                               }}
                               onClick={() => navigate(`/projects/${p._id}`)}
                               onMouseOver={(e) => {
                                 e.currentTarget.style.transform = 'translateY(-2px)';
                                 e.currentTarget.style.borderColor = 'var(--accent-primary)';
                               }}
                               onMouseOut={(e) => {
                                 e.currentTarget.style.transform = 'none';
                                 e.currentTarget.style.borderColor = 'var(--border-color)';
                               }}
                             >
                               <span style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-main)', lineHeight: '1.2' }}>{p.nom}</span>
                               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                 <span className={`badge ${p.statut === 'en cours' ? 'active' : p.statut === 'clôturé' ? 'inactive' : ''}`} style={{ fontSize: '0.65rem', padding: '2px 6px' }}>
                                   {p.statut}
                                 </span>
                                 <span style={{ fontSize: '0.75rem', fontWeight: '500', color: 'var(--text-secondary)' }}>
                                   {new Intl.NumberFormat('fr-FR').format(p.budget_conventionne || 0)} {p.devise || 'MAD'}
                                 </span>
                               </div>
                             </div>
                           ))}
                         </div>
                       )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        {(hasPermission(user, 'bankAccounts.update') || hasPermission(user, 'bankAccounts.delete')) && (
                          <>
                            {hasPermission(user, 'bankAccounts.update') && (
                              <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn" title={t('common.edit')} onClick={() => handleEdit(acc)}>
                                <Edit size={18} />
                              </motion.button>
                            )}
                            {hasPermission(user, 'bankAccounts.delete') && (
                              <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn danger" title={t('common.delete')} onClick={() => handleDelete(acc._id)}>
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
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
            {bankAccounts.length === 0 ? (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', background: 'var(--bg-secondary)', borderRadius: '12px', color: 'var(--text-secondary)' }}>
                {t('bankAccounts.no_data', 'No bank accounts found.')}
              </div>
            ) : bankAccounts.map(acc => (
              <div key={acc._id} className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', transition: 'transform 0.2s, box-shadow 0.2s' }} onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 10px 25px -5px rgba(0, 0, 0, 0.1)'; }} onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--accent-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Landmark size={24} color="var(--accent-primary)" />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>{acc.nom}</h3>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{acc.banque}</div>
                  </div>
                </div>

                <div style={{ background: 'var(--bg-secondary)', padding: '12px', borderRadius: '8px', fontSize: '0.85rem' }}>
                  <div style={{ marginBottom: '8px', display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>RIB:</span>
                    <span style={{ fontWeight: 500, letterSpacing: '0.5px' }}>{acc.rib}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{t('bankAccounts.balance', 'Balance')}:</span>
                    <span style={{ fontSize: '1rem', fontWeight: 700, color: acc.solde_actuel < 0 ? 'var(--danger)' : 'var(--success)' }}>
                      {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: acc.devise || 'MAD' }).format(acc.solde_actuel)}
                    </span>
                  </div>
                </div>

                <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
                  <div 
                    className={`status badge badge-active`} 
                    style={{ fontSize: '0.75rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '100%', marginBottom: '12px' }}
                    onClick={() => setExpandedAccId(expandedAccId === acc._id ? null : acc._id)}
                  >
                    {projects.filter(p => (p.bankAccount?._id || p.bankAccount)?.toString() === acc._id?.toString()).length} {t('bankAccounts.linked', 'Linked Projects')}
                  </div>
                  
                  {expandedAccId === acc._id && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
                      {projects.filter(p => (p.bankAccount?._id || p.bankAccount)?.toString() === acc._id?.toString()).map(p => (
                        <div 
                          key={p._id} 
                          style={{ padding: '10px 12px', backgroundColor: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-color)', borderRadius: '8px', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '6px' }}
                          onClick={() => navigate(`/projects/${p._id}`)}
                        >
                          <span style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-main)', lineHeight: '1.2' }}>{p.nom}</span>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span className={`badge ${p.statut === 'en cours' ? 'active' : p.statut === 'clôturé' ? 'inactive' : ''}`} style={{ fontSize: '0.65rem', padding: '2px 6px' }}>{p.statut}</span>
                            <span style={{ fontSize: '0.75rem', fontWeight: '500', color: 'var(--text-secondary)' }}>
                              {new Intl.NumberFormat('fr-FR').format(p.budget_conventionne || 0)} {p.devise || 'MAD'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                    {(hasPermission(user, 'bankAccounts.update') || hasPermission(user, 'bankAccounts.delete')) && (
                      <>
                        {hasPermission(user, 'bankAccounts.update') && (
                          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn" title={t('common.edit')} onClick={() => handleEdit(acc)}>
                            <Edit size={16} />
                          </motion.button>
                        )}
                        {hasPermission(user, 'bankAccounts.delete') && (
                          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn danger" title={t('common.delete')} onClick={() => handleDelete(acc._id)}>
                            <Trash2 size={16} />
                          </motion.button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      />

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? t('bankAccounts.edit', 'Edit Bank Account') : t('bankAccounts.new', 'New Bank Account')}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="input-group">
              <label>{t('bankAccounts.name', 'Account Name')} *</label>
              <input type="text" className="input-field" value={nom} onChange={e => setNom(e.target.value)} required />
            </div>
            <div className="input-group">
              <label>{t('bankAccounts.bank_name', 'Bank Name')} *</label>
              <input type="text" className="input-field" value={banque} onChange={e => setBanque(e.target.value)} required />
            </div>
          </div>

          <div className="input-group">
            <label>{t('bankAccounts.rib', 'RIB / Account Number')} *</label>
            <input type="text" className="input-field" value={rib} onChange={e => setRib(e.target.value)} required />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="input-group">
              <label>{t('bankAccounts.currency', 'Currency')} *</label>
              <select className="input-field" value={devise} onChange={e => setDevise(e.target.value)} required>
                <option value="MAD">MAD</option>
                <option value="EUR">EUR</option>
                <option value="USD">USD</option>
              </select>
            </div>
            <div className="input-group">
              <label>{t('bankAccounts.initial_balance', 'Initial Balance')} *</label>
              <input type="number" step="0.01" className="input-field" value={solde_initial} onChange={e => setSoldeInitial(e.target.value)} required />
            </div>
          </div>

          <div className="input-group">
            <label>{t('bankAccounts.notes', 'Notes')}</label>
            <textarea className="input-field" value={notes} onChange={e => setNotes(e.target.value)} rows="2"></textarea>
          </div>

          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '8px' }} disabled={createMutation.isPending || updateMutation.isPending}>
            {editingId ? t('common.save', 'Save') : t('common.create', 'Create')}
          </motion.button>
        </form>
      </Modal>
    </div>
  );
}
