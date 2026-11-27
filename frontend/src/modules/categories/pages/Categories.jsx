import { motion } from 'framer-motion';
import React, { useEffect, useState } from 'react';
import api from '@/core/api/client';
import Modal from '@/shared/components/Modal';
import DataLayout from '@/shared/components/DataLayout';
import { Plus, Tags, Edit, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useAuth } from '@/modules/auth/context/AuthContext';
import { hasPermission } from '@/core/utils/permissions';

export default function Categories() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredCategories = categories.filter(c => 
    c.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState(null);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/categories');
      setCategories(res.data.data);
      setLoading(false);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/categories/${editingId}`, { name, description });
      } else {
        await api.post('/categories', { name, description });
      }
      setIsModalOpen(false);
      setName(''); setDescription(''); setEditingId(null);
      fetchCategories();
    } catch (err) {
      const msg = err?.response?.data?.error?.message || err?.response?.data?.message || err.message;
      toast.error(msg);
    }
  };

  const handleEdit = (cat) => {
    setName(cat.name);
    setDescription(cat.description || '');
    setEditingId(cat._id);
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('categories.delete_confirm'))) return;
    try {
      await api.delete(`/categories/${id}`);
      fetchCategories();
    } catch (err) {
      const msg = err?.response?.data?.error?.message || err?.response?.data?.message || err.message;
      toast.error(msg);
    }
  };

  if (loading) return <div>{t('common.loading')}</div>;

  return (
    <div className="animate-fade-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h1>{t('categories.title')}</h1>
            <p className="subtitle">{t('categories.subtitle')}</p>
          </div>
          {hasPermission(user, 'categories.create') && (
            <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="btn btn-primary" onClick={() => {
              setName(''); setDescription(''); setEditingId(null); setIsModalOpen(true);
            }}>
              <Plus size={18} /> {t('categories.new_category')}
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
                    <th>{t('categories.name')}</th>
                    <th>{t('categories.description')}</th>
                    <th>{t('categories.created_by')}</th>
                    <th style={{ textAlign: 'right' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCategories.length === 0 ? (
                    <tr><td colSpan="4" style={{ textAlign: 'center', padding: '32px' }}>{t('categories.no_categories')}</td></tr>
                  ) : filteredCategories.map(cat => (
                    <tr key={cat._id}>
                      <td style={{ fontWeight: 600 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Tags size={16} color="var(--accent-primary)" />
                          {cat.name}
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>{cat.description || '-'}</td>
                      <td>{cat.createdBy?.fullName || 'N/A'}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                          {hasPermission(user, 'categories.update') && (
                            <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn" title={t('categories.edit')} onClick={() => handleEdit(cat)}>
                              <Edit size={18} />
                            </motion.button>
                          )}
                          {hasPermission(user, 'categories.delete') && (
                            <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn danger" title={t('categories.delete')} onClick={() => handleDelete(cat._id)}>
                              <Trash2 size={18} />
                            </motion.button>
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
              {filteredCategories.length === 0 ? (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', background: 'var(--bg-secondary)', borderRadius: '12px', color: 'var(--text-secondary)' }}>
                  {t('categories.no_categories')}
                </div>
              ) : filteredCategories.map(cat => (
                <div key={cat._id} className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', transition: 'transform 0.2s, box-shadow 0.2s' }} onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = '0 10px 25px -5px rgba(0, 0, 0, 0.1)'; }} onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'var(--accent-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Tags size={22} color="var(--accent-primary)" />
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>{cat.name}</h3>
                    </div>
                  </div>

                  <div style={{ background: 'var(--bg-secondary)', padding: '12px', borderRadius: '8px', fontSize: '0.85rem', color: 'var(--text-secondary)', flex: 1 }}>
                    {cat.description || '-'}
                  </div>

                  <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      {cat.createdBy?.fullName || 'N/A'}
                    </div>
                    
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {hasPermission(user, 'categories.update') && (
                        <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn" title={t('categories.edit')} onClick={() => handleEdit(cat)}>
                          <Edit size={16} />
                        </motion.button>
                      )}
                      {hasPermission(user, 'categories.delete') && (
                        <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn danger" title={t('categories.delete')} onClick={() => handleDelete(cat._id)}>
                          <Trash2 size={16} />
                        </motion.button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        />

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? t('categories.edit') : t('categories.new_category')}>
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>{t('categories.name')} *</label>
            <input type="text" className="input-field" value={name} onChange={e => setName(e.target.value)} required />
          </div>
          <div className="input-group">
            <label>{t('categories.description')}</label>
            <textarea className="input-field" value={description} onChange={e => setDescription(e.target.value)} rows="3"></textarea>
          </div>
          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }}>
            {t('categories.create')}
          </motion.button>
        </form>
      </Modal>
    </div>
  );
}
