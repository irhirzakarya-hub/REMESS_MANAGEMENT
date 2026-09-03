import React, { useEffect, useState } from 'react';
import Modal from '@/shared/components/Modal';
import { Plus, FileText, Edit, Trash2, List, ArrowRightLeft, History, AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import useSettingsStore from '@/core/store/useSettingsStore';
import DataTable from '@/shared/components/DataTable';
import BudgetTransferModal from '@/modules/finance/components/budget/BudgetTransferModal';
import BudgetAlertsBanner from '@/modules/finance/components/budget/BudgetAlertsBanner';

// Queries
import { useProjectsQuery } from '@/modules/projects/hooks/useProjectsQuery';
import { useCategoriesQuery } from '@/modules/categories/hooks/useCategoryQueries';
import {
  useBudgetLinesQuery,
  useCreateBudgetLineMutation,
  useUpdateBudgetLineMutation,
  useDeleteBudgetLineMutation,
  useBudgetTransfersQuery
} from '@/modules/finance/hooks/useFinanceQueries';

import { useAuth } from '@/modules/auth/context/AuthContext';
import { hasPermission } from '@/core/utils/permissions';

export default function BudgetLines() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { settings } = useSettingsStore();
  const alertThreshold = settings?.budgetAlertThreshold || 80;

  // Local UI State
  const [selectedProjectId, setSelectedProjectId] = useState(localStorage.getItem('lastSelectedProjectId') || '');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Form State
  const [code, setCode] = useState('');
  const [intitule, setIntitule] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [budgetPrevu, setBudgetPrevu] = useState('');

  // Queries
  const { data: projects = [], isLoading: loadingProjects } = useProjectsQuery();
  const { data: categories = [] } = useCategoriesQuery();
  const { data: budgetLines = [], isLoading: loadingBudgetLines } = useBudgetLinesQuery(selectedProjectId);
  const { data: budgetTransfers = [] } = useBudgetTransfersQuery(selectedProjectId);

  // Mutations
  const createMutation = useCreateBudgetLineMutation();
  const updateMutation = useUpdateBudgetLineMutation();
  const deleteMutation = useDeleteBudgetLineMutation();

  const selectedProject = projects.find(p => p._id === selectedProjectId);
  const currency = selectedProject?.devise || 'MAD';

  const sortedBudgetLines = React.useMemo(() => {
    if (!budgetLines.length) return [];
    
    const parents = budgetLines.filter(bl => !bl.parentId).sort((a, b) => a.code.localeCompare(b.code, undefined, {numeric: true}));
    const childrenByParent = {};
    budgetLines.filter(bl => bl.parentId).forEach(bl => {
      if (!childrenByParent[bl.parentId]) childrenByParent[bl.parentId] = [];
      childrenByParent[bl.parentId].push(bl);
    });
    
    const sorted = [];
    parents.forEach(p => {
      sorted.push({ ...p, isChild: false });
      if (childrenByParent[p._id]) {
        childrenByParent[p._id].sort((a, b) => a.code.localeCompare(b.code, undefined, {numeric: true})).forEach(c => {
          sorted.push({ ...c, isChild: true });
        });
      }
    });
    
    // Fallback for any items not caught (e.g. legacy items without parents but not in main)
    const processedIds = new Set(sorted.map(s => s._id));
    const remaining = budgetLines.filter(bl => !processedIds.has(bl._id));
    sorted.push(...remaining);
    
    return sorted;
  }, [budgetLines]);

  useEffect(() => {
    if (projects.length > 0 && !selectedProjectId) {
      setSelectedProjectId(projects[0]._id);
    }
  }, [projects, selectedProjectId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      projectId: selectedProjectId,
      code,
      intitule,
      budget_prevu: Number(budgetPrevu) || 0,
      unite: '',
      nbre_unites: null,
      valeur_unitaire: null
    };
    
    if (categoryId) {
      payload.categoryId = categoryId;
    }

    if (editingId) {
      updateMutation.mutate(
        { id: editingId, data: payload },
        { onSuccess: () => closeForm() }
      );
    } else {
      createMutation.mutate(payload, { onSuccess: () => closeForm() });
    }
  };

  const closeForm = () => {
    setIsModalOpen(false);
    setCode(''); setIntitule(''); setCategoryId(''); setBudgetPrevu(''); setEditingId(null);
  };

  const handleEdit = (line) => {
    setCode(line.code);
    setIntitule(line.intitule);
    setCategoryId(line.categoryId?._id || line.categoryId || '');
    setBudgetPrevu(line.budget_prevu || '');
    setEditingId(line._id);
    setIsModalOpen(true);
  };

  const handleDelete = (id) => {
    if (!window.confirm(t('budget_lines.delete_confirm'))) return;
    deleteMutation.mutate({ id, projectId: selectedProjectId });
  };

  const columns = [
    { header: t('budget_lines.code'), accessor: 'code', render: row => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <span style={{ fontWeight: 600 }}>{row.code}</span>
        {(row.taux_consomme || 0) >= 100 && (
          <span title="Budget dépassé !" style={{ color: '#ef4444', display: 'flex' }}>
            <AlertTriangle size={13} />
          </span>
        )}
        {(row.taux_consomme || 0) >= alertThreshold && (row.taux_consomme || 0) < 100 && (
          <span title={`Attention: ${row.taux_consomme}% consommé`} style={{ color: '#f59e0b', display: 'flex' }}>
            <AlertTriangle size={13} />
          </span>
        )}
      </div>
    ) },
    {
      header: t('budget_lines.description'),
      accessor: 'intitule',
      render: row => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingLeft: row.isChild ? '24px' : '0px' }}>
          {row.isChild && <span style={{ color: 'var(--text-secondary)' }}>↳</span>}
          <FileText size={16} color="var(--accent-primary)" />
          {row.intitule}
        </div>
      )
    },
    { header: t('budget_lines.category'), accessor: 'category', render: row => <span style={{ color: 'var(--text-secondary)' }}>{row.categoryId?.name || 'N/A'}</span> },
    { header: 'Budget Prévu (Contrat)', accessor: 'budget_prevu', render: row => <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{(row.budget_prevu || 0).toLocaleString()} {currency}</span> },
    { header: 'Budget Reçu (Tranches)', accessor: 'budget_recu', render: row => <span style={{ fontWeight: 600, color: 'var(--accent-primary)' }}>{(row.budget_recu || row.recettes_reelles || 0).toLocaleString()} {currency}</span> },
    { header: 'Dépenses Supportées', accessor: 'spent', render: row => <span style={{ color: 'var(--danger)', fontWeight: 600 }}>{(row.depenses_reelles || 0).toLocaleString()} {currency}</span> },
    { header: 'Solde Disponibilité', accessor: 'available', render: row => <span style={{ color: (row.solde_disponible || 0) >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>{(row.solde_disponible || 0).toLocaleString()} {currency}</span> },
    {
      header: '% Exéc. / Contrat',
      accessor: 'execution_contrat',
      render: row => {
        if (row.taux_exec_contrat === null || row.taux_exec_contrat === undefined) {
          return <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>N/A (0 DH)</span>;
        }
        const val = row.taux_exec_contrat;
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: '90px' }}>
            <div style={{ flex: 1, background: 'rgba(255,255,255,0.1)', height: '6px', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{
                width: `${Math.min(val, 100)}%`,
                background: val >= 100 ? 'var(--danger)' : val >= alertThreshold ? 'var(--warning)' : 'var(--success)',
                height: '100%'
              }}></div>
            </div>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: val >= 100 ? 'var(--danger)' : 'var(--text-main)' }}>{val}%</span>
          </div>
        );
      }
    },
    {
      header: '% Exéc. / Reçu',
      accessor: 'execution_recu',
      render: row => {
        if (row.taux_exec_recu === null || row.taux_exec_recu === undefined) {
          return <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>N/A (0 DH)</span>;
        }
        const val = row.taux_exec_recu;
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: '90px' }}>
            <div style={{ flex: 1, background: 'rgba(255,255,255,0.1)', height: '6px', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{
                width: `${Math.min(val, 100)}%`,
                background: val >= 100 ? 'var(--danger)' : val >= alertThreshold ? 'var(--warning)' : 'var(--accent-primary)',
                height: '100%'
              }}></div>
            </div>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: val >= 100 ? 'var(--danger)' : 'var(--accent-primary)' }}>{val}%</span>
          </div>
        );
      }
    },
    {
      header: '',
      accessor: 'actions',
      align: 'right',
      render: row => (
        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
          <button className="icon-btn" title="Voir les opérations" onClick={() => navigate(`/operations?projectId=${selectedProjectId}&budgetLineId=${row._id}`)}>
            <List size={18} />
          </button>
          {hasPermission(user, 'finance.manage') && (
            <>
              <button className="icon-btn text-warning" title={t('common.edit')} onClick={() => handleEdit(row)}>
                <Edit size={16} />
              </button>
              <button className="icon-btn text-danger" title={t('common.delete')} onClick={() => handleDelete(row._id)}>
                <Trash2 size={16} />
              </button>
            </>
          )}
        </div>
      )
    }
  ];

  if (loadingProjects) return <div>{t('common.loading')}</div>;

  return (
    <>
      <div className="animate-fade-in">
        {/* ── Alertes Budgétaires ── */}
        <BudgetAlertsBanner
          projectId={selectedProjectId}
          threshold={alertThreshold}
          currency={currency}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginBottom: '32px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <h1>{t('budget_lines.title')}</h1>
              <p className="subtitle">{t('budget_lines.subtitle')}</p>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {hasPermission(user, 'budget.update') && (
                <button
                  className="btn btn-secondary"
                  style={{ padding: '8px 12px', fontSize: '0.85rem', display: 'flex', gap: '6px', alignItems: 'center', background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6', border: '1px solid rgba(59, 130, 246, 0.3)' }}
                  onClick={() => setIsTransferModalOpen(true)}
                  disabled={!selectedProjectId || budgetLines.length < 2}
                >
                  <ArrowRightLeft size={16} /> {t('budget.transfer_btn', 'Virement de Budget')}
                </button>
              )}
              <button
                className="btn btn-secondary"
                style={{ padding: '8px 12px', fontSize: '0.85rem', display: 'flex', gap: '6px', alignItems: 'center' }}
                onClick={() => setIsHistoryModalOpen(true)}
                disabled={!selectedProjectId}
              >
                <History size={16} /> {t('budget.history_btn', 'Historique')}
              </button>
              {hasPermission(user, 'budget.create') && (
                <button className="btn btn-primary" style={{ padding: '8px 12px', fontSize: '0.85rem' }} onClick={() => {
                  closeForm();
                  setIsModalOpen(true);
                }} disabled={!selectedProjectId}>
                  <Plus size={16} /> {t('budget_lines.add_line')}
                </button>
              )}
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '16px', display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              className="input-field"
              style={{ width: 'auto', marginBottom: 0, padding: '8px 12px', fontSize: '0.85rem' }}
              value={selectedProjectId}
              onChange={(e) => {
                setSelectedProjectId(e.target.value);
                localStorage.setItem('lastSelectedProjectId', e.target.value);
              }}
            >
              <option value="" disabled>{t('budget_lines.select_project')}</option>
              {projects.map(p => (
                <option key={p._id} value={p._id}>{p.nom}</option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ flex: 1, minWidth: '0', overflow: 'hidden' }}>
          <DataTable 
            columns={columns}
            data={sortedBudgetLines}
            keyField="_id"
            emptyMessage={t('budget.empty', 'Aucune ligne budgétaire pour ce projet.')}
          />
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={closeForm} title={editingId ? t('budget_lines.edit') : t('budget_lines.add_line')}>
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '16px' }}>
            <div className="input-group">
              <label>{t('budget_lines.code')} *</label>
              <input type="text" className="input-field" placeholder="e.g. 1.1" value={code} onChange={e => setCode(e.target.value)} required />
            </div>
            <div className="input-group">
              <label>{t('budget_lines.description')} *</label>
              <input type="text" className="input-field" value={intitule} onChange={e => setIntitule(e.target.value)} required />
            </div>
          </div>

          <div className="input-group">
            <label>Budget Prévu au contrat/avenant ({currency}) *</label>
            <input 
              type="number" 
              min="0" 
              className="input-field" 
              placeholder="e.g. 117000" 
              value={budgetPrevu} 
              onChange={e => setBudgetPrevu(e.target.value)} 
              required 
            />
          </div>

          <div className="input-group">
            <label>{t('budget_lines.category')} *</label>
            <select className="input-field" value={categoryId} onChange={e => setCategoryId(e.target.value)} required>
              <option value="" disabled>Select Category</option>
              {categories.map(c => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }} disabled={createMutation.isPending || updateMutation.isPending}>
            {createMutation.isPending || updateMutation.isPending ? 'Saving...' : t('budget_lines.save')}
          </button>
        </form>
      </Modal>

      {/* Budget Transfer Modal */}
      <BudgetTransferModal
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
        projectId={selectedProjectId}
        budgetLines={budgetLines}
      />

      {/* Transfer History Modal */}
      <Modal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        title={t('budget.history_title', 'Budget Transfers History')}
        maxWidth="900px"
      >
        <div style={{ maxHeight: '450px', overflowY: 'auto' }}>
          {budgetTransfers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
              {t('budget.no_transfers', 'No transfers recorded for this project.')}
            </div>
          ) : (
            <table className="table" style={{ fontSize: '0.85rem' }}>
              <thead>
                <tr>
                  <th>{t('budget.date', 'Date')}</th>
                  <th>{t('budget.source_line', 'From (Source)')}</th>
                  <th>{t('budget.destination_line', 'To (Destination)')}</th>
                  <th style={{ textAlign: 'right' }}>{t('budget.amount', 'Amount')}</th>
                  <th>{t('budget.reason', 'Reason / Motif')}</th>
                  <th>{t('budget.by', 'By')}</th>
                </tr>
              </thead>
              <tbody>
                {budgetTransfers.map(tr => (
                  <tr key={tr._id}>
                    <td>{new Date(tr.createdAt).toLocaleDateString()}</td>
                    <td style={{ color: '#ef4444', fontWeight: 500 }}>
                      {tr.sourceLineId?.code || 'N/A'} - {tr.sourceLineId?.intitule || ''}
                    </td>
                    <td style={{ color: '#10b981', fontWeight: 500 }}>
                      {tr.destinationLineId?.code || 'N/A'} - {tr.destinationLineId?.intitule || ''}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 600 }}>
                      {tr.amount?.toLocaleString()} {currency}
                      {tr.percentage ? ` (${tr.percentage}%)` : ''}
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontStyle: tr.reason ? 'normal' : 'italic' }}>
                      {tr.reason || '-'}
                    </td>
                    <td>{tr.createdBy?.fullName || 'N/A'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Modal>
    </>
  );
}
