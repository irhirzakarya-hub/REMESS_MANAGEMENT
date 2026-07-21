import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FolderKanban } from 'lucide-react';
import api from '../services/api';
import { formatMontant, formatDate, getStatusBadge, formatPercent, getProgressColor } from '../utils/formatters';

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ nom: '', description: '', date_debut: '', date_fin: '', budget_total: '', bailleur: { nom: '', pays: '' }, numero_convention: '', responsable_id: 'USR-004' });
  const navigate = useNavigate();

  const load = () => api.getProjects().then(setProjects).catch(console.error).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.createProject({ ...form, budget_total: parseFloat(form.budget_total) });
      setShowForm(false);
      setForm({ nom: '', description: '', date_debut: '', date_fin: '', budget_total: '', bailleur: { nom: '', pays: '' }, numero_convention: '', responsable_id: 'USR-004' });
      load();
    } catch (err) { alert(err.message); }
  };

  if (loading) return <div className="empty-state"><p>Chargement des projets...</p></div>;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Gestion des Projets</h1>
          <p className="page-subtitle">{projects.length} projet(s) au total</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Nouveau Projet</button>
      </div>

      <div className="grid-3">
        {projects.map(p => {
          const status = getStatusBadge(p.statut);
          const progressColor = getProgressColor(p.taux_execution);
          return (
            <div key={p.id} className="card" style={{ cursor: 'pointer' }} onClick={() => navigate(`/projects/${p.id}`)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                <div style={{ flex: 1 }}>
                  <h4 style={{ fontSize: '0.95rem', marginBottom: '0.25rem', lineHeight: 1.3 }}>{p.nom}</h4>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{p.bailleur?.nom || '-'}</span>
                </div>
                <span className={`badge ${status.className}`}>{status.label}</span>
              </div>

              <div style={{ marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                  <span>Exécution</span>
                  <span className="mono">{formatPercent(p.taux_execution)}</span>
                </div>
                <div className="progress-bar-container">
                  <div className={`progress-bar-fill ${progressColor}`} style={{ width: `${Math.min(p.taux_execution, 100)}%` }}></div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                <div>
                  <div className="text-muted" style={{ fontSize: '0.7rem' }}>Budget</div>
                  <div className="mono" style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{formatMontant(p.budget_total)}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="text-muted" style={{ fontSize: '0.7rem' }}>Période</div>
                  <div>{formatDate(p.date_debut)} → {formatDate(p.date_fin)}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowForm(false)}>
          <div className="modal-content" style={{ maxWidth: 560 }}>
            <div className="modal-header">
              <h3>Nouveau Projet</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowForm(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Nom du Projet *</label>
                  <input className="form-input" required value={form.nom} onChange={e => setForm({ ...form, nom: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Bailleur *</label>
                    <input className="form-input" required value={form.bailleur.nom} onChange={e => setForm({ ...form, bailleur: { ...form.bailleur, nom: e.target.value } })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">N° Convention</label>
                    <input className="form-input" value={form.numero_convention} onChange={e => setForm({ ...form, numero_convention: e.target.value })} />
                  </div>
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Date Début *</label>
                    <input className="form-input" type="date" required value={form.date_debut} onChange={e => setForm({ ...form, date_debut: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date Fin *</label>
                    <input className="form-input" type="date" required value={form.date_fin} onChange={e => setForm({ ...form, date_fin: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Budget Total (MAD) *</label>
                  <input className="form-input" type="number" required min="0" step="0.01" value={form.budget_total} onChange={e => setForm({ ...form, budget_total: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary">Créer le Projet</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
