import { useState, useEffect } from 'react';
import api from '../services/api';
import { formatMontant } from '../utils/formatters';

export default function ComptabilitePage() {
  const [tab, setTab] = useState('balance');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [projetId, setProjetId] = useState('');
  const [projets, setProjets] = useState([]);

  useEffect(() => { api.getProjects().then(setProjets).catch(console.error); }, []);

  useEffect(() => {
    setLoading(true);
    const pid = projetId || undefined;
    const fetcher = {
      balance: () => api.getBalance(pid),
      grand_livre: () => api.getGrandLivre(pid),
      cpc: () => api.getCompteResultat(pid),
      bilan: () => api.getBilan(pid),
    }[tab];
    fetcher().then(setData).catch(console.error).finally(() => setLoading(false));
  }, [tab, projetId]);

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Comptabilité</h1>
          <p className="page-subtitle">Plan Comptable Marocain (PCM)</p>
        </div>
        <div className="form-group" style={{ minWidth: 220 }}>
          <select className="form-select" value={projetId} onChange={e => setProjetId(e.target.value)}>
            <option value="">Tous les projets</option>
            {projets.map(p => <option key={p.id} value={p.id}>{p.nom}</option>)}
          </select>
        </div>
      </div>

      <div className="tabs">
        {[
          { key: 'balance', label: 'Balance Générale' },
          { key: 'grand_livre', label: 'Grand Livre' },
          { key: 'cpc', label: 'Compte de Résultat' },
          { key: 'bilan', label: 'Bilan' },
        ].map(t => (
          <button key={t.key} className={`tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>{t.label}</button>
        ))}
      </div>

      {loading ? <div className="empty-state"><p>Chargement...</p></div> : (
        <>
          {tab === 'balance' && <BalanceTable data={data} />}
          {tab === 'grand_livre' && <GrandLivreTable data={data} />}
          {tab === 'cpc' && <CompteResultatView data={data} />}
          {tab === 'bilan' && <BilanView data={data} />}
        </>
      )}
    </div>
  );
}

function BalanceTable({ data }) {
  if (!data || data.length === 0) return <div className="empty-state"><p>Aucune écriture comptable</p></div>;
  const totalD = data.reduce((s, c) => s + c.total_debit, 0);
  const totalC = data.reduce((s, c) => s + c.total_credit, 0);
  return (
    <div className="data-table-container">
      <table className="data-table">
        <thead><tr><th>N° Compte</th><th>Intitulé</th><th>Total Débit</th><th>Total Crédit</th><th>Solde Débiteur</th><th>Solde Créditeur</th></tr></thead>
        <tbody>
          {data.map(c => (
            <tr key={c.numero}>
              <td><span className="badge badge-info mono">{c.numero}</span></td>
              <td style={{ fontWeight: 500 }}>{c.intitule}</td>
              <td className="td-amount">{formatMontant(c.total_debit)}</td>
              <td className="td-amount">{formatMontant(c.total_credit)}</td>
              <td className="td-amount debit">{c.solde_debiteur > 0 ? formatMontant(c.solde_debiteur) : '-'}</td>
              <td className="td-amount credit">{c.solde_crediteur > 0 ? formatMontant(c.solde_crediteur) : '-'}</td>
            </tr>
          ))}
          <tr style={{ background: 'rgba(59, 130, 246, 0.05)', fontWeight: 700 }}>
            <td colSpan={2}>TOTAUX</td>
            <td className="td-amount">{formatMontant(totalD)}</td>
            <td className="td-amount">{formatMontant(totalC)}</td>
            <td className="td-amount">{formatMontant(data.reduce((s, c) => s + c.solde_debiteur, 0))}</td>
            <td className="td-amount">{formatMontant(data.reduce((s, c) => s + c.solde_crediteur, 0))}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function GrandLivreTable({ data }) {
  if (!data || data.length === 0) return <div className="empty-state"><p>Aucune écriture</p></div>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {data.map(compte => (
        <div key={compte.numero} className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <h4><span className="badge badge-info mono" style={{ marginRight: 8 }}>{compte.numero}</span> {compte.intitule}</h4>
            <span className="mono" style={{ fontWeight: 600 }}>Solde: {formatMontant(compte.solde)}</span>
          </div>
          <div className="data-table-container" style={{ border: 'none' }}>
            <table className="data-table">
              <thead><tr><th>Date</th><th>Libellé</th><th>Journal</th><th>Débit</th><th>Crédit</th><th>Solde Cumulé</th></tr></thead>
              <tbody>
                {compte.mouvements.map((m, i) => (
                  <tr key={i}>
                    <td className="td-date">{m.date}</td>
                    <td>{m.libelle}</td>
                    <td><span className="badge badge-default">{m.journal}</span></td>
                    <td className="td-amount debit">{m.debit > 0 ? formatMontant(m.debit) : '-'}</td>
                    <td className="td-amount credit">{m.credit > 0 ? formatMontant(m.credit) : '-'}</td>
                    <td className="td-amount">{formatMontant(m.solde_cumule)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}

function CompteResultatView({ data }) {
  if (!data) return <div className="empty-state"><p>Données non disponibles</p></div>;
  return (
    <div className="grid-2">
      <div className="card">
        <h3 style={{ color: 'var(--red)', marginBottom: '1rem' }}>Charges</h3>
        {data.charges.map(c => (
          <div key={c.numero} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border-color)' }}>
            <span><span className="mono text-muted" style={{ marginRight: 8, fontSize: '0.78rem' }}>{c.numero}</span>{c.intitule}</span>
            <span className="mono" style={{ fontWeight: 500 }}>{formatMontant(c.solde_debiteur)}</span>
          </div>
        ))}
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0', fontWeight: 700, borderTop: '2px solid var(--border-color)', marginTop: '0.5rem' }}>
          <span>Total Charges</span>
          <span className="mono text-red">{formatMontant(data.total_charges)}</span>
        </div>
      </div>
      <div className="card">
        <h3 style={{ color: 'var(--green)', marginBottom: '1rem' }}>Produits</h3>
        {data.produits.map(c => (
          <div key={c.numero} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border-color)' }}>
            <span><span className="mono text-muted" style={{ marginRight: 8, fontSize: '0.78rem' }}>{c.numero}</span>{c.intitule}</span>
            <span className="mono" style={{ fontWeight: 500 }}>{formatMontant(c.solde_crediteur)}</span>
          </div>
        ))}
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0', fontWeight: 700, borderTop: '2px solid var(--border-color)', marginTop: '0.5rem' }}>
          <span>Total Produits</span>
          <span className="mono text-green">{formatMontant(data.total_produits)}</span>
        </div>
      </div>
      <div className="card" style={{ gridColumn: '1 / -1' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3>Résultat Net</h3>
          <div style={{ textAlign: 'right' }}>
            <div className={`mono ${data.type_resultat === 'excedent' ? 'text-green' : 'text-red'}`} style={{ fontSize: '1.5rem', fontWeight: 700 }}>
              {formatMontant(data.resultat_net)}
            </div>
            <span className={`badge ${data.type_resultat === 'excedent' ? 'badge-success' : 'badge-danger'}`}>
              {data.type_resultat === 'excedent' ? 'Excédent' : 'Déficit'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function BilanView({ data }) {
  if (!data) return <div className="empty-state"><p>Données non disponibles</p></div>;

  const renderSection = (title, items, type = 'debit') => (
    <>
      <h4 style={{ color: 'var(--text-muted)', fontSize: '0.78rem', textTransform: 'uppercase', padding: '0.75rem 0 0.35rem', letterSpacing: '0.05em' }}>{title}</h4>
      {items.map(c => (
        <div key={c.numero} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0', borderBottom: '1px solid rgba(148,163,184,0.08)' }}>
          <span><span className="mono text-muted" style={{ marginRight: 6, fontSize: '0.75rem' }}>{c.numero}</span>{c.intitule}</span>
          <span className="mono">{formatMontant(type === 'debit' ? c.solde_debiteur : c.solde_crediteur)}</span>
        </div>
      ))}
    </>
  );

  return (
    <div className="grid-2">
      <div className="card">
        <h3 style={{ color: 'var(--blue)', marginBottom: '0.5rem' }}>ACTIF</h3>
        {renderSection('Actif Immobilisé', data.actif.immobilise)}
        {renderSection('Actif Circulant', data.actif.circulant)}
        {renderSection('Trésorerie', data.actif.tresorerie)}
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0', fontWeight: 700, borderTop: '2px solid var(--border-color)', marginTop: '0.5rem' }}>
          <span>Total Actif</span>
          <span className="mono">{formatMontant(data.actif.total)}</span>
        </div>
      </div>
      <div className="card">
        <h3 style={{ color: 'var(--purple)', marginBottom: '0.5rem' }}>PASSIF</h3>
        {renderSection('Financement Permanent', data.passif.financement_permanent, 'credit')}
        {renderSection('Passif Circulant', data.passif.passif_circulant, 'credit')}
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0', borderBottom: '1px solid rgba(148,163,184,0.08)' }}>
          <span style={{ fontWeight: 500 }}>Résultat Net</span>
          <span className={`mono ${data.passif.resultat >= 0 ? 'text-green' : 'text-red'}`}>{formatMontant(data.passif.resultat)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0', fontWeight: 700, borderTop: '2px solid var(--border-color)', marginTop: '0.5rem' }}>
          <span>Total Passif</span>
          <span className="mono">{formatMontant(data.passif.total)}</span>
        </div>
      </div>
    </div>
  );
}
