import React, { useEffect, useState } from 'react';
import api from '@/core/api/client';
import Modal from '@/shared/components/Modal';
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1>{t('categories.title')}</h1>
          <p className="subtitle">{t('categories.subtitle')}</p>
        </div>
        {hasPermission(user, 'categories.create') && (
          <button className="btn btn-primary" onClick={() => {
            setName(''); setDescription(''); setEditingId(null); setIsModalOpen(true);
          }}>
            <Plus size={18} /> {t('categories.new_category')}
          </button>
        )}
      </div>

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
            {categories.length === 0 ? (
              <tr><td colSpan="4" style={{ textAlign: 'center', padding: '32px' }}>{t('categories.no_categories')}</td></tr>
            ) : categories.map(cat => (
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
                      <button className="icon-btn" title={t('categories.edit')} onClick={() => handleEdit(cat)}>
                        <Edit size={18} />
                      </button>
                    )}
                    {hasPermission(user, 'categories.delete') && (
                      <button className="icon-btn danger" title={t('categories.delete')} onClick={() => handleDelete(cat._id)}>
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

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
          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }}>
            {t('categories.create')}
          </button>
        </form>
      </Modal>
    </div>
  );
}
