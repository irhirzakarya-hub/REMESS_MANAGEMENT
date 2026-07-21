import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus, ArrowLeft, Check, X, Paperclip, Edit2, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { formatMontant, formatDate, getStatusBadge } from '../utils/formatters';

export default function JournalBanquePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [journal, setJournal] = useState(null);
  const [budgetLines, setBudgetLines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ date: '', libelle: '', debit: '', credit: '', ligne_budgetaire_id: '', compte_debit: '', compte_credit: '5141', beneficiaire: '', mode_paiement: 'virement', reference_bancaire: '', observations: '', numero_piece: '', categorie: '', entite_payeuse: 'AMUSSU' });

  const load = async () => {
    try {
      const [j, bl] = await Promise.all([api.getJournal('banque', id), api.getBudgetLines(id)]);
      setJournal(j); setBudgetLines(bl);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await api.updateOperation('banque', id, editId, { ...form, user_id: user?.id });
      } else {
        await api.addOperation('banque', id, { ...form, user_id: user?.id });
      }
      setShowForm(false);
      setEditId(null);
      setForm({ date: '', libelle: '', debit: '', credit: '', ligne_budgetaire_id: '', compte_debit: '', compte_credit: '5141', beneficiaire: '', mode_paiement: 'virement', reference_bancaire: '', observations: '', numero_piece: '', categorie: '', entite_payeuse: 'AMUSSU' });
      load();
    } catch (err) { alert(err.message); }
  };

  const handleEditClick = (op) => {
    setForm({
      date: op.date || '',
      libelle: op.libelle || '',
      debit: op.debit || '',
      credit: op.credit || '',
      ligne_budgetaire_id: op.ligne_budgetaire_id || '',
      compte_debit: op.compte_debit || '',
      compte_credit: op.compte_credit || '5141',
      beneficiaire: op.beneficiaire || '',
      mode_paiement: op.mode_paiement || 'virement',
      reference_bancaire: op.reference_bancaire || '',
      observations: op.observations || ''
    });
    setEditId(op.id);
    setShowForm(true);
  };

  const handleDelete = async (opId) => {
    if (confirm('Voulez-vous vraiment supprimer cette opération ?')) {
      try {
        await api.deleteOperation('banque', id, opId, user?.id);
        load();
      } catch (err) { alert(err.message); }
    }
  };

  const handleValidate = async (opId) => {
    await api.validateOperation('banque', id, opId, user?.id);
    load();
  };

  const handleReject = async (opId) => {
    const motif = prompt('Motif du rejet:');
    if (motif) { await api.rejectOperation('banque', id, opId, user?.id, motif); load(); }
  };

  if (loading) return <div className="empty-state"><p>Chargement...</p></div>;
  if (!journal) return <div className="empty-state"><p>Journal non trouvé</p></div>;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button className="btn btn-ghost btn-icon" onClick={() => navigate(`/projects/${id}`)}><ArrowLeft size={18} /></button>
          <div>
            <h1 className="page-title">Journal de Banque</h1>
            <p className="page-subtitle">{journal.banque?.nom} • {journal.banque?.numero_compte}</p>
          </div>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => { setEditId(null); setForm({ date: '', libelle: '', debit: '', credit: '', ligne_budgetaire_id: '', compte_debit: '', compte_credit: '5141', beneficiaire: '', mode_paiement: 'virement', reference_bancaire: '', observations: '', numero_piece: '', categorie: '', entite_payeuse: 'AMUSSU' }); setShowForm(true); }}><Plus size={16} /> Nouvelle Opération</button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid-3" style={{ marginBottom: '1.5rem' }}>
        <div className="kpi-card kpi-blue">
          <div className="kpi-label">Solde Actuel</div>
          <div className="kpi-value" style={{ fontSize: '1.3rem' }}>{formatMontant(journal.solde_actuel)}</div>
        </div>
        <div className="kpi-card kpi-orange">
          <div className="kpi-label">Total Débits</div>
          <div className="kpi-value" style={{ fontSize: '1.3rem' }}>{formatMontant(journal.total_debits)}</div>
        </div>
        <div className="kpi-card kpi-green">
          <div className="kpi-label">Total Crédits</div>
          <div className="kpi-value" style={{ fontSize: '1.3rem' }}>{formatMontant(journal.total_credits)}</div>
        </div>
      </div>

      {/* Operations Table */}
      <div className="data-table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>N° Pièce</th>
              <th>Libellé</th>
              <th>Bénéficiaire</th>
              <th>Mode</th>
              <th>Débit</th>
              <th>Crédit</th>
              <th>Solde</th>
              <th>Ligne</th>
              <th>PJ</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {journal.operations.map(op => {
              const st = getStatusBadge(op.statut);
              return (
                <tr key={op.id}>
                  <td className="td-date">{formatDate(op.date)}</td>
                  <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{op.numero_piece || op.numero_operation}</td>
                  <td style={{ maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 500 }} title={op.libelle}>{op.libelle}</td>
                  <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{op.beneficiaire || '-'}</td>
                  <td><span className="badge badge-info" style={{ fontSize: '0.68rem', padding: '1px 5px' }}>{op.mode_paiement}</span></td>
                  <td className="td-amount debit">{op.debit > 0 ? formatMontant(op.debit) : '-'}</td>
                  <td className="td-amount credit">{op.credit > 0 ? formatMontant(op.credit) : '-'}</td>
                  <td className="td-amount">{formatMontant(op.solde_apres)}</td>
                  <td>
                    {op.ligne_budgetaire_id ? (
                      <span className="badge badge-info" title={budgetLines.find(b => b.id === op.ligne_budgetaire_id)?.intitule || ''}>
                        {budgetLines.find(b => b.id === op.ligne_budgetaire_id)?.code || '...'}
                      </span>
                    ) : <span style={{ color: 'var(--text-muted)' }}>-</span>}
                  </td>
                  <td>
                    {(op.pieces_justificatives || []).length > 0 ?
                      <span className="badge badge-success" style={{ gap: 2 }}><Paperclip size={10} />{op.pieces_justificatives.length}</span> :
                      <span className="badge badge-warning">0</span>}
                  </td>
                  <td><span className={`badge ${st.className}`}>{st.label}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {op.statut === 'en_attente' && (
                        <>
                          <button className="btn btn-success btn-sm btn-icon" title="Valider" onClick={() => handleValidate(op.id)}><Check size={14} /></button>
                          <button className="btn btn-danger btn-sm btn-icon" title="Rejeter" onClick={() => handleReject(op.id)}><X size={14} /></button>
                        </>
                      )}
                      <button className="btn btn-primary btn-sm btn-icon" title="Modifier" onClick={() => handleEditClick(op)}><Edit2 size={14} /></button>
                      <button className="btn btn-danger btn-sm btn-icon" title="Supprimer" onClick={() => handleDelete(op.id)}><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowForm(false)}>
          <div className="modal-content" style={{ maxWidth: 600 }}>
            <div className="modal-header">
              <h3>{editId ? 'Modifier Opération Bancaire' : 'Nouvelle Opération Bancaire'}</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowForm(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Date *</label>
                    <input className="form-input" type="date" required value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Mode de Paiement</label>
                    <select className="form-select" value={form.mode_paiement} onChange={e => setForm({ ...form, mode_paiement: e.target.value })}>
                      <option value="virement">Virement</option>
                      <option value="cheque">Chèque</option>
                      <option value="prelevement">Prélèvement</option>
                      <option value="mise_a_disposition">Mise à disposition</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Libellé *</label>
                  <input className="form-input" required value={form.libelle} onChange={e => setForm({ ...form, libelle: e.target.value })} />
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Débit (MAD)</label>
                    <input className="form-input" type="number" min="0" step="0.01" value={form.debit} onChange={e => setForm({ ...form, debit: e.target.value, credit: '' })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Crédit (MAD)</label>
                    <input className="form-input" type="number" min="0" step="0.01" value={form.credit} onChange={e => setForm({ ...form, credit: e.target.value, debit: '' })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Ligne Budgétaire</label>
                  <select className="form-select" value={form.ligne_budgetaire_id} onChange={e => {
                    const bl = budgetLines.find(b => b.id === e.target.value);
                    setForm({ ...form, ligne_budgetaire_id: e.target.value, compte_debit: bl?.compte_comptable || '' });
                  }}>
                    <option value="">-- Sélectionner --</option>
                    {budgetLines.map(bl => <option key={bl.id} value={bl.id}>{bl.code} - {bl.intitule} ({formatMontant(bl.solde_restant)} restant)</option>)}
                  </select>
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Compte Débité</label>
                    <input className="form-input" value={form.compte_debit} onChange={e => setForm({ ...form, compte_debit: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Compte Crédité</label>
                    <input className="form-input" value={form.compte_credit} onChange={e => setForm({ ...form, compte_credit: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Bénéficiaire</label>
                  <input className="form-input" value={form.beneficiaire} onChange={e => setForm({ ...form, beneficiaire: e.target.value })} />
                </div>
                <div className="grid-3">
                <div className="form-group">
                  <label className="form-label">N° Pièce</label>
                  <input className="form-input" value={form.numero_piece} onChange={e => setForm({ ...form, numero_piece: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Catégorie</label>
                  <input className="form-input" value={form.categorie} onChange={e => setForm({ ...form, categorie: e.target.value })} placeholder="ex: ressources humaines" />
                </div>
                <div className="form-group">
                  <label className="form-label">Entité payeuse</label>
                  <select className="form-select" value={form.entite_payeuse} onChange={e => setForm({ ...form, entite_payeuse: e.target.value })}>
                    <option value="AMUSSU">AMUSSU</option>
                    <option value="REMESS">REMESS</option>
                    <option value="">Autre</option>
                  </select>
                </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Observations</label>
                  <textarea className="form-textarea" value={form.observations} onChange={e => setForm({ ...form, observations: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
