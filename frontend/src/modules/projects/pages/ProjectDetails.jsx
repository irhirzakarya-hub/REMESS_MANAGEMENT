import { motion } from 'framer-motion';
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Edit, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { useProjectDetails } from '@/modules/projects/hooks/useProjectDetails';
import { useBankAccountsQuery } from '@/modules/bankAccounts/hooks/useBankAccountQueries';
import useAppStore from '@/core/store/useAppStore';

import ProjectStatsCards from '@/modules/projects/components/ProjectStatsCards';
import AdvancedAnalytics from '@/modules/projects/components/AdvancedAnalytics';
import ReportPeriodsTable from '@/modules/projects/components/ReportPeriodsTable';
import CategoriesBreakdown from '@/modules/projects/components/CategoriesBreakdown';
import ProjectEditModal from '@/modules/projects/components/ProjectEditModal';
import PeriodModal from '@/modules/projects/components/PeriodModal';
import ProjectFinancialChart from '@/modules/finance/components/ProjectFinancialChart'; // External component
import ConfirmModal from '@/shared/components/ConfirmModal';

const getStatusTranslation = (status, t) => {
  const map = {
    'planifié': t('projects.status_planned'),
    'en cours': t('projects.status_in_progress'),
    'clôturé': t('projects.status_closed'),
    'suspendu': t('projects.status_suspended')
  };
  return map[status] || status;
};

import { useAuth } from '@/modules/auth/context/AuthContext';
import { hasPermission } from '@/core/utils/permissions';

export default function ProjectDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user } = useAuth();

  const { setSelectedProjectId } = useAppStore();

  const {
    project, report, periods, loading, error, fetchDetails,
    updateProject, deleteProject, addPeriod, updatePeriod, deletePeriod
  } = useProjectDetails(id);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    nom: '', description: '', budgetConventionne: '', devise: 'MAD', dateDebut: '', dateFin: '', statut: 'planifié', bankAccount: ''
  });

  const { data: allBankAccounts = [] } = useBankAccountsQuery({});

  const [isPeriodModalOpen, setIsPeriodModalOpen] = useState(false);
  const [editingPeriodId, setEditingPeriodId] = useState(null);
  const [periodData, setPeriodData] = useState({ name: '', startDate: '', endDate: '' });

  const [confirmModalConfig, setConfirmModalConfig] = useState({ isOpen: false, onConfirm: () => { }, title: '', message: '' });

  const openConfirmModal = (title, message, onConfirm) => {
    setConfirmModalConfig({ isOpen: true, title, message, onConfirm });
  };

  useEffect(() => {
    if (project) setSelectedProjectId(project._id);
  }, [project, setSelectedProjectId]);

  const handleEditClick = () => {
    if (!project) return;
    setFormData({
      nom: project.nom,
      description: project.description || project.bailleur || '',
      bailleur: project.bailleur || '',
      budgetConventionne: project.budget_conventionne || '',
      devise: project.devise || 'MAD',
      dateDebut: project.date_debut ? new Date(project.date_debut).toISOString().split('T')[0] : '',
      dateFin: project.date_fin ? new Date(project.date_fin).toISOString().split('T')[0] : '',
      statut: project.statut,
      bankAccount: project.bankAccount?._id || project.bankAccount || ''
    });
    setIsEditModalOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      await updateProject({
        nom: formData.nom,
        description: formData.description,
        bailleur: formData.bailleur,
        budget_conventionne: Number(formData.budgetConventionne),
        devise: formData.devise,
        date_debut: formData.dateDebut,
        date_fin: formData.dateFin,
        statut: formData.statut,
        bankAccount: formData.bankAccount || null
      });
      setIsEditModalOpen(false);
      fetchDetails();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = () => {
    openConfirmModal(
      t('common.delete', 'حذف'),
      t('projects.confirm_delete', { name: project.nom }),
      async () => {
        try {
          await deleteProject();
          navigate('/projects');
        } catch (err) {
          console.error(err);
        }
      }
    );
  };

  const openPeriodModal = (period = null) => {
    if (period) {
      setPeriodData({
        name: period.name,
        startDate: period.startDate ? new Date(period.startDate).toISOString().split('T')[0] : '',
        endDate: period.endDate ? new Date(period.endDate).toISOString().split('T')[0] : ''
      });
      setEditingPeriodId(period._id);
    } else {
      setPeriodData({ name: '', startDate: '', endDate: '' });
      setEditingPeriodId(null);
    }
    setIsPeriodModalOpen(true);
  };

  const handlePeriodSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingPeriodId) {
        await updatePeriod(editingPeriodId, periodData);
      } else {
        await addPeriod(periodData);
      }
      setIsPeriodModalOpen(false);
      fetchDetails();
    } catch (err) {
      console.error(err);
    }
  };

  const handlePeriodDelete = (periodId) => {
    openConfirmModal(
      t('common.delete', 'حذف'),
      t('finance.delete_period_confirm'),
      async () => {
        try {
          await deletePeriod(periodId);
          fetchDetails();
        } catch (err) {
          console.error(err);
        }
      }
    );
  };

  if (loading) return <div>{t('common.loading')}</div>;
  if (error) return <div style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!project) return <div>Project not found</div>;

  return (
    <>
      <div className="animate-fade-in" style={{ paddingBottom: '64px' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
          <div>
            <h1 style={{ marginBottom: '8px' }}>{project.nom}</h1>
            <p className="subtitle">{project.description || project.bailleur}</p>
            <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
              <span className="badge" style={{
                background: project.statut === 'en cours' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                color: project.statut === 'en cours' ? 'var(--success)' : 'var(--text-secondary)'
              }}>
                {getStatusTranslation(project.statut, t)}
              </span>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}>
                {new Date(project.date_debut || project.createdAt).toLocaleDateString()}
                {project.date_fin ? ` - ${new Date(project.date_fin).toLocaleDateString()}` : ' - (En cours)'}
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '16px' }}>
            {hasPermission(user, 'projects.update') && (
              <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="btn btn-primary" style={{ display: 'flex', gap: '8px' }} onClick={handleEditClick}>
                <Edit size={18} /> {t('projects.edit_project')}
              </motion.button>
            )}
            {hasPermission(user, 'projects.delete') && (
              <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} className="btn btn-ghost" style={{ display: 'flex', gap: '8px', color: 'var(--danger)' }} onClick={handleDelete}>
                <Trash2 size={18} /> {t('common.delete')}
              </motion.button>
            )}
          </div>
        </div>

        <ProjectStatsCards report={report} project={project} currency={project.devise || 'MAD'} />
        <AdvancedAnalytics report={report} />

        {project && <ProjectFinancialChart projectId={project._id} />}

        <ReportPeriodsTable
          periods={periods}
          onOpenPeriodModal={openPeriodModal}
          onDeletePeriod={handlePeriodDelete}
        />

        <CategoriesBreakdown report={report} currency={project.devise || 'MAD'} />
      </div>

      <ProjectEditModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        formData={formData}
        setFormData={setFormData}
        bankAccounts={allBankAccounts}
      />

      <PeriodModal
        isOpen={isPeriodModalOpen}
        onClose={() => setIsPeriodModalOpen(false)}
        onSubmit={handlePeriodSubmit}
        formData={periodData}
        setFormData={setPeriodData}
        isEditing={!!editingPeriodId}
      />

      <ConfirmModal
        isOpen={confirmModalConfig.isOpen}
        onClose={() => setConfirmModalConfig(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmModalConfig.onConfirm}
        title={confirmModalConfig.title}
        message={confirmModalConfig.message}
      />
    </>
  );
}
