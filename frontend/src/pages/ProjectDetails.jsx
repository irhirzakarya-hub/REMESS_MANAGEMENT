import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { ArrowLeft, Edit, Trash2, Layers, TrendingUp, TrendingDown, PieChart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Modal from '../components/Modal';

export default function ProjectDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  
  const [project, setProject] = useState(null);
  const [report, setReport] = useState(null);
  const [periods, setPeriods] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modal State for Edit
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [nom, setNom] = useState('');
  const [description, setDescription] = useState('');
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');
  const [statut, setStatut] = useState('planifié');

  // Modal State for Periods
  const [isPeriodModalOpen, setIsPeriodModalOpen] = useState(false);
  const [periodName, setPeriodName] = useState('');
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');
  const [editingPeriodId, setEditingPeriodId] = useState(null);

  const getStatusTranslation = (status) => {
    switch (status) {
      case 'planifié': return t('projects.status_planned');
      case 'en cours': return t('projects.status_in_progress');
      case 'clôturé': return t('projects.status_closed');
      case 'suspendu': return t('projects.status_suspended');
      default: return status;
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [projRes, repRes, periodsRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get(`/finance/report?projectId=${id}`),
        api.get(`/finance/report-periods?projectId=${id}`)
      ]);
      setProject(projRes.data.data);
      setReport(repRes.data);
      setPeriods(periodsRes.data.data || []);
      setLoading(false);
    } catch (err) {
      console.error(err);
      alert('Error fetching project details');
      navigate('/projects');
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const openEditModal = () => {
    setNom(project.nom || '');
    setDescription(project.bailleur || '');
    setDateDebut(project.date_debut ? project.date_debut.split('T')[0] : '');
    setDateFin(project.date_fin ? project.date_fin.split('T')[0] : '');
    setStatut(project.statut || 'planifié');
    setIsEditModalOpen(true);
  };

  const handleDelete = async () => {
    if (window.confirm(t('projects.confirm_delete', { name: project.nom }))) {
      try {
        await api.delete(`/projects/${project._id}`);
        navigate('/projects');
      } catch (err) {
        alert('Error deleting project: ' + (err.response?.data?.error || err.message));
      }
    }
  };

  const navigateToOperations = (type) => {
    localStorage.setItem('lastSelectedProjectId', project._id);
    localStorage.setItem('shortcutFilter', type);
    navigate('/operations');
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/projects/${project._id}`, { 
        nom, 
        bailleur: description || 'N/A', 
        date_debut: dateDebut, 
        date_fin: dateFin,
        statut
      });
      setIsEditModalOpen(false);
      fetchData();
    } catch (err) {
      alert('Error updating project: ' + (err.response?.data?.error || err.message));
    }
  };

  const openPeriodModal = (period = null) => {
    if (period) {
      setPeriodName(period.name);
      setPeriodStart(period.startDate ? period.startDate.split('T')[0] : '');
      setPeriodEnd(period.endDate ? period.endDate.split('T')[0] : '');
      setEditingPeriodId(period._id);
    } else {
      setPeriodName('');
      setPeriodStart('');
      setPeriodEnd('');
      setEditingPeriodId(null);
    }
    setIsPeriodModalOpen(true);
  };

  const handlePeriodSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { projectId: id, name: periodName, startDate: periodStart, endDate: periodEnd };
      if (editingPeriodId) {
        await api.put(`/finance/report-periods/${editingPeriodId}`, payload);
      } else {
        await api.post('/finance/report-periods', payload);
      }
      setIsPeriodModalOpen(false);
      fetchData();
    } catch (err) {
      alert('Error saving period: ' + (err.response?.data?.error || err.message));
    }
  };

  const handlePeriodDelete = async (periodId) => {
    if (window.confirm(t('projects.confirm_delete') || 'Are you sure?')) {
      try {
        await api.delete(`/finance/report-periods/${periodId}`);
        fetchData();
      } catch (err) {
        alert('Error deleting period');
      }
    }
  };

  if (loading) return <div>{t('common.loading')}</div>;

  return (
    <>
      <div className="animate-fade-in">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
        <div>
          <button 
            className="btn btn-ghost" 
            style={{ marginBottom: '16px', padding: 0 }} 
            onClick={() => navigate('/projects')}
          >
            <ArrowLeft size={18} /> {t('projects.back_to_projects')}
          </button>
          <h1>{project.nom}</h1>
          <p className="subtitle">{project.bailleur !== 'N/A' ? project.bailleur : t('projects.no_description')}</p>
          <div style={{ display: 'flex', gap: '16px', marginTop: '8px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            <span>{t('projects.creator')}: {project.createdBy?.fullName || '-'}</span>
            <span>|</span>
            <span>{t('projects.duration')} {new Date(project.date_debut || project.createdAt).toLocaleDateString()} - {project.date_fin ? new Date(project.date_fin).toLocaleDateString() : t('projects.ongoing')}</span>
            <span>|</span>
            <span className={`badge ${project.statut === 'en cours' ? 'active' : (project.statut === 'clôturé' ? 'inactive' : '')}`}>
              {getStatusTranslation(project.statut)}
            </span>
          </div>
        </div>
        
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-primary" onClick={openEditModal} style={{ background: 'var(--warning)' }}>
            <Edit size={18} /> {t('common.edit')}
          </button>
          <button className="btn btn-primary" onClick={handleDelete} style={{ background: 'var(--danger)' }}>
            <Trash2 size={18} /> {t('common.delete')}
          </button>
        </div>
      </div>

      {/* Financial KPIs */}
      {report && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '32px' }}>
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <Layers color="var(--accent-primary)" />
              <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('finance.allocated_budget')}</h3>
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700 }}>{report.data.resume.budget_total.toLocaleString()} MAD</div>
          </div>
          
          <div 
            className="glass-panel" 
            style={{ padding: '24px', cursor: 'pointer', transition: 'transform 0.2s', '&:hover': { transform: 'translateY(-2px)' } }}
            onClick={() => navigateToOperations('debit')}
            title="View Expenses"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <TrendingDown color="var(--danger)" />
              <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('finance.expenses')}</h3>
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--danger)' }}>-{report.data.resume.total_debit.toLocaleString()} MAD</div>
          </div>

          <div 
            className="glass-panel" 
            style={{ padding: '24px', cursor: 'pointer', transition: 'transform 0.2s' }}
            onClick={() => navigateToOperations('credit')}
            title="View Incomes"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <TrendingUp color="var(--success)" />
              <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('finance.incomes')}</h3>
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--success)' }}>+{report.data.resume.total_credit.toLocaleString()} MAD</div>
          </div>

          <div className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <PieChart color="var(--warning)" />
              <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('finance.execution_rate')}</h3>
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700 }}>{report.data.resume.taux_execution_global}%</div>
          </div>
        </div>
      )}

      {/* Report Periods Management */}
      <h2 style={{ marginTop: '48px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>{t('finance.report_periods')}</span>
        <button className="btn btn-primary" onClick={() => openPeriodModal()} style={{ fontSize: '0.9rem', padding: '6px 12px' }}>
          + {t('finance.new_period')}
        </button>
      </h2>
      
      <div className="glass-panel table-container" style={{ marginBottom: '48px' }}>
        <table className="table">
          <thead>
            <tr>
              <th>{t('finance.period_name')}</th>
              <th>{t('finance.start_date')}</th>
              <th>{t('finance.end_date')}</th>
              <th style={{ textAlign: 'right' }}></th>
            </tr>
          </thead>
          <tbody>
            {periods.length === 0 ? (
              <tr><td colSpan="4" style={{ textAlign: 'center', padding: '16px' }}>{t('common.no_data')}</td></tr>
            ) : periods.map(p => (
              <tr key={p._id}>
                <td style={{ fontWeight: 500 }}>{p.name}</td>
                <td>{new Date(p.startDate).toLocaleDateString()}</td>
                <td>{new Date(p.endDate).toLocaleDateString()}</td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                    <button className="icon-btn" onClick={() => openPeriodModal(p)}><Edit size={16} /></button>
                    <button className="icon-btn danger" onClick={() => handlePeriodDelete(p._id)}><Trash2 size={16} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Categories Breakdown */}
      {report && report.data.categories.length > 0 && (
        <>
          <h2 style={{ marginTop: '48px', marginBottom: '24px' }}>{t('finance.category_breakdown')}</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {report.data.categories.map((cat, index) => (
              <div key={index} className="glass-panel" style={{ padding: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)' }}>
                  <h3 style={{ margin: 0 }}>{cat.categoryName}</h3>
                  <div style={{ display: 'flex', gap: '24px', textAlign: 'right' }}>
                    <div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t('finance.available')}</div>
                      <div style={{ fontWeight: 600 }}>{cat.solde_restant.toLocaleString()} MAD</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{t('finance.spent')}</div>
                      <div style={{ fontWeight: 600 }}>{cat.taux_execution}%</div>
                    </div>
                  </div>
                </div>

                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th style={{ padding: '8px 16px' }}>{t('common.date')}</th>
                        <th style={{ padding: '8px 16px' }}>{t('finance.ref')}</th>
                        <th style={{ padding: '8px 16px' }}>{t('finance.description')}</th>
                        <th style={{ padding: '8px 16px', textAlign: 'right' }}>{t('finance.amount')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cat.operations.length === 0 ? (
                        <tr><td colSpan="4" style={{ textAlign: 'center', padding: '16px' }}>{t('finance.no_operations')}</td></tr>
                      ) : cat.operations.map(op => (
                        <tr key={op.numero_operation}>
                          <td style={{ padding: '12px 16px', fontSize: '0.85rem' }}>{new Date(op.date).toLocaleDateString()}</td>
                          <td style={{ padding: '12px 16px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{op.numero_operation}</td>
                          <td style={{ padding: '12px 16px' }}>{op.libelle}</td>
                          <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: op.debit > 0 ? 'var(--danger)' : 'var(--success)' }}>
                            {op.debit > 0 ? '-' : '+'}{Math.max(op.debit, op.credit).toLocaleString()} MAD
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      </div>

      {/* Edit Modal */}
      <Modal 
        isOpen={isEditModalOpen} 
        onClose={() => setIsEditModalOpen(false)} 
        title={t('projects.edit_project')}
      >
        <form onSubmit={handleEditSubmit}>
          <div className="input-group">
            <label>{t('projects.name')} *</label>
            <input type="text" className="input-field" value={nom} onChange={e => setNom(e.target.value)} required />
          </div>
          <div className="input-group">
            <label>{t('projects.description')}</label>
            <textarea className="input-field" value={description} onChange={e => setDescription(e.target.value)} rows="3"></textarea>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="input-group">
              <label>Start Date *</label>
              <input type="date" className="input-field" value={dateDebut} onChange={e => setDateDebut(e.target.value)} required />
            </div>
            <div className="input-group">
              <label>End Date</label>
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
          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }}>
            {t('common.save')}
          </button>
        </form>
      </Modal>

      {/* Period Modal */}
      <Modal 
        isOpen={isPeriodModalOpen} 
        onClose={() => setIsPeriodModalOpen(false)} 
        title={editingPeriodId ? t('finance.edit_period') : t('finance.new_period')}
      >
        <form onSubmit={handlePeriodSubmit}>
          <div className="input-group">
            <label>{t('finance.period_name')} *</label>
            <input type="text" className="input-field" value={periodName} onChange={e => setPeriodName(e.target.value)} required />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="input-group">
              <label>{t('finance.start_date')} *</label>
              <input type="date" className="input-field" value={periodStart} onChange={e => setPeriodStart(e.target.value)} required />
            </div>
            <div className="input-group">
              <label>{t('finance.end_date')} *</label>
              <input type="date" className="input-field" value={periodEnd} onChange={e => setPeriodEnd(e.target.value)} required />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }}>
            {t('common.save')}
          </button>
        </form>
      </Modal>
    </>
  );
}
