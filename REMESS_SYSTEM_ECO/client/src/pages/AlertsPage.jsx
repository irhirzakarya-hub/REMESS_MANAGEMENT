import { useState, useEffect } from 'react';
import { Bell, AlertTriangle, CheckCircle } from 'lucide-react';
import api from '../services/api';
import { formatDate, getAlertSeverityClass, getAlertTypeLabel } from '../utils/formatters';

export default function AlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const load = () => api.getAlerts().then(setAlerts).catch(console.error).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const handleResolve = async (id) => { await api.resolveAlert(id); load(); };

  const filtered = filter === 'all' ? alerts : filter === 'active' ? alerts.filter(a => !a.resolue) : alerts.filter(a => a.resolue);

  if (loading) return <div className="empty-state"><p>Chargement...</p></div>;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">🔔 Alertes & Notifications</h1>
          <p className="page-subtitle">{alerts.filter(a => !a.resolue).length} alerte(s) active(s)</p>
        </div>
      </div>

      <div className="tabs" style={{ marginBottom: '1rem' }}>
        <button className={`tab ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>Toutes ({alerts.length})</button>
        <button className={`tab ${filter === 'active' ? 'active' : ''}`} onClick={() => setFilter('active')}>Actives ({alerts.filter(a => !a.resolue).length})</button>
        <button className={`tab ${filter === 'resolved' ? 'active' : ''}`} onClick={() => setFilter('resolved')}>Résolues ({alerts.filter(a => a.resolue).length})</button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {filtered.length === 0 && <div className="empty-state"><Bell size={40} /><p>Aucune alerte</p></div>}
        {filtered.map(a => (
          <div key={a.id} className={`alert-card ${getAlertSeverityClass(a.severite)}`} style={{ opacity: a.resolue ? 0.5 : 1 }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span className={`badge ${a.severite === 'haute' ? 'badge-danger' : 'badge-warning'}`} style={{ marginBottom: 4 }}>{a.severite}</span>
                  <span className="badge badge-info" style={{ marginLeft: 4 }}>{getAlertTypeLabel(a.type)}</span>
                </div>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{formatDate(a.date_creation)}</span>
              </div>
              <p style={{ marginTop: '0.5rem', fontSize: '0.9rem', fontWeight: 500 }}>{a.message}</p>
              {a.details && (
                <div style={{ marginTop: '0.35rem', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  {a.details.budget_prevu && <span>Budget: {a.details.budget_prevu?.toLocaleString()} MAD • </span>}
                  {a.details.depenses_reelles && <span>Dépenses: {a.details.depenses_reelles?.toLocaleString()} MAD</span>}
                  {a.details.jours_restants && <span>{a.details.jours_restants} jours restants</span>}
                  {a.details.jours_sans_pj && <span>{a.details.jours_sans_pj} jours sans justificatif</span>}
                </div>
              )}
            </div>
            {!a.resolue && (
              <button className="btn btn-success btn-sm" onClick={() => handleResolve(a.id)} title="Marquer comme résolu">
                <CheckCircle size={14} /> Résoudre
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
