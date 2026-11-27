import { motion } from 'framer-motion';
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Plus, Download, RefreshCw, ChevronLeft, ChevronRight, Search } from 'lucide-react';

import useAppStore from '@/core/store/useAppStore';
import OperationsTable from '@/modules/finance/components/operations/OperationsTable';
import OperationFormModal from '@/modules/finance/components/operations/OperationFormModal';
import TrancheModal from '@/modules/finance/components/operations/TrancheModal';
import Modal from '@/shared/components/Modal';
import { generateJournalExcel } from '@/shared/utils/exportExcel';
import { useAuth } from '@/modules/auth/context/AuthContext';
import { hasPermission } from '@/core/utils/permissions';
import api from '@/core/api/client';
import { toast } from 'sonner';

// React Query Hooks
import { useProjectsQuery } from '@/modules/projects/hooks/useProjectsQuery';
import { useBankAccountsQuery } from '@/modules/bankAccounts/hooks/useBankAccountQueries';
import { 
  useOperationsQuery, 
  useCreateOperationMutation, 
  useUpdateOperationMutation, 
  useDeleteOperationMutation,
  useBudgetLinesQuery
} from '@/modules/finance/hooks/useFinanceQueries';

const defaultFormData = {
  type: 'debit',
  journalType: 'BANQUE',
  bankAccountId: '',
  libelle: '',
  montant: 0,
  ligneBudgetaireId: '',
  sourceFinancement: 'BUDGET_OFFICIEL',
  codeImputation: '',
  numeroPiece: '',
  datePiece: '',
  beneficiaire: '',
  datePaiement: '',
  modalitePaiement: '',
  numeroCheque: ''
};

export default function Operations() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Global State
  const { selectedProjectId, setSelectedProjectId, shortcutFilter, clearShortcutFilter } = useAppStore();
  
  // Queries & Filters
  const { data: projects = [], isLoading: loadingProjects } = useProjectsQuery();
  const { data: allBankAccounts = [] } = useBankAccountsQuery();
  
  // Filter bank accounts for the selected project
  const selectedProject = projects.find(p => p._id === selectedProjectId);
  const projectBankAccounts = selectedProject?.bankAccount
    ? allBankAccounts.filter(ba => {
        const baId = selectedProject.bankAccount?._id || selectedProject.bankAccount;
        return baId?.toString() === ba._id?.toString();
      })
    : [];
  
  const [filterType, setFilterType] = useState('all');
  const [filterJournal, setFilterJournal] = useState('all');
  const [filterBudgetLineId, setFilterBudgetLineId] = useState(searchParams.get('budgetLineId') || 'all');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);
  
  const filters = {
    type: filterType,
    journal: filterJournal,
    budgetLineId: filterBudgetLineId,
    startDate: filterStartDate,
    endDate: filterEndDate
  };

  const { data: operationsData, isLoading: loadingOperations } = useOperationsQuery(selectedProjectId, page, limit, filters, searchTerm);
  const operations = operationsData?.operations || [];
  const totalPages = operationsData?.totalPages || 1;
  const currentPage = operationsData?.currentPage || 1;
  const { data: budgetLines = [] } = useBudgetLinesQuery(selectedProjectId);

  // Mutations
  const createMutation = useCreateOperationMutation();
  const updateMutation = useUpdateOperationMutation();
  const deleteMutation = useDeleteOperationMutation();

  // Local State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formInitialData, setFormInitialData] = useState({ ...defaultFormData, projectId: selectedProjectId || '' });

  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [spreadsheetId, setSpreadsheetId] = useState(localStorage.getItem('savedSpreadsheetId') || '');
  const [syncing, setSyncing] = useState(false);

  // Removed local filter states from here since they are moved above

  // Initialization & Syncing
  useEffect(() => {
    if (shortcutFilter) {
      setFilterType(shortcutFilter);
      clearShortcutFilter();
    }
  }, [shortcutFilter, clearShortcutFilter]);

  useEffect(() => {
    if (projects.length > 0 && !selectedProjectId) {
      const urlProjId = searchParams.get('projectId');
      const savedProjId = localStorage.getItem('lastSelectedProjectId');
      let initId = urlProjId && projects.some(p => p._id === urlProjId) ? urlProjId :
                   savedProjId && projects.some(p => p._id === savedProjId) ? savedProjId : 
                   projects[0]._id;
      setSelectedProjectId(initId);
    }
  }, [projects, selectedProjectId, searchParams, setSelectedProjectId]);

  const handleSubmit = (formData) => {
    // Validate Expense
    if (formData.type === 'debit' && formData.ligneBudgetaireId) {
      const line = budgetLines.find(bl => bl._id === formData.ligneBudgetaireId);
      if (line && Number(formData.montant) > (line.solde_restant || 0)) {
        if (!window.confirm(`⚠️ Attention: Le montant dépasse le solde disponible. Continuer ?`)) return;
      }
    }

    const payload = {
      ...formData,
      debit: formData.type === 'debit' ? Number(formData.montant) : 0,
      credit: formData.type === 'credit' ? Number(formData.montant) : 0,
      ligne_budgetaire_id: formData.ligneBudgetaireId || undefined,
      bank_account_id: formData.bankAccountId || undefined,
      source_financement: formData.type === 'credit' ? formData.sourceFinancement : 'BUDGET_OFFICIEL',
      code_imputation: formData.codeImputation || '',
      numero_piece: formData.numeroPiece || '',
      date_piece: formData.datePiece || null,
      date_paiement: formData.datePaiement || null,
      modalite_paiement: formData.modalitePaiement || '',
      numero_cheque: formData.numeroCheque || '',
    };
    
    if (isEditing) {
      updateMutation.mutate(
        { id: editingId, data: payload },
        { onSuccess: () => setIsModalOpen(false) }
      );
    } else {
      createMutation.mutate(payload, { onSuccess: () => setIsModalOpen(false) });
    }
  };

  const handleEdit = (op) => {
    setFormInitialData({
      projectId: op.projectId?._id || op.projectId || selectedProjectId,
      type: op.debit > 0 ? 'debit' : 'credit',
      journalType: op.journalType,
      bankAccountId: op.bankAccountId?._id || op.bankAccountId || '',
      libelle: op.libelle,
      montant: Math.max(op.debit, op.credit),
      ligneBudgetaireId: op.ligne_budgetaire_id?._id || op.ligne_budgetaire_id || '',
      sourceFinancement: op.source_financement || 'BUDGET_OFFICIEL',
      codeImputation: op.code_imputation || '',
      numeroPiece: op.numero_piece || '',
      datePiece: op.date_piece ? new Date(op.date_piece).toISOString().split('T')[0] : '',
      beneficiaire: op.beneficiaire || '',
      datePaiement: op.date_paiement ? new Date(op.date_paiement).toISOString().split('T')[0] : '',
      modalitePaiement: op.modalite_paiement || '',
      numeroCheque: op.numero_cheque || ''
    });
    setEditingId(op._id);
    setIsEditing(true);
    setIsModalOpen(true);
  };

  const handleDelete = (id) => {
    if (!window.confirm(t('operations.delete_confirm'))) return;
    deleteMutation.mutate({ id, projectId: selectedProjectId });
  };


  const handleSyncToGoogle = async (e) => {
    e.preventDefault();
    if (!spreadsheetId) return;
    setSyncing(true);
    localStorage.setItem('savedSpreadsheetId', spreadsheetId);
    try {
      const res = await api.post('/integrations/google-sheets/sync', { spreadsheetId, projectId: selectedProjectId || 'all' });
      const msg = res?.data?.data?.message || res?.data?.message;
      if (msg) toast.success(msg);
      setIsSyncModalOpen(false);
    } catch (err) {
      const msg = err?.response?.data?.error?.message || err?.response?.data?.message || err.message;
      toast.error(msg);
    }
    setSyncing(false);
  };

  const filteredOperations = operations; // Filtering is now done on the backend!

  if (loadingProjects) return <div>{t('common.loading')}</div>;

  return (
    <>
    <div className="animate-fade-in">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginBottom: '32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1>{t('operations.title')}</h1>
            <p className="subtitle">{t('operations.subtitle')}</p>
          </div>
          
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {hasPermission(user, 'operations.create') && (
              <>
                <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="btn btn-primary" style={{ padding: '8px 12px', fontSize: '0.85rem' }} onClick={() => {
                  setFormInitialData({ ...defaultFormData, projectId: selectedProjectId });
                  setIsEditing(false);
                  setIsModalOpen(true);
                }} disabled={!selectedProjectId}>
                  <Plus size={16} /> {t('operations.new_operation')}
                </motion.button>
              </>
            )}

            <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} 
              className="btn btn-primary" 
              style={{ padding: '8px 12px', fontSize: '0.85rem', background: 'var(--success)' }}
              disabled={filteredOperations.length === 0}
              onClick={() => {
                const proj = projects.find(p => p._id === selectedProjectId);
                generateJournalExcel(filteredOperations, proj ? proj.nom : '', { journal: filterJournal, type: filterType }, t);
              }}
            >
              <Download size={16} /> {t('operations.export')}
            </motion.button>
            
            <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} 
              className="btn btn-primary" 
              style={{ padding: '8px 12px', fontSize: '0.85rem', background: '#10b981' }}
              onClick={() => setIsSyncModalOpen(true)}
            >
              <RefreshCw size={16} /> {t('operations.sync')}
            </motion.button>
          </div>
        </div>

        <div className="glass-panel" style={{ padding: '16px', display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '200px', maxWidth: '300px' }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
            <input
              type="text"
              className="input-field"
              placeholder={t('common.search', 'Search...')}
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
              style={{ paddingLeft: '40px', width: '100%', marginBottom: 0 }}
            />
          </div>

          <select 
            className="input-field" 
            style={{ width: 'auto', marginBottom: 0, padding: '8px 12px', fontSize: '0.85rem' }}
            value={selectedProjectId || ''}
            onChange={(e) => {
              setSelectedProjectId(e.target.value);
              localStorage.setItem('lastSelectedProjectId', e.target.value);
            }}
          >
            <option value="" disabled>{t('budget_lines.select_project')}</option>
            {projects.map(p => <option key={p._id} value={p._id}>{p.nom}</option>)}
          </select>

          <select className="input-field" style={{ width: 'auto', marginBottom: 0, padding: '8px 12px', fontSize: '0.85rem' }} value={filterJournal} onChange={(e) => { setFilterJournal(e.target.value); setPage(1); }}>
            <option value="all">{t('operations.all_journals')}</option>
            <option value="BANQUE">BANQUE</option>
            <option value="CAISSE">CAISSE</option>
          </select>

          <select className="input-field" style={{ width: 'auto', marginBottom: 0, padding: '8px 12px', fontSize: '0.85rem' }} value={filterType} onChange={(e) => { setFilterType(e.target.value); setPage(1); }}>
            <option value="all">{t('operations.all_types')}</option>
            <option value="credit">{t('operations.income')}</option>
            <option value="debit">{t('operations.expense')}</option>
          </select>

          <select className="input-field" style={{ width: 'auto', marginBottom: 0, maxWidth: '250px', padding: '8px 12px', fontSize: '0.85rem' }} value={filterBudgetLineId} onChange={(e) => {
            setFilterBudgetLineId(e.target.value);
            if (searchParams.has('budgetLineId')) {
              searchParams.delete('budgetLineId');
              setSearchParams(searchParams);
            }
          }}>
            <option value="all">{t('operations.all_lines')}</option>
            {budgetLines.map(bl => <option key={bl._id} value={bl._id}>{bl.code} - {bl.intitule}</option>)}
          </select>

          <input
            type="date"
            className="input-field"
            style={{ width: 'auto', marginBottom: 0, padding: '8px 12px', fontSize: '0.85rem' }}
            value={filterStartDate}
            onChange={(e) => { setFilterStartDate(e.target.value); setPage(1); }}
            title={t('common.start_date', 'Date de début')}
          />
          <input
            type="date"
            className="input-field"
            style={{ width: 'auto', marginBottom: 0, padding: '8px 12px', fontSize: '0.85rem' }}
            value={filterEndDate}
            onChange={(e) => { setFilterEndDate(e.target.value); setPage(1); }}
            title={t('common.end_date', 'Date de fin')}
          />
        </div>
      </div>

      <OperationsTable 
        operations={filteredOperations} 
        loading={loadingOperations} 
        onEdit={handleEdit} 
        onDelete={handleDelete} 
        currency={projects.find(p => p._id === selectedProjectId)?.devise || 'MAD'} 
      />

      {/* Pagination Controls */}
      <div className="glass-panel" style={{ 
        display: 'grid', 
        gridTemplateColumns: '1fr auto 1fr', 
        alignItems: 'center', 
        marginTop: '24px', 
        padding: '12px 24px',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-md)'
      }}>
        {/* Left: Limit Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', justifySelf: 'start' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{t('common.rows_per_page', 'Lignes par page')}</span>
          <select 
            style={{ 
              background: 'rgba(255, 174, 14, 0.1)', 
              color: 'var(--accent-primary)', 
              border: '1px solid var(--accent-primary)', 
              borderRadius: '6px', 
              padding: '4px 8px', 
              outline: 'none',
              cursor: 'pointer',
              fontWeight: 600
            }}
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value));
              setPage(1);
            }}
          >
            <option value="5" style={{ background: 'var(--bg-main)', color: 'var(--text-main)' }}>5</option>
            <option value="10" style={{ background: 'var(--bg-main)', color: 'var(--text-main)' }}>10</option>
            <option value="20" style={{ background: 'var(--bg-main)', color: 'var(--text-main)' }}>20</option>
            <option value="50" style={{ background: 'var(--bg-main)', color: 'var(--text-main)' }}>50</option>
          </select>
        </div>

        {/* Center: Modern Pagination Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', justifySelf: 'center' }}>
          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} 
            style={{ 
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: '36px', height: '36px', 
              background: currentPage === 1 ? 'rgba(255, 255, 255, 0.05)' : 'var(--accent-primary)',
              color: currentPage === 1 ? 'var(--text-secondary)' : 'var(--btn-text)',
              border: 'none',
              borderRadius: '50%',
              cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: currentPage === 1 ? 'none' : '0 0 15px var(--accent-glow)'
            }}
            disabled={currentPage === 1}
            onClick={() => setPage(p => Math.max(1, p - 1))}
          >
            <ChevronLeft size={20} />
          </motion.button>
          
          <div style={{ 
            background: 'rgba(255, 255, 255, 0.05)', 
            padding: '6px 20px', 
            borderRadius: '20px',
            fontSize: '0.9rem',
            fontWeight: '600',
            letterSpacing: '2px',
            color: 'var(--text-main)',
            border: '1px solid var(--border-color)',
            boxShadow: 'inset 0 0 10px rgba(0,0,0,0.5)'
          }}>
            <span style={{ color: 'var(--accent-primary)' }}>{currentPage}</span> / {totalPages}
          </div>

          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} 
            style={{ 
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: '36px', height: '36px', 
              background: currentPage >= totalPages ? 'rgba(255, 255, 255, 0.05)' : 'var(--accent-primary)',
              color: currentPage >= totalPages ? 'var(--text-secondary)' : 'var(--btn-text)',
              border: 'none',
              borderRadius: '50%',
              cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: currentPage >= totalPages ? 'none' : '0 0 15px var(--accent-glow)'
            }}
            disabled={currentPage >= totalPages}
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
          >
            <ChevronRight size={20} />
          </motion.button>
        </div>

        {/* Right: Balance Data */}
        <div style={{ justifySelf: 'end', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          {t('common.total', 'Total')}: <strong style={{ color: 'var(--text-main)' }}>{operationsData?.totalOperations || 0}</strong>
        </div>
      </div>
    </div>

    <OperationFormModal 
      isOpen={isModalOpen} 
      onClose={() => setIsModalOpen(false)} 
      onSubmit={handleSubmit}
      initialData={formInitialData}
      projects={projects}
      budgetLines={budgetLines}
      bankAccounts={projectBankAccounts}
      isEditing={isEditing}
    />

    <Modal isOpen={isSyncModalOpen} onClose={() => setIsSyncModalOpen(false)} title={t('operations.sync_modal_title')}>
      <form onSubmit={handleSyncToGoogle}>
        <div className="input-group">
          <label>{t('operations.spreadsheet_id')} *</label>
          <input type="text" className="input-field" value={spreadsheetId} onChange={e => setSpreadsheetId(e.target.value)} required />
        </div>
        <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px', background: '#10b981' }} disabled={syncing}>
          {syncing ? t('operations.syncing') : t('operations.start_sync')}
        </motion.button>
      </form>
    </Modal>
    </>
  );
}
