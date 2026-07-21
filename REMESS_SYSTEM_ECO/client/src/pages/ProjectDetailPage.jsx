import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Landmark, Wallet, FileText, FileBarChart, ArrowLeft, Plus, Edit2, Trash2 } from 'lucide-react';
import api from '../services/api';
import { formatMontant, formatDate, formatPercent, getProgressColor, getStatusBadge } from '../utils/formatters';

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);

  const [showBLForm, setShowBLForm] = useState(false);
  const [editBLId, setEditBLId] = useState(null);
  const [blForm, setBlForm] = useState({ code: '', intitule: '', categorie: '', budget_prevu: '', compte_comptable: '' });

  const loadProject = () => {
    api.getProject(id).then(setProject).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => { loadProject(); }, [id]);

  const handleEditBL = (bl) => {
    setBlForm({
      code: bl.code || '',
      intitule: bl.intitule || '',
      categorie: bl.categorie || '',
      budget_prevu: bl.budget_prevu || '',
      compte_comptable: bl.compte_comptable || ''
    });
    setEditBLId(bl.id);
    setShowBLForm(true);
  };

  const handleDeleteBL = async (blId) => {
    if (confirm('Voulez-vous vraiment supprimer cette ligne budgétaire ?')) {
      try {
        await api.deleteBudgetLine(blId);
        loadProject();
      } catch (err) { alert(err.message); }
    }
  };

  const handleSubmitBL = async (e) => {
    e.preventDefault();
    try {
      if (editBLId) {
        await api.updateBudgetLine(editBLId, { ...blForm, projet_id: id });
      } else {
        await api.createBudgetLine({ ...blForm, projet_id: id });
      }
      setShowBLForm(false);
      setEditBLId(null);
      loadProject();
    } catch (err) { alert(err.message); }
  };

  if (loading) return <div className="empty-state"><p>Chargement...</p></div>;
  if (!project) return <div className="empty-state"><p>Projet non trouvé</p></div>;

  const status = getStatusBadge(project.statut);

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button className="btn btn-ghost btn-icon" onClick={() => navigate('/projects')}><ArrowLeft size={18} /></button>
          <div>
            <h1 className="page-title">{project.nom}</h1>
            <p className="page-subtitle">{project.bailleur?.nom} • {project.numero_convention}</p>
          </div>
          <span className={`badge ${status.className}`} style={{ marginLeft: '0.5rem' }}>{status.label}</span>
        </div>
      </div>

      {/* Quick Info */}
      <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
        <div className="kpi-card kpi-blue">
          <div className="kpi-label">Budget Total</div>
          <div className="kpi-value" style={{ fontSize: '1.3rem' }}>{formatMontant(project.budget_total)}</div>
        </div>
        <div className="kpi-card kpi-orange">
          <div className="kpi-label">Dépenses</div>
          <div className="kpi-value" style={{ fontSize: '1.3rem' }}>{formatMontant(project.depenses_totales)}</div>
        </div>
        <div className="kpi-card kpi-green">
          <div className="kpi-label">Solde Restant</div>
          <div className="kpi-value" style={{ fontSize: '1.3rem' }}>{formatMontant(project.budget_total - project.depenses_totales)}</div>
        </div>
        <div className="kpi-card kpi-teal">
          <div className="kpi-label">Taux d'Exécution</div>
          <div className="kpi-value" style={{ fontSize: '1.3rem' }}>{formatPercent(project.taux_execution)}</div>
        </div>
      </div>

      {/* Navigation Cards */}
      <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
        {[
          { icon: <Landmark size={20} />, label: 'Journal Banque', to: `/projects/${id}/journal-banque`, color: 'var(--blue)' },
          { icon: <Wallet size={20} />, label: 'Journal Caisse', to: `/projects/${id}/journal-caisse`, color: 'var(--green)' },
          { icon: <FileText size={20} />, label: 'Documents', to: `/projects/${id}/documents`, color: 'var(--purple)' },
          { icon: <FileBarChart size={20} />, label: 'Rapport Financier', to: `/projects/${id}/rapport`, color: 'var(--orange)' },
        ].map(item => (
          <div key={item.label} className="card" style={{ cursor: 'pointer', textAlign: 'center', padding: '1.75rem' }} onClick={() => navigate(item.to)}>
            <div style={{ color: item.color, marginBottom: '0.5rem' }}>{item.icon}</div>
            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.label}</div>
          </div>
        ))}
      </div>

      {/* Budget Lines Table */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '1rem', margin: 0 }}>Lignes Budgétaires</h3>
          <button className="btn btn-primary btn-sm" onClick={() => { setEditBLId(null); setBlForm({ code: '', intitule: '', categorie: '', budget_prevu: '', compte_comptable: '' }); setShowBLForm(true); }}>
            <Plus size={14} /> Nouvelle Ligne
          </button>
        </div>
        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Intitulé</th>
                <th>Budget Prévu</th>
                <th>Dépenses</th>
                <th>Solde</th>
                <th style={{ width: 160 }}>Exécution</th>
                <th style={{ width: 80 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {(project.budget_lines || []).map(bl => {
                const color = getProgressColor(bl.taux_execution);
                return (
                  <tr key={bl.id}>
                    <td><span className="badge badge-info">{bl.code}</span></td>
                    <td style={{ fontWeight: 500 }}>{bl.intitule}</td>
                    <td className="td-amount">{formatMontant(bl.budget_prevu)}</td>
                    <td className="td-amount">{formatMontant(bl.depenses_reelles)}</td>
                    <td className={`td-amount ${bl.solde_restant < 0 ? 'debit' : 'credit'}`}>{formatMontant(bl.solde_restant)}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div className="progress-bar-container" style={{ flex: 1 }}>
                          <div className={`progress-bar-fill ${color}`} style={{ width: `${Math.min(bl.taux_execution, 100)}%` }}></div>
                        </div>
                        <span className="mono" style={{ fontSize: '0.78rem', width: 45, textAlign: 'right', color: color === 'red' ? 'var(--red)' : 'var(--text-secondary)' }}>
                          {formatPercent(bl.taux_execution)}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button className="btn btn-primary btn-sm btn-icon" onClick={() => handleEditBL(bl)}><Edit2 size={12} /></button>
                        <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDeleteBL(bl.id)}><Trash2 size={12} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              <tr style={{ background: 'rgba(59, 130, 246, 0.05)' }}>
                <td colSpan={2} style={{ fontWeight: 700 }}>TOTAL</td>
                <td className="td-amount" style={{ fontWeight: 700 }}>{formatMontant(project.budget_total)}</td>
                <td className="td-amount" style={{ fontWeight: 700 }}>{formatMontant(project.depenses_totales)}</td>
                <td className="td-amount" style={{ fontWeight: 700 }}>{formatMontant(project.budget_total - project.depenses_totales)}</td>
                <td><span className="mono" style={{ fontWeight: 700 }}>{formatPercent(project.taux_execution)}</span></td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Project Info */}
      <div className="card" style={{ marginTop: '1rem' }}>
        <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Informations du Projet</h3>
        <div className="grid-3">
          <div><span className="text-muted" style={{ fontSize: '0.78rem' }}>Date de Début</span><div>{formatDate(project.date_debut)}</div></div>
          <div><span className="text-muted" style={{ fontSize: '0.78rem' }}>Date de Fin</span><div>{formatDate(project.date_fin)}</div></div>
          <div><span className="text-muted" style={{ fontSize: '0.78rem' }}>Devise</span><div>{project.devise}</div></div>
          <div><span className="text-muted" style={{ fontSize: '0.78rem' }}>Bailleur</span><div>{project.bailleur?.nom}</div></div>
          <div><span className="text-muted" style={{ fontSize: '0.78rem' }}>Convention</span><div>{project.numero_convention}</div></div>
          <div><span className="text-muted" style={{ fontSize: '0.78rem' }}>Responsable</span><div>{project.responsable_id}</div></div>
        </div>
      </div>

      {/* Budget Line Modal */}
      {showBLForm && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowBLForm(false)}>
          <div className="modal-content" style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <h3>{editBLId ? 'Modifier Ligne Budgétaire' : 'Nouvelle Ligne Budgétaire'}</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowBLForm(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmitBL}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Code</label>
                    <input className="form-input" value={blForm.code} onChange={e => setBlForm({ ...blForm, code: e.target.value })} placeholder="Ex: RH-01" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Compte Comptable (PCM)</label>
                    <input className="form-input" value={blForm.compte_comptable} onChange={e => setBlForm({ ...blForm, compte_comptable: e.target.value })} placeholder="Ex: 6171" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Intitulé *</label>
                  <input className="form-input" required value={blForm.intitule} onChange={e => setBlForm({ ...blForm, intitule: e.target.value })} placeholder="Ex: Ressources Humaines" />
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Catégorie</label>
                    <input className="form-input" value={blForm.categorie} onChange={e => setBlForm({ ...blForm, categorie: e.target.value })} placeholder="Ex: Personnel" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Budget Prévu (MAD) *</label>
                    <input className="form-input" type="number" required min="0" step="0.01" value={blForm.budget_prevu} onChange={e => setBlForm({ ...blForm, budget_prevu: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowBLForm(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
