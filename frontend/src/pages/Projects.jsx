import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import Modal from '../components/Modal';
import { Plus, Briefcase, Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function Projects() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modal State for Create only
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Form State
  const [nom, setNom] = useState('');
  const [description, setDescription] = useState('');
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');
  const [statut, setStatut] = useState('planifié');

  const getStatusTranslation = (status) => {
    switch (status) {
      case 'planifié': return t('projects.status_planned');
      case 'en cours': return t('projects.status_in_progress');
      case 'clôturé': return t('projects.status_closed');
      case 'suspendu': return t('projects.status_suspended');
      default: return status;
    }
  };

  const fetchProjects = async () => {
    try {
      const res = await api.get('/projects');
      setProjects(res.data.data);
      setLoading(false);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const openCreateModal = () => {
    setNom('');
    setDescription('');
    setDateDebut('');
    setDateFin('');
    setStatut('planifié');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { 
      nom, 
      bailleur: description || 'N/A', 
      date_debut: dateDebut, 
      date_fin: dateFin,
      statut
    };

    try {
      await api.post('/projects', payload);
      setIsModalOpen(false);
      fetchProjects();
    } catch (err) {
      alert('Error saving project: ' + (err.response?.data?.error || err.message));
    }
  };

  if (loading) return <div>{t('common.loading')}</div>;

  return (
    <>
      <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1>{t('projects.title')}</h1>
          <p className="subtitle">{t('projects.subtitle')}</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={18} /> {t('projects.new_project')}
        </button>
      </div>

      <div className="glass-panel table-container">
        <table className="table">
          <thead>
            <tr>
              <th>{t('projects.name')}</th>
              <th>{t('projects.description')}</th>
              <th>{t('projects.timeline')}</th>
              <th>{t('projects.status')}</th>
            </tr>
          </thead>
          <tbody>
            {projects.length === 0 ? (
              <tr><td colSpan="4" style={{ textAlign: 'center', padding: '32px' }}>{t('projects.no_projects')}</td></tr>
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
                  {new Date(proj.date_debut || proj.createdAt).toLocaleDateString()} - {proj.date_fin ? new Date(proj.date_fin).toLocaleDateString() : t('projects.ongoing')}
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
            {t('common.create')}
          </button>
        </form>
      </Modal>
    </>
  );
}
