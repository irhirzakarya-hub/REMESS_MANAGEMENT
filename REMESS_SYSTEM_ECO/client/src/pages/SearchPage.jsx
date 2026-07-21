import { useState } from 'react';
import { Search as SearchIcon } from 'lucide-react';
import api from '../services/api';
import { formatMontant, formatDate, getStatusBadge } from '../utils/formatters';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState(false);

  const handleSearch = async (e) => {
    e?.preventDefault();
    const params = {};
    if (query) params.q = query;
    if (type) params.type = type;
    const data = await api.search(params);
    setResults(data);
    setSearched(true);
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">🔍 Recherche Avancée</h1>
          <p className="page-subtitle">Rechercher dans les opérations, projets et documents</p>
        </div>
      </div>

      <form onSubmit={handleSearch} className="filter-bar" style={{ marginBottom: '1.5rem' }}>
        <input className="form-input" style={{ flex: 1, minWidth: 250 }} placeholder="Rechercher par mot-clé..." value={query} onChange={e => setQuery(e.target.value)} />
        <select className="form-select" value={type} onChange={e => setType(e.target.value)}>
          <option value="">Tout</option>
          <option value="operations">Opérations</option>
          <option value="projets">Projets</option>
          <option value="documents">Documents</option>
        </select>
        <button type="submit" className="btn btn-primary"><SearchIcon size={16} /> Rechercher</button>
      </form>

      {searched && (
        <div className="card">
          <p style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>{results.length} résultat(s) trouvé(s)</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {results.map((r, i) => {
              const st = r.statut ? getStatusBadge(r.statut) : null;
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
                  <span className={`badge ${r.type === 'operation' ? 'badge-info' : r.type === 'projet' ? 'badge-success' : 'badge-purple'}`}>{r.type}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500 }}>{r.libelle || r.nom || r.titre}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {r.date && formatDate(r.date)} {r.projet_nom && `• ${r.projet_nom}`} {r.bailleur?.nom && `• ${r.bailleur.nom}`}
                    </div>
                  </div>
                  {(r.debit > 0 || r.credit > 0) && (
                    <span className={`mono ${r.debit > 0 ? 'text-red' : 'text-green'}`} style={{ fontWeight: 600 }}>
                      {r.debit > 0 ? '-' : '+'}{formatMontant(r.debit || r.credit)}
                    </span>
                  )}
                  {r.budget_total && <span className="mono">{formatMontant(r.budget_total)}</span>}
                  {r.montant && !r.debit && <span className="mono">{formatMontant(r.montant)}</span>}
                  {st && <span className={`badge ${st.className}`}>{st.label}</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
