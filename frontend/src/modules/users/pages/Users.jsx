import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Users as UsersIcon, UserPlus, Edit, Trash2, Ban, CheckCircle, Shield, Crown, ShieldCheck, User as UserIcon } from 'lucide-react';
import api from '@/core/api/client';
import Modal from '@/shared/components/Modal';
import DataTable from '@/shared/components/DataTable';
import { PERMISSION_GROUPS } from '@/core/utils/permissions';
import { useAuth } from '@/modules/auth/context/AuthContext';
import { toast } from 'sonner';

export default function Users() {
  const { t } = useTranslation();
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('admin');
  const [status, setStatus] = useState('active');
  const [description, setDescription] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState([]);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/users');
      setUsers(res.data.data);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const openCreateModal = () => {
    setFullName('');
    setEmail('');
    setPassword('');
    setPhone('');
    setRole('admin');
    setStatus('active');
    setDescription('');
    setSelectedPermissions([]);
    setEditingId(null);
    setIsModalOpen(true);
  };

  const handleEdit = (u) => {
    setFullName(u.fullName);
    setEmail(u.email);
    setPassword('');
    setPhone(u.phone || '');
    setRole(u.role || 'admin');
    setStatus(u.status || 'active');
    setDescription(u.description || '');
    setSelectedPermissions(Array.isArray(u.permissions) ? u.permissions : []);
    setEditingId(u._id);
    setIsModalOpen(true);
  };

  const handleTogglePermission = (permKey) => {
    if (selectedPermissions.includes(permKey)) {
      setSelectedPermissions(selectedPermissions.filter(p => p !== permKey));
    } else {
      setSelectedPermissions([...selectedPermissions, permKey]);
    }
  };

  const handleSelectAllGroup = (groupPermissions) => {
    const keys = groupPermissions.map(p => p.key);
    const allSelected = keys.every(k => selectedPermissions.includes(k));
    if (allSelected) {
      setSelectedPermissions(selectedPermissions.filter(k => !keys.includes(k)));
    } else {
      const newPerms = new Set([...selectedPermissions, ...keys]);
      setSelectedPermissions(Array.from(newPerms));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      fullName,
      email,
      phone,
      role,
      status,
      description,
      permissions: role === 'owner' ? [] : selectedPermissions
    };

    if (password && password.trim().length > 0) {
      payload.password = password;
    }

    try {
      if (editingId) {
        await api.put(`/users/${editingId}`, payload);
      } else {
        await api.post('/users', payload);
      }
      setIsModalOpen(false);
      fetchUsers();
    } catch (err) {
      const msg = err?.response?.data?.error?.message || err?.response?.data?.message || err.message;
      toast.error(msg);
    }
  };

  const handleToggleStatus = async (id) => {
    try {
      await api.put(`/users/${id}/status`);
      fetchUsers();
    } catch (err) {
      const msg = err?.response?.data?.error?.message || err?.response?.data?.message || err.message;
      toast.error(msg);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('users.delete_confirm', 'Are you sure you want to delete this user?'))) return;
    try {
      await api.delete(`/users/${id}`);
      fetchUsers();
    } catch (err) {
      const msg = err?.response?.data?.error?.message || err?.response?.data?.message || err.message;
      toast.error(msg);
    }
  };

  const columns = [
    {
      header: t('users.full_name', 'Full Name'),
      accessor: 'fullName',
      render: row => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.fullName}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{row.email}</div>
        </div>
      )
    },
    {
      header: t('users.role', 'Role'),
      accessor: 'role',
      render: row => {
        if (row.role === 'owner') {
          return (
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: '20px',
              fontSize: '0.75rem',
              fontWeight: 700,
              letterSpacing: '0.5px',
              background: 'rgba(245, 158, 11, 0.15)',
              color: '#f59e0b',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              boxShadow: '0 0 10px rgba(245, 158, 11, 0.1)'
            }}>
              <Crown size={14} color="#f59e0b" />
              OWNER
            </span>
          );
        }
        if (row.role === 'admin') {
          return (
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: '20px',
              fontSize: '0.75rem',
              fontWeight: 700,
              letterSpacing: '0.5px',
              background: 'rgba(59, 130, 246, 0.15)',
              color: '#3b82f6',
              border: '1px solid rgba(59, 130, 246, 0.3)',
              boxShadow: '0 0 10px rgba(59, 130, 246, 0.1)'
            }}>
              <ShieldCheck size={14} color="#3b82f6" />
              ADMIN
            </span>
          );
        }
        return (
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 10px',
            borderRadius: '20px',
            fontSize: '0.75rem',
            fontWeight: 600,
            letterSpacing: '0.5px',
            background: 'rgba(148, 163, 184, 0.15)',
            color: '#94a3b8',
            border: '1px solid rgba(148, 163, 184, 0.3)'
          }}>
            <UserIcon size={14} color="#94a3b8" />
            USER
          </span>
        );
      }
    },
    {
      header: t('users.job_description', 'Description'),
      accessor: 'description',
      render: row => <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{row.description || '-'}</span>
    },
    {
      header: t('users.status', 'Status'),
      accessor: 'status',
      render: row => {
        const isBlocked = row.status === 'blocked';
        return (
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 10px',
            borderRadius: '20px',
            fontSize: '0.75rem',
            fontWeight: 600,
            background: isBlocked ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
            color: isBlocked ? '#ef4444' : '#10b981',
            border: `1px solid ${isBlocked ? 'rgba(239, 68, 68, 0.3)' : 'rgba(16, 185, 129, 0.3)'}`
          }}>
            <span style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: isBlocked ? '#ef4444' : '#10b981',
              boxShadow: `0 0 8px ${isBlocked ? '#ef4444' : '#10b981'}`
            }}></span>
            {isBlocked ? t('users.status_blocked', 'Blocked') : t('users.status_active', 'Active')}
          </span>
        );
      }
    },
    {
      header: t('users.permissions', 'Permissions'),
      accessor: 'permissions',
      render: row => {
        if (row.role === 'owner') return <span style={{ color: '#10b981', fontWeight: 600, fontSize: '0.85rem' }}>{t('users.full_access', 'Full Access (Owner)')}</span>;
        const count = Array.isArray(row.permissions) ? row.permissions.length : 0;
        return (
          <span style={{ fontSize: '0.85rem', color: count > 0 ? '#3b82f6' : 'var(--text-secondary)', fontWeight: 500 }}>
            {count} {t('users.permissions_granted', 'permissions granted')}
          </span>
        );
      }
    },
    {
      header: '',
      accessor: 'actions',
      align: 'right',
      render: row => {
        const isSelf = currentUser?._id === row._id;
        const isBlocked = row.status === 'blocked';
        return (
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', alignItems: 'center' }}>
            <button
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                border: `1px solid ${isBlocked ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                background: isBlocked ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                color: isBlocked ? '#10b981' : '#ef4444',
                cursor: isSelf ? 'not-allowed' : 'pointer',
                opacity: isSelf ? 0.4 : 1,
                transition: 'all 0.2s ease'
              }}
              title={isBlocked ? t('users.unblock', 'Unblock User') : t('users.block', 'Block User')}
              onClick={() => handleToggleStatus(row._id)}
              disabled={isSelf}
            >
              {isBlocked ? <CheckCircle size={17} /> : <Ban size={17} />}
            </button>
            <button className="icon-btn" title={t('common.edit', 'Edit')} onClick={() => handleEdit(row)}>
              <Edit size={17} />
            </button>
            <button
              className="icon-btn danger"
              title={t('common.delete', 'Delete')}
              onClick={() => handleDelete(row._id)}
              disabled={isSelf}
              style={{ opacity: isSelf ? 0.4 : 1, cursor: isSelf ? 'not-allowed' : 'pointer' }}
            >
              <Trash2 size={17} />
            </button>
          </div>
        );
      }
    }
  ];

  if (loading) return <div>{t('common.loading')}</div>;

  return (
    <>
      <div className="animate-fade-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
          <div>
            <h1>{t('users.title', 'User Management')}</h1>
            <p className="subtitle">{t('users.subtitle', 'Manage user accounts, roles, and granular permissions.')}</p>
          </div>
          <button className="btn btn-primary" onClick={openCreateModal}>
            <UserPlus size={18} /> {t('users.new_user', 'New User')}
          </button>
        </div>

        <DataTable
          columns={columns}
          data={users}
          loading={loading}
          emptyText={t('users.no_users', 'No users found.')}
        />
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? t('users.edit_user', 'Edit User') : t('users.new_user', 'New User')}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '75vh', overflowY: 'auto', paddingRight: '8px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="input-group">
              <label>{t('users.full_name', 'Full Name')} *</label>
              <input type="text" className="input-field" value={fullName} onChange={e => setFullName(e.target.value)} required />
            </div>
            <div className="input-group">
              <label>{t('users.email', 'Email Address')} *</label>
              <input type="email" className="input-field" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="input-group">
              <label>{t('users.password', 'Password')} {editingId ? t('users.password_leave_blank', '(Leave blank to keep current)') : '*'}</label>
              <input type="password" className="input-field" value={password} onChange={e => setPassword(e.target.value)} required={!editingId} />
            </div>
            <div className="input-group">
              <label>{t('users.phone', 'Phone Number')}</label>
              <input type="text" className="input-field" value={phone} onChange={e => setPhone(e.target.value)} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="input-group">
              <label>{t('users.role', 'User Role')} *</label>
              <select className="input-field" value={role} onChange={e => setRole(e.target.value)}>
                <option value="admin">{t('users.role_admin', 'Admin')}</option>
                <option value="owner">{t('users.role_owner', 'Owner (Full Control)')}</option>
                <option value="user">{t('users.role_user', 'Standard User')}</option>
              </select>
            </div>
            <div className="input-group">
              <label>{t('users.status', 'Account Status')} *</label>
              <select className="input-field" value={status} onChange={e => setStatus(e.target.value)}>
                <option value="active">{t('users.status_active', 'Active')}</option>
                <option value="blocked">{t('users.status_blocked', 'Blocked')}</option>
              </select>
            </div>
          </div>

          <div className="input-group">
            <label>{t('users.job_description', 'Job Title / Description')}</label>
            <input type="text" className="input-field" placeholder="e.g. Finance Officer, Project Manager..." value={description} onChange={e => setDescription(e.target.value)} />
          </div>

          {role !== 'owner' && (
            <div style={{ marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '8px', color: 'var(--text-primary)' }}>{t('users.granted_permissions', 'Granted Action Permissions')}</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                {t('users.permissions_help', 'Unchecked actions will be read-only for this user.')}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {PERMISSION_GROUPS.map(group => {
                  const keys = group.permissions.map(p => p.key);
                  const allSelected = keys.every(k => selectedPermissions.includes(k));
                  return (
                    <div key={group.category} className="glass-panel" style={{ padding: '16px', background: 'rgba(255,255,255,0.03)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <h4 style={{ margin: 0, fontSize: '0.95rem', color: 'var(--accent-primary)', textTransform: 'capitalize' }}>
                          {t(group.titleKey, group.category)}
                        </h4>
                        <button
                          type="button"
                          className="btn"
                          style={{ padding: '2px 8px', fontSize: '0.75rem', background: 'rgba(255,255,255,0.1)' }}
                          onClick={() => handleSelectAllGroup(group.permissions)}
                        >
                          {allSelected ? t('users.deselect_all', 'Deselect All') : t('users.select_all', 'Select All')}
                        </button>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '10px' }}>
                        {group.permissions.map(perm => (
                          <label key={perm.key} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                            <input
                              type="checkbox"
                              checked={selectedPermissions.includes(perm.key)}
                              onChange={() => handleTogglePermission(perm.key)}
                              style={{ width: '16px', height: '16px', accentColor: 'var(--accent-primary)', cursor: 'pointer' }}
                            />
                            {t(perm.labelKey, perm.key)}
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '24px' }}>
            {t('common.save', 'Save User')}
          </button>
        </form>
      </Modal>
    </>
  );
}
