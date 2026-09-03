import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/core/api/client';
import Modal from '@/shared/components/Modal';
import { Plus, Briefcase, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';

import { useAuth } from '@/modules/auth/context/AuthContext';
import { hasPermission } from '@/core/utils/permissions';
import { useBeneficiariesQuery } from '@/modules/beneficiaries/hooks/useBeneficiaryQueries';
import { useBankAccountsQuery } from '@/modules/bankAccounts/hooks/useBankAccountQueries';

export default function Projects() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State (création manuelle)
  const [nom, setNom] = useState('');
  const [description, setDescription] = useState('');
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');
  const [statut, setStatut] = useState('planifié');
  const [budgetConventionne, setBudgetConventionne] = useState('');
  const [devise, setDevise] = useState('MAD');
  const [beneficiaires, setBeneficiaires] = useState([]);
  const [bankAccount, setBankAccount] = useState('');

  const { data: beneficiariesRes } = useBeneficiariesQuery();
  const beneficiaries = beneficiariesRes || [];

  const { data: allBankAccounts = [] } = useBankAccountsQuery();

  const getStatusTranslation = (status) => {
    switch (status) {
      case 'planifié': return t('projects.status_planned');
      case 'en cours': return t('projects.status_in_progress');
      case 'clôturé': return t('projects.status_closed');
      case 'suspendu': return t('projects.status_suspended');
      default: return status;
    }
  };

  const [searchTerm, setSearchTerm] = useState('');

  const { data: projects = [], isLoading: loading } = useQuery({
    queryKey: ['projects', { search: searchTerm }],
    queryFn: async () => {
      const res = await api.get('/projects', { params: { search: searchTerm } });
      if (res.data.data && res.data.data.docs) {
        return res.data.data.docs;
      }
      return res.data.data || [];
    },
    placeholderData: keepPreviousData
  });

  const createMutation = useMutation({
    mutationFn: (payload) => api.post('/projects', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['logs'] });
      setIsModalOpen(false);
    }
  });

  const openCreateModal = () => {
    setNom('');
    setDescription('');
    setDateDebut('');
    setDateFin('');
    setStatut('planifié');
    setBudgetConventionne('');
    setDevise('MAD');
    setBeneficiaires([]);
    setBankAccount('');
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    createMutation.mutate({
      nom,
      bailleur: description || 'N/A',
      date_debut: dateDebut || null,
      date_fin: dateFin || null,
      statut,
      budget_conventionne: Number(budgetConventionne),
      devise,
      beneficiaires: beneficiaires.length > 0 ? beneficiaires : [],
      bankAccount: bankAccount || null
    });
  };

  if (loading && !projects.length && !searchTerm) return <div>{t('common.loading')}</div>;

  return (
    <>
      <div className="animate-fade-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
          <div>
            <h1>{t('projects.title')}</h1>
            <p className="subtitle">{t('projects.subtitle')}</p>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            {/* ── Bouton Nouveau Projet ── */}
            {hasPermission(user, 'projects.create') && (
              <button className="btn btn-primary" onClick={openCreateModal}>
                <Plus size={18} /> {t('projects.new_project')}
              </button>
            )}
          </div>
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
                <th>{t('projects.name')}</th>
                <th>{t('projects.description')}</th>
                <th>{t('projects.timeline')}</th>
                <th>{t('finance.available')}</th>
                <th>{t('projects.status')}</th>
              </tr>
            </thead>
            <tbody>
              {projects.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '32px' }}>
                    {t('projects.no_projects')}
                  </td>
                </tr>
              ) : projects.map(proj => (
                <tr
                  key={proj._id}
                  onClick={() => navigate(`/projects/${proj._id}`)}
                  style={{ cursor: 'pointer' }}
                  className="hover-row"
                >
                  <td style={{ fontWeight: 600 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Briefcase size={16} color="var(--accent-primary)" />
                      {proj.nom}
                    </div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{proj.bailleur || '-'}</td>
                  <td style={{ fontSize: '0.85rem' }}>
                    {new Date(proj.date_debut || proj.createdAt).toLocaleDateString()} -{' '}
                    {proj.date_fin ? new Date(proj.date_fin).toLocaleDateString() : t('projects.ongoing')}
                  </td>
                  <td style={{ fontWeight: 'bold', color: (proj.soldeRestant || 0) >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                    {proj.soldeRestant ? proj.soldeRestant.toLocaleString() : '0'} {proj.devise || 'MAD'}
                  </td>
                  <td>
                    <span className={`badge ${proj.statut === 'en cours' ? 'active' : (proj.statut === 'clôturé' ? 'inactive' : '')}`}>
                      {getStatusTranslation(proj.statut)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Modal: Création Manuelle ── */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={t('projects.new_project')}
      >
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>{t('projects.name')} *</label>
            <input type="text" className="input-field" value={nom} onChange={e => setNom(e.target.value)} required />
          </div>
          <div className="input-group">
            <label>{t('projects.description')}</label>
            <textarea className="input-field" value={description} onChange={e => setDescription(e.target.value)} rows="3"></textarea>
          </div>
          <div className="input-group">
            <label>{t('projects.budget_conventionne', 'Budget Conventionné')} *</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="number" min="0" className="input-field" style={{ flex: 1 }}
                value={budgetConventionne} onChange={e => setBudgetConventionne(e.target.value)} required
              />
              <select className="input-field" style={{ width: '100px' }} value={devise} onChange={e => setDevise(e.target.value)} required>
                <option value="MAD">MAD (درهم)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="input-group">
              <label>{t('projects.funders', 'beneficiaries')}</label>
              <div
                className="input-field"
                style={{
                  height: '120px',
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  padding: '8px 12px',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)'
                }}
              >
                {beneficiaries.map(ben => (
                  <label key={ben._id} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                    <input
                      type="checkbox"
                      checked={beneficiaires.includes(ben._id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setBeneficiaires([...beneficiaires, ben._id]);
                        } else {
                          setBeneficiaires(beneficiaires.filter(id => id !== ben._id));
                        }
                      }}
                      style={{ margin: 0, cursor: 'pointer' }}
                    />
                    {ben.nom} ({ben.type})
                  </label>
                ))}
              </div>
            </div>
            <div className="input-group">
              <label>{t('projects.bankAccounts', 'Comptes Bancaires')}</label>
              <select
                className="input-field"
                value={bankAccount}
                onChange={e => setBankAccount(e.target.value)}
              >
                <option value="">{t('common.select', 'Select...')}</option>
                {allBankAccounts.map(acc => (
                  <option key={acc._id} value={acc._id}>{acc.nom} - {acc.banque}</option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="input-group">
              <label>{t('projects.start_date', 'Start Date')} *</label>
              <input type="date" className="input-field" value={dateDebut} onChange={e => setDateDebut(e.target.value)} required />
            </div>
            <div className="input-group">
              <label>{t('projects.end_date', 'End Date')}</label>
              <input type="date" className="input-field" value={dateFin} onChange={e => setDateFin(e.target.value)} />
            </div>
          </div>
          <div className="input-group">
            <label>{t('projects.status')} *</label>
            <select className="input-field" value={statut} onChange={e => setStatut(e.target.value)} required>
              <option value="planifié">{t('projects.status_planned')}</option>
              <option value="en cours">{t('projects.status_in_progress')}</option>
              <option value="clôturé">{t('projects.status_closed')}</option>
              <option value="suspendu">{t('projects.status_suspended')}</option>
            </select>
          </div>
          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '16px' }}
            disabled={createMutation.isPending}
          >
            {createMutation.isPending ? t('common.loading') : t('common.create')}
          </button>
        </form>
      </Modal>
    </>
  );
}
