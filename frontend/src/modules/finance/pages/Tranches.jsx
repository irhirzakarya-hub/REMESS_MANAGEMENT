import { motion } from 'framer-motion';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { Plus, Check, List, Trash2, Edit } from 'lucide-react';
import useAppStore from '@/core/store/useAppStore';
import { useAuth } from '@/modules/auth/context/AuthContext';
import { hasPermission } from '@/core/utils/permissions';
import { useProjectsQuery } from '@/modules/projects/hooks/useProjectsQuery';
import { 
  useTranchesQuery, 
  useCreateTrancheMutation, 
  useUpdateTrancheMutation, 
  useDeleteTrancheMutation,
  useAllocateTrancheMutation,
  useBudgetLinesQuery,
  useTrancheAllocationsQuery
} from '@/modules/finance/hooks/useFinanceQueries';
import Modal from '@/shared/components/Modal';
import { toast } from 'sonner';

export default function Tranches() {
  const { t } = useTranslation();
  const { selectedProjectId, setSelectedProjectId } = useAppStore();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const { data: projects = [], isLoading: loadingProjects } = useProjectsQuery();
  const { data: tranches = [], isLoading: loadingTranches } = useTranchesQuery(selectedProjectId);
  const { data: budgetLines = [] } = useBudgetLinesQuery(selectedProjectId);

  const createMutation = useCreateTrancheMutation();
  const updateMutation = useUpdateTrancheMutation();
  const deleteMutation = useDeleteTrancheMutation();
  const allocateMutation = useAllocateTrancheMutation();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAllocModalOpen, setIsAllocModalOpen] = useState(false);
  const [editingTranche, setEditingTranche] = useState(null);
  
  const [formData, setFormData] = useState({ libelle: '', montant_total: '', date_prevue: '' });
  const [allocations, setAllocations] = useState([]); // [{ ligneBudgetaireId, name, montant }]

  const { data: existingAllocations = [] } = useTrancheAllocationsQuery(isAllocModalOpen ? editingTranche?._id : null);

  React.useEffect(() => {
    if (isAllocModalOpen && existingAllocations) {
      setAllocations(budgetLines.map(bl => {
        const existing = existingAllocations.filter(ea => ea.ligneBudgetaireId?._id === bl._id || ea.ligneBudgetaireId === bl._id);
        const totalAllocatedToThisLine = existing.reduce((acc, curr) => acc + curr.montant, 0);
        return {
          ligneBudgetaireId: bl._id,
          name: bl.intitule,
          montant: '', // The user only wants to input NEW allocation
          previouslyAllocated: totalAllocatedToThisLine
        };
      }));
    }
  }, [isAllocModalOpen, existingAllocations, budgetLines]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingTranche) {
      updateMutation.mutate(
        { id: editingTranche._id, data: { ...formData, projectId: selectedProjectId }, projectId: selectedProjectId }, 
        { 
          onSuccess: () => { 
            setIsModalOpen(false); 
            setFormData({ libelle: '', montant_total: '', date_prevue: '' });
            setEditingTranche(null);
            toast.success(t('messages.tranche_updated', 'Tranche modifiée avec succès')); 
          },
          onError: () => toast.error(t('messages.error', 'Une erreur est survenue'))
        }
      );
    } else {
      createMutation.mutate(
        { ...formData, montant_total: Number(formData.montant_total), projectId: selectedProjectId }, 
        { 
          onSuccess: () => { 
            setIsModalOpen(false); 
            setFormData({ libelle: '', montant_total: '', date_prevue: '' });
            setEditingTranche(null);
            toast.success(t('messages.tranche_created', 'Tranche créée avec succès')); 
          },
          onError: () => toast.error(t('messages.error', 'Une erreur est survenue'))
        }
      );
    }
  };

  const handleReceive = (tranche) => {
    if (!window.confirm(t('finance.confirm_receive', 'Confirmer l\'encaissement de cette tranche ? Cela générera une opération en banque.'))) return;
    updateMutation.mutate(
      { id: tranche._id, data: { statut: 'ENCAISSEE', date_encaissement: new Date(), projectId: selectedProjectId }, projectId: selectedProjectId },
      { 
        onSuccess: () => toast.success(t('messages.tranche_received', 'Tranche encaissée avec succès')),
        onError: () => toast.error(t('messages.error', 'Une erreur est survenue'))
      }
    );
  };

  const handleDelete = (id) => {
    if (!window.confirm(t('common.confirm_delete', 'Voulez-vous vraiment supprimer cet élément ?'))) return;
    deleteMutation.mutate(
      { id, projectId: selectedProjectId },
      { 
        onSuccess: () => toast.success(t('messages.tranche_deleted', 'Tranche supprimée avec succès')),
        onError: () => toast.error(t('messages.error', 'Une erreur est survenue'))
      }
    );
  };

  const openAllocModal = (tranche) => {
    setEditingTranche(tranche);
    // Allocations will be populated by the useEffect above
    setIsAllocModalOpen(true);
  };

  const handleAllocateSubmit = (e) => {
    e.preventDefault();
    const allocsToSave = allocations.filter(a => a.montant > 0).map(a => ({ ligneBudgetaireId: a.ligneBudgetaireId, montant: Number(a.montant) }));
    allocateMutation.mutate(
      { trancheId: editingTranche._id, allocations: allocsToSave, projectId: selectedProjectId }, 
      { 
        onSuccess: () => { setIsAllocModalOpen(false); toast.success(t('messages.tranche_allocated', 'Allocations enregistrées avec succès')); },
        onError: (err) => {
          const msg = err?.response?.data?.message || err.message;
          toast.error(t('messages.error', 'Erreur') + ': ' + msg);
        }
      }
    );
  };

  const selectedProject = projects.find(p => p._id === selectedProjectId);
  const totalBudget = selectedProject?.budget_conventionne || 0;
  const totalTranches = tranches.reduce((sum, t) => sum + (t.montant_total || 0), 0);
  const totalAllocatedGlobally = tranches.reduce((sum, t) => sum + (t.totalAllocated || 0), 0);
  const remainingTranches = totalBudget - totalTranches;
  const unallocatedTranches = totalTranches - totalAllocatedGlobally;

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1>Tranches</h1>
          <p className="subtitle">{t('finance.tranches_management', 'Gestion des tranches de financement')}</p>
        </div>
        
        <div style={{ display: 'flex', gap: '16px' }}>
          <select 
            className="input-field" 
            style={{ width: '200px', marginBottom: 0 }}
            value={selectedProjectId || ''}
            onChange={(e) => setSelectedProjectId(e.target.value)}
          >
            <option value="" disabled>Sélectionner un projet</option>
            {projects.map(p => <option key={p._id} value={p._id}>{p.nom}</option>)}
          </select>
          {hasPermission(user, 'tranches.create') && (
            <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} 
              className="btn btn-primary" 
              onClick={() => { setFormData({ libelle: '', montant_total: '', date_prevue: '' }); setEditingTranche(null); setIsModalOpen(true); }}
              disabled={!selectedProjectId}
            >
              <Plus size={16} /> {t('finance.new_tranche', 'Nouvelle Tranche')}
            </motion.button>
          )}
        </div>
      </div>

      {selectedProjectId && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          <div className="glass-panel" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{t('projects.budget_conventionne', 'Budget Conventionné')}</span>
            <span style={{ fontSize: '1.25rem', fontWeight: 700 }}>{totalBudget.toLocaleString()} {selectedProject?.devise || 'MAD'}</span>
          </div>
          <div className="glass-panel" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{t('finance.total_tranches', 'Total des Tranches (Prévues/Encaissées)')}</span>
            <span style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--accent-primary)' }}>{totalTranches.toLocaleString()} {selectedProject?.devise || 'MAD'}</span>
          </div>
          <div className="glass-panel" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{t('finance.remaining_tranches', 'Reste à programmer')}</span>
            <span style={{ fontSize: '1.25rem', fontWeight: 700, color: remainingTranches >= 0 ? 'var(--success)' : 'var(--danger)' }}>{remainingTranches.toLocaleString()} {selectedProject?.devise || 'MAD'}</span>
          </div>
          <div className="glass-panel" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{t('finance.unallocated_tranches', 'Reste à distribuer')}</span>
            <span style={{ fontSize: '1.25rem', fontWeight: 700, color: unallocatedTranches > 0 ? 'var(--warning)' : 'var(--success)' }}>{unallocatedTranches.toLocaleString()} {selectedProject?.devise || 'MAD'}</span>
          </div>
        </div>
      )}

      <div className="glass-panel" style={{ padding: '24px' }}>
        {loadingTranches ? <p>Chargement...</p> : (
          <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', padding: '12px' }}>{t('common.label', 'Libellé')}</th>
                <th style={{ textAlign: 'left', padding: '12px' }}>{t('finance.amount', 'Montant')}</th>
                <th style={{ textAlign: 'left', padding: '12px' }}>{t('finance.distributed', 'Distribué')}</th>
                <th style={{ textAlign: 'left', padding: '12px' }}>{t('finance.unallocated', 'Reste à distribuer')}</th>
                <th style={{ textAlign: 'left', padding: '12px' }}>{t('common.status', 'Statut')}</th>
                <th style={{ textAlign: 'left', padding: '12px' }}>{t('finance.planned_date', 'Date Prévue')}</th>
                <th style={{ textAlign: 'right', padding: '12px' }}>{t('common.actions', 'Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {tranches.map(t_obj => (
                <tr key={t_obj._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                  <td style={{ padding: '12px' }}>{t_obj.libelle}</td>
                  <td style={{ padding: '12px', fontWeight: 'bold' }}>{t_obj.montant_total.toLocaleString()}</td>
                  <td style={{ padding: '12px', fontWeight: 'bold', color: 'var(--warning)' }}>
                    {(t_obj.totalAllocated || 0).toLocaleString()}
                  </td>
                  <td style={{ padding: '12px', fontWeight: 'bold', color: 'var(--success)' }}>
                    {(t_obj.montant_total - (t_obj.totalAllocated || 0)).toLocaleString()}
                  </td>
                  <td style={{ padding: '12px' }}>
                    <span style={{ 
                      padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem',
                      background: t_obj.statut === 'ENCAISSEE' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 174, 14, 0.2)',
                      color: t_obj.statut === 'ENCAISSEE' ? '#10b981' : '#ffae0e'
                     }}>
                      {t_obj.statut}
                    </span>
                  </td>
                  <td style={{ padding: '12px' }}>{t_obj.date_prevue ? new Date(t_obj.date_prevue).toLocaleDateString() : '-'}</td>
                  <td style={{ padding: '12px', textAlign: 'right', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                    {t_obj.statut !== 'ENCAISSEE' && (
                      <>
                        {hasPermission(user, 'tranches.update') && (
                          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn" onClick={() => handleReceive(t_obj)} title={t('finance.receive', 'Encaisser')} style={{ color: '#10b981' }}>
                            <Check size={16} />
                          </motion.button>
                        )}
                        {hasPermission(user, 'tranches.update') && (
                          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn" onClick={() => { setFormData({ libelle: t_obj.libelle, montant_total: t_obj.montant_total, date_prevue: t_obj.date_prevue ? t_obj.date_prevue.substring(0,10) : '' }); setEditingTranche(t_obj); setIsModalOpen(true); }} title={t('common.edit', 'Modifier')}>
                            <Edit size={16} />
                          </motion.button>
                        )}
                      </>
                    )}
                    {t_obj.statut === 'ENCAISSEE' && hasPermission(user, 'tranches.allocate') && (
                      <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn" onClick={() => openAllocModal(t_obj)} title={t('finance.allocate', 'Allouer le budget')} style={{ color: 'var(--accent-primary)' }}>
                        <List size={16} />
                      </motion.button>
                    )}
                    {hasPermission(user, 'tranches.delete') && (
                      <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="icon-btn danger" onClick={() => handleDelete(t_obj._id)} title={t('common.delete', 'Supprimer')}>
                        <Trash2 size={16} />
                      </motion.button>
                    )}
                  </td>
                </tr>
              ))}
              {tranches.length === 0 && (
                <tr><td colSpan="5" style={{ padding: '24px', textAlign: 'center', color: 'rgba(255,255,255,0.5)' }}>Aucune tranche trouvée</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal Création/Modif */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingTranche ? t('finance.edit_tranche', "Modifier la tranche") : t('finance.new_tranche', "Nouvelle tranche")}>
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>{t('common.label', 'Libellé')} *</label>
            <input type="text" className="input-field" value={formData.libelle} onChange={e => setFormData({...formData, libelle: e.target.value})} required />
          </div>
          <div className="input-group">
            <label>{t('finance.amount_total', 'Montant Total')} *</label>
            <input type="number" className="input-field" value={formData.montant_total} onChange={e => setFormData({...formData, montant_total: e.target.value})} required min="1" disabled={editingTranche && editingTranche.statut === 'ENCAISSEE'} />
          </div>
          <div className="input-group">
            <label>{t('finance.planned_date', 'Date Prévue')}</label>
            <input type="date" className="input-field" value={formData.date_prevue} onChange={e => setFormData({...formData, date_prevue: e.target.value})} />
          </div>
          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }}>{t('common.save', 'Enregistrer')}</motion.button>
        </form>
      </Modal>

      {/* Modal Allocation */}
      <Modal isOpen={isAllocModalOpen} onClose={() => setIsAllocModalOpen(false)} title={t('finance.allocate_modal_title', "Allouer la tranche aux lignes budgétaires")}>
        <form onSubmit={handleAllocateSubmit}>
          <div style={{ marginBottom: '16px', padding: '12px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}>
            <strong>{t('finance.tranche', 'Tranche')}:</strong> {editingTranche?.libelle} <br/>
            <strong>{t('finance.amount_total', 'Montant Total')}:</strong> {editingTranche?.montant_total?.toLocaleString()}
          </div>
          <div style={{ maxHeight: '400px', overflowY: 'auto', paddingRight: '8px' }}>
            {allocations.map((a, idx) => (
              <div key={a.ligneBudgetaireId} style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '0.85rem' }}>{a.name}</span>
                  {a.previouslyAllocated > 0 && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Déjà alloué: {a.previouslyAllocated.toLocaleString()}</span>
                  )}
                </div>
                <input 
                  type="number" 
                  min="0"
                  placeholder="0"
                  className="input-field" 
                  style={{ width: '120px', marginBottom: 0 }}
                  value={a.montant} 
                  onChange={e => {
                    const newAllocs = [...allocations];
                    newAllocs[idx].montant = e.target.value;
                    setAllocations(newAllocs);
                  }} 
                />
              </div>
            ))}
          </div>
          
          <div style={{ marginTop: '16px', padding: '12px', textAlign: 'right', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
            {t('finance.total_allocated', 'Total alloué')}: <strong style={{ color: ((editingTranche?.totalAllocated || 0) + allocations.reduce((sum, a) => sum + Number(a.montant || 0), 0)) <= (editingTranche?.montant_total || 0) ? 'var(--success)' : 'var(--danger)' }}>
              {((editingTranche?.totalAllocated || 0) + allocations.reduce((sum, a) => sum + Number(a.montant || 0), 0)).toLocaleString()}
            </strong> / {editingTranche?.montant_total?.toLocaleString()}
          </div>

          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }}>
            {t('finance.save_allocations', 'Enregistrer les allocations')}
          </motion.button>
        </form>
      </Modal>
    </div>
  );
}
