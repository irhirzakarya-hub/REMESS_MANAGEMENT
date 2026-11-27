import { motion } from 'framer-motion';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Users as UsersIcon, UserPlus, Edit, Trash2, Ban, CheckCircle, Shield, Crown, ShieldCheck, User as UserIcon } from 'lucide-react';
import api from '@/core/api/client';
import Modal from '@/shared/components/Modal';
import DataTable from '@/shared/components/DataTable';
import DataLayout from '@/shared/components/DataLayout';
import AnimatedCard from '@/shared/components/AnimatedCard';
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
  const [searchTerm, setSearchTerm] = useState('');

  const filteredUsers = users.filter(u => 
    u.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('admin');
  const [status, setStatus] = useState('active');
  const [description, setDescription] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  
  const [availableProjects, setAvailableProjects] = useState([]);
  const [hasFullProjectAccess, setHasFullProjectAccess] = useState(true);
  const [allowedProjects, setAllowedProjects] = useState([]);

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
    api.get('/projects').then(res => setAvailableProjects(res.data.data?.docs || res.data.data || [])).catch(console.error);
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
    setHasFullProjectAccess(true);
    setAllowedProjects([]);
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
    setHasFullProjectAccess(u.hasFullProjectAccess !== undefined ? u.hasFullProjectAccess : true);
    setAllowedProjects(u.allowedProjects || []);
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
      permissions: role === 'owner' ? [] : selectedPermissions,
      hasFullProjectAccess: role === 'owner' ? true : hasFullProjectAccess,
      allowedProjects: role === 'owner' || hasFullProjectAccess ? [] : allowedProjects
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
            <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }}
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
            </motion.button>
            <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn" title={t('common.edit', 'Edit')} onClick={() => handleEdit(row)}>
              <Edit size={17} />
            </motion.button>
            <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }}
              className="icon-btn danger"
              title={t('common.delete', 'Delete')}
              onClick={() => handleDelete(row._id)}
              disabled={isSelf}
              style={{ opacity: isSelf ? 0.4 : 1, cursor: isSelf ? 'not-allowed' : 'pointer' }}
            >
              <Trash2 size={17} />
            </motion.button>
          </div>
        );
      }
    }
  ];

  if (loading) return <div>{t('common.loading')}</div>;

  return (
    <>
      <div className="animate-fade-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h1>{t('users.title', 'User Management')}</h1>
            <p className="subtitle">{t('users.subtitle', 'Manage user accounts, roles, and granular permissions.')}</p>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="btn btn-primary" onClick={openCreateModal}>
              <UserPlus size={18} /> {t('users.new_user', 'New User')}
            </motion.button>
          </div>
        </div>

        <DataLayout
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          renderTable={() => (
            <DataTable
              columns={columns}
              data={filteredUsers}
              loading={loading}
              emptyText={t('users.no_users', 'No users found.')}
            />
          )}
          renderGrid={() => (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
              {filteredUsers.length === 0 ? (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', background: 'var(--bg-secondary)', borderRadius: '12px', color: 'var(--text-secondary)' }}>
                  {t('users.no_users', 'No users found.')}
                </div>
              ) : filteredUsers.map((row, index) => {
                const isBlocked = row.status === 'blocked';
                const isSelf = currentUser?._id === row._id;
                
                let RoleBadge;
                if (row.role === 'owner') {
                  RoleBadge = <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.5px', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', border: '1px solid rgba(245, 158, 11, 0.3)' }}><Crown size={14} color="#f59e0b" /> OWNER</span>;
                } else if (row.role === 'admin') {
                  RoleBadge = <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.5px', background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6', border: '1px solid rgba(59, 130, 246, 0.3)' }}><ShieldCheck size={14} color="#3b82f6" /> ADMIN</span>;
                } else {
                  RoleBadge = <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.5px', background: 'rgba(148, 163, 184, 0.15)', color: '#94a3b8', border: '1px solid rgba(148, 163, 184, 0.3)' }}><UserIcon size={14} color="#94a3b8" /> USER</span>;
                }

                return (
                  <AnimatedCard key={row._id} delay={index * 0.05} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--accent-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)', fontWeight: 'bold', fontSize: '1.2rem' }}>
                          {row.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>{row.fullName}</h3>
                          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{row.email}</div>
                        </div>
                      </div>
                      {RoleBadge}
                    </div>

                    <div style={{ background: 'var(--bg-secondary)', padding: '12px', borderRadius: '8px', fontSize: '0.85rem' }}>
                      <div style={{ marginBottom: '8px' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>{t('users.job_description', 'Description')}: </span>
                        <span style={{ fontWeight: 500 }}>{row.description || '-'}</span>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-secondary)' }}>{t('users.permissions', 'Permissions')}: </span>
                        <span style={{ fontWeight: 500, color: row.role === 'owner' ? '#10b981' : (row.permissions?.length > 0 ? '#3b82f6' : 'var(--text-secondary)') }}>
                          {row.role === 'owner' ? t('users.full_access', 'Full Access') : `${row.permissions?.length || 0} ${t('users.permissions_granted', 'granted')}`}
                        </span>
                      </div>
                    </div>

                    <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 600, background: isBlocked ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)', color: isBlocked ? '#ef4444' : '#10b981', border: `1px solid ${isBlocked ? 'rgba(239, 68, 68, 0.3)' : 'rgba(16, 185, 129, 0.3)'}` }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: isBlocked ? '#ef4444' : '#10b981', boxShadow: `0 0 8px ${isBlocked ? '#ef4444' : '#10b981'}` }}></span>
                        {isBlocked ? t('users.status_blocked', 'Blocked') : t('users.status_active', 'Active')}
                      </span>

                      <div style={{ display: 'flex', gap: '8px' }}>
                        <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', border: `1px solid ${isBlocked ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`, background: isBlocked ? 'rgba(16, 185, 129, 0.12)' : 'rgba(239, 68, 68, 0.12)', color: isBlocked ? '#10b981' : '#ef4444', cursor: isSelf ? 'not-allowed' : 'pointer', opacity: isSelf ? 0.4 : 1, transition: 'all 0.2s ease' }} title={isBlocked ? t('users.unblock', 'Unblock') : t('users.block', 'Block')} onClick={() => handleToggleStatus(row._id)} disabled={isSelf}>
                          {isBlocked ? <CheckCircle size={16} /> : <Ban size={16} />}
                        </motion.button>
                        <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn" title={t('common.edit', 'Edit')} onClick={() => handleEdit(row)}>
                          <Edit size={16} />
                        </motion.button>
                        <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn danger" title={t('common.delete', 'Delete')} onClick={() => handleDelete(row._id)} disabled={isSelf} style={{ opacity: isSelf ? 0.4 : 1, cursor: isSelf ? 'not-allowed' : 'pointer' }}>
                          <Trash2 size={16} />
                        </motion.button>
                      </div>
                    </div>
                  </AnimatedCard>
                );
              })}
            </div>
          )}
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
                        <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }}
                          type="button"
                          className="btn"
                          style={{ padding: '2px 8px', fontSize: '0.75rem', background: 'rgba(255,255,255,0.1)' }}
                          onClick={() => handleSelectAllGroup(group.permissions)}
                        >
                          {allSelected ? t('users.deselect_all', 'Deselect All') : t('users.select_all', 'Select All')}
                        </motion.button>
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

              <div style={{ marginTop: '24px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '8px', color: 'var(--text-primary)' }}>Project Access</h3>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={hasFullProjectAccess} onChange={e => setHasFullProjectAccess(e.target.checked)} style={{ width: '16px', height: '16px', accentColor: 'var(--accent-primary)' }} />
                  {t('users.full_project_access', 'Has access to all projects')}
                </label>

                {!hasFullProjectAccess && (
                  <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '8px' }}>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                      {t('users.select_projects_help', 'Select the projects this user can access:')}
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '150px', overflowY: 'auto' }}>
                      {availableProjects.map(proj => (
                        <label key={proj._id} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.85rem' }}>
                          <input 
                            type="checkbox" 
                            checked={allowedProjects.includes(proj._id)}
                            onChange={(e) => {
                              if (e.target.checked) setAllowedProjects([...allowedProjects, proj._id]);
                              else setAllowedProjects(allowedProjects.filter(id => id !== proj._id));
                            }}
                            style={{ width: '16px', height: '16px', accentColor: 'var(--accent-primary)' }}
                          />
                          {proj.nom} {proj.numero_convention ? `(${proj.numero_convention})` : ''}
                        </label>
                      ))}
                      {availableProjects.length === 0 && <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>No projects available</span>}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '24px' }}>
            {t('common.save', 'Save User')}
          </motion.button>
        </form>
      </Modal>
    </>
  );
}
