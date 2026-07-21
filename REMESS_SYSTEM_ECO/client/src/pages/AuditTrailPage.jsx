import { useState, useEffect } from 'react';
import { ShieldCheck } from 'lucide-react';
import api from '../services/api';
import { formatDateTime } from '../utils/formatters';

const ACTION_COLORS = { creation: 'badge-success', validation: 'badge-info', modification: 'badge-warning', suppression: 'badge-danger', rejet: 'badge-danger', upload: 'badge-purple' };

export default function AuditTrailPage() {
  const [trail, setTrail] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterModule, setFilterModule] = useState('');

  useEffect(() => { api.getAuditTrail().then(setTrail).catch(console.error).finally(() => setLoading(false)); }, []);

  const modules = [...new Set(trail.map(t => t.module))];
  const filtered = filterModule ? trail.filter(t => t.module === filterModule) : trail;

  if (loading) return <div className="empty-state"><p>Chargement...</p></div>;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Audit Trail</h1>
          <p className="page-subtitle">{trail.length} enregistrement(s)</p>
        </div>
        <select className="form-select" style={{ width: 200 }} value={filterModule} onChange={e => setFilterModule(e.target.value)}>
          <option value="">Tous les modules</option>
          {modules.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>

      <div className="data-table-container">
        <table className="data-table">
          <thead><tr><th>Date/Heure</th><th>Utilisateur</th><th>Action</th><th>Module</th><th>Description</th><th>Entité</th></tr></thead>
          <tbody>
            {filtered.map(t => (
              <tr key={t.id}>
                <td className="td-date">{formatDateTime(t.timestamp)}</td>
                <td style={{ fontWeight: 500 }}>{t.utilisateur_nom}</td>
                <td><span className={`badge ${ACTION_COLORS[t.action] || 'badge-default'}`}>{t.action}</span></td>
                <td><span className="badge badge-default">{t.module}</span></td>
                <td style={{ maxWidth: 350, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.description}</td>
                <td className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t.entite_id}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
