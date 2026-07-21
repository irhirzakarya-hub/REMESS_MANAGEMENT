import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, Paperclip, Edit2, Trash2 } from 'lucide-react';
import api from '../services/api';
import { formatMontant, formatDate, getStatusBadge } from '../utils/formatters';

export default function DocumentsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ titre: '', fournisseur: '', montant: '', numero: '', date_document: '' });

  const load = async () => {
    try {
      const data = await api.getDocuments(id);
      setDocs(data);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [id]);

  const handleEditClick = (d) => {
    setForm({
      titre: d.titre || '',
      fournisseur: d.fournisseur || '',
      montant: d.montant || '',
      numero: d.numero || '',
      date_document: d.date_document || ''
    });
    setEditId(d.id);
    setShowForm(true);
  };

  const handleDelete = async (docId) => {
    if (confirm('Voulez-vous vraiment supprimer ce document ?')) {
      try {
        await api.deleteDocument(docId);
        load();
      } catch (err) { alert(err.message); }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await api.updateDocument(editId, form);
      }
      setShowForm(false);
      setEditId(null);
      load();
    } catch (err) { alert(err.message); }
  };

  const typeIcons = { facture: '🧾', contrat: '📋', bulletin_paie: '💰', recu: '🧾', bon_commande: '📦', releve_bancaire: '🏦', bon_retrait: '📝' };

  if (loading) return <div className="empty-state"><p>Chargement...</p></div>;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button className="btn btn-ghost btn-icon" onClick={() => navigate(`/projects/${id}`)}><ArrowLeft size={18} /></button>
          <div>
            <h1 className="page-title">Pièces Justificatives</h1>
            <p className="page-subtitle">{docs.length} document(s)</p>
          </div>
        </div>
      </div>

      <div className="data-table-container">
        <table className="data-table">
          <thead><tr><th>Type</th><th>N°</th><th>Titre</th><th>Fournisseur</th><th>Montant</th><th>Date</th><th>Opération</th><th>Statut</th><th>Actions</th></tr></thead>
          <tbody>
            {docs.map(d => {
              const st = getStatusBadge(d.statut);
              return (
                <tr key={d.id}>
                  <td>{typeIcons[d.type] || '📄'} <span style={{ textTransform: 'capitalize' }}>{d.type.replace('_', ' ')}</span></td>
                  <td className="mono" style={{ fontSize: '0.78rem' }}>{d.numero || '-'}</td>
                  <td style={{ fontWeight: 500, maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.titre}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{d.fournisseur || '-'}</td>
                  <td className="td-amount">{formatMontant(d.montant)}</td>
                  <td className="td-date">{formatDate(d.date_document)}</td>
                  <td><span className="badge badge-info">{d.operation_id || '-'}</span></td>
                  <td><span className={`badge ${st.className}`}>{st.label}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn btn-primary btn-sm btn-icon" title="Modifier" onClick={() => handleEditClick(d)}><Edit2 size={14} /></button>
                      <button className="btn btn-danger btn-sm btn-icon" title="Supprimer" onClick={() => handleDelete(d.id)}><Trash2 size={14} /></button>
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
          <div className="modal-content" style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <h3>Modifier Document</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowForm(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div className="form-group">
                  <label className="form-label">Titre *</label>
                  <input className="form-input" required value={form.titre} onChange={e => setForm({ ...form, titre: e.target.value })} />
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Numéro</label>
                    <input className="form-input" value={form.numero} onChange={e => setForm({ ...form, numero: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date Document</label>
                    <input className="form-input" type="date" value={form.date_document} onChange={e => setForm({ ...form, date_document: e.target.value })} />
                  </div>
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Fournisseur</label>
                    <input className="form-input" value={form.fournisseur} onChange={e => setForm({ ...form, fournisseur: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Montant</label>
                    <input className="form-input" type="number" step="0.01" value={form.montant} onChange={e => setForm({ ...form, montant: e.target.value })} />
                  </div>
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
