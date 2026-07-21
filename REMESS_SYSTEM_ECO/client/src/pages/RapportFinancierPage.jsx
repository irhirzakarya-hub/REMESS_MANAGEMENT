import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, AlertTriangle, Download, Calendar, RefreshCw } from 'lucide-react';
import api from '../services/api';
import { formatMontant, formatPercent, getProgressColor } from '../utils/formatters';

export default function RapportFinancierPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [rapport, setRapport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [periode, setPeriode] = useState('global');

  const loadRapport = (periodeId) => {
    setLoading(true);
    api.getRapportFinancier(id, periodeId)
      .then(setRapport)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadRapport(periode); }, [id, periode]);

  const handlePeriodeChange = (e) => {
    setPeriode(e.target.value);
  };

  if (loading) return <div className="empty-state"><p>Génération du rapport financier...</p></div>;
  if (!rapport) return <div className="empty-state"><p>Rapport non disponible</p></div>;

  const renderVariation = (val) => {
    if (val === undefined || val === null || isNaN(val)) return '-';
    const pct = (val * 100).toFixed(1);
    if (val >= 1) return <span style={{ color: 'var(--green)', fontWeight: 600 }}>100%</span>;
    if (val >= 0.7) return <span style={{ color: 'var(--green)' }}>{pct}%</span>;
    if (val >= 0.3) return <span style={{ color: 'var(--orange)' }}>{pct}%</span>;
    if (val > 0) return <span style={{ color: 'var(--red)' }}>{pct}%</span>;
    if (val < 0) return <span style={{ color: 'var(--red)', fontWeight: 700 }}>{pct}%</span>;
    return <span style={{ color: 'var(--text-muted)' }}>-</span>;
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button className="btn btn-ghost btn-icon" onClick={() => navigate(`/projects/${id}`)}><ArrowLeft size={18} /></button>
          <div>
            <h1 className="page-title">Rapport Financier — Annexe VII</h1>
            <p className="page-subtitle">{rapport.projet.nom} • {rapport.projet.bailleur}</p>
          </div>
        </div>
        <div className="page-actions" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <div className="form-group" style={{ margin: 0, minWidth: 220 }}>
            <select className="form-select" value={periode} onChange={handlePeriodeChange} style={{ fontSize: '0.82rem' }}>
              {rapport.periodes_disponibles?.map(p => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>
          <button className="btn btn-outline" onClick={() => loadRapport(periode)}><RefreshCw size={14} /> Actualiser</button>
          <button className="btn btn-primary" onClick={() => window.open(`http://localhost:5000/api/reports/export/${id}`, '_blank')}><Download size={14} /> Excel</button>
          <button className="btn btn-outline" onClick={() => window.print()}><Download size={14} /> PDF</button>
        </div>
      </div>

      {/* Project Info Card */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="grid-4" style={{ fontSize: '0.85rem' }}>
          <div><span className="text-muted" style={{ fontSize: '0.72rem', textTransform: 'uppercase' }}>Contrat</span><div style={{ fontWeight: 600 }}>{rapport.projet.numero_convention}</div></div>
          <div><span className="text-muted" style={{ fontSize: '0.72rem', textTransform: 'uppercase' }}>Période du contrat</span><div>{rapport.projet.date_debut} → {rapport.projet.date_fin}</div></div>
          <div><span className="text-muted" style={{ fontSize: '0.72rem', textTransform: 'uppercase' }}>Période du rapport</span><div style={{ fontWeight: 600, color: 'var(--primary)' }}>{rapport.periode?.date_debut} → {rapport.periode?.date_fin}</div></div>
          <div><span className="text-muted" style={{ fontSize: '0.72rem', textTransform: 'uppercase' }}>Devise</span><div>{rapport.projet.devise}</div></div>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
        <div className="kpi-card kpi-blue"><div className="kpi-label">Budget Total</div><div className="kpi-value" style={{ fontSize: '1.2rem' }}>{formatMontant(rapport.resume.budget_total)}</div></div>
        <div className="kpi-card kpi-orange"><div className="kpi-label">Dépenses Période</div><div className="kpi-value" style={{ fontSize: '1.2rem' }}>{formatMontant(rapport.resume.depenses_periode)}</div></div>
        <div className="kpi-card kpi-green"><div className="kpi-label">Solde Restant</div><div className="kpi-value" style={{ fontSize: '1.2rem' }}>{formatMontant(rapport.resume.solde_restant)}</div></div>
        <div className="kpi-card kpi-purple"><div className="kpi-label">Taux d'Exécution</div><div className="kpi-value" style={{ fontSize: '1.2rem' }}>{rapport.resume.taux_execution_global}%</div></div>
      </div>

      {/* Auto-fill indicator */}
      <div style={{ marginBottom: '1rem', padding: '0.6rem 1rem', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: 8, display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', color: 'var(--green)' }}>
        <RefreshCw size={14} />
        <span><strong>Remplissage automatique</strong> — Ce rapport est généré automatiquement à partir de {rapport.resume.nombre_operations_banque} opérations bancaires et {rapport.resume.nombre_operations_caisse} opérations caisse</span>
      </div>

      {/* Annexe VII Table */}
      <div className="card" style={{ marginBottom: '1.5rem', overflow: 'hidden' }}>
        <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>
          <Calendar size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
          Tableau d'Exécution Budgétaire — Format Annexe VII
        </h3>
        <div className="data-table-container" style={{ border: 'none', overflowX: 'auto' }}>
          <table className="data-table" style={{ fontSize: '0.78rem', minWidth: 1100 }}>
            <thead>
              <tr style={{ background: 'rgba(59, 130, 246, 0.08)' }}>
                <th colSpan={2} style={{ textAlign: 'left', minWidth: 250 }}>
                  {rapport.periode?.label || 'Rapport financier'}
                </th>
                <th colSpan={2} style={{ textAlign: 'center', borderLeft: '2px solid var(--border)' }}>Budget prévu au contrat</th>
                <th style={{ textAlign: 'center', borderLeft: '2px solid var(--border)' }}>Réalloc.</th>
                <th colSpan={2} style={{ textAlign: 'center', borderLeft: '2px solid var(--border)' }}>Dépenses supportées</th>
                <th colSpan={2} style={{ textAlign: 'center', borderLeft: '2px solid var(--border)' }}>Coûts cumulatifs</th>
                <th colSpan={2} style={{ textAlign: 'center', borderLeft: '2px solid var(--border)' }}>Variation</th>
              </tr>
              <tr style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                <th style={{ textAlign: 'left' }}>Code</th>
                <th style={{ textAlign: 'left', minWidth: 200 }}>Dépenses</th>
                <th style={{ textAlign: 'right', borderLeft: '2px solid var(--border)' }}>Coût total (MAD)</th>
                <th style={{ textAlign: 'right' }}>AMUSSU</th>
                <th style={{ textAlign: 'right', borderLeft: '2px solid var(--border)' }}>(r)</th>
                <th style={{ textAlign: 'right', borderLeft: '2px solid var(--border)' }}>N° unités</th>
                <th style={{ textAlign: 'right' }}>Coût (MAD)</th>
                <th style={{ textAlign: 'right', borderLeft: '2px solid var(--border)' }}>Avant rapport</th>
                <th style={{ textAlign: 'right' }}>Total cumulé</th>
                <th style={{ textAlign: 'right', borderLeft: '2px solid var(--border)' }}>Valeur (MAD)</th>
                <th style={{ textAlign: 'right' }}>%</th>
              </tr>
            </thead>
            <tbody>
              {rapport.sections?.map(section => (
                <SectionRows key={section.id} section={section} formatMontant={formatMontant} renderVariation={renderVariation} />
              ))}

              {/* Total Coûts Directs */}
              <tr style={{ background: 'rgba(59, 130, 246, 0.1)', fontWeight: 700, fontSize: '0.82rem' }}>
                <td colSpan={2} style={{ paddingLeft: '0.5rem' }}>Total coûts directs (a)</td>
                <td className="td-amount" style={{ borderLeft: '2px solid var(--border)' }}>{formatMontant(rapport.resume.total_couts_directs)}</td>
                <td className="td-amount">{formatMontant(rapport.resume.total_couts_directs)}</td>
                <td style={{ borderLeft: '2px solid var(--border)' }}></td>
                <td style={{ borderLeft: '2px solid var(--border)' }}></td>
                <td className="td-amount">{formatMontant(rapport.resume.depenses_couts_directs)}</td>
                <td style={{ borderLeft: '2px solid var(--border)' }}></td>
                <td className="td-amount">{formatMontant(rapport.resume.depenses_couts_directs)}</td>
                <td style={{ borderLeft: '2px solid var(--border)' }}></td>
                <td></td>
              </tr>

              {/* Admin Costs */}
              {rapport.resume.couts_administratifs && (
                <tr style={{ fontWeight: 600, fontSize: '0.8rem' }}>
                  <td colSpan={2} style={{ paddingLeft: '0.5rem' }}>Coûts Administratifs (max 7%) (b)</td>
                  <td className="td-amount" style={{ borderLeft: '2px solid var(--border)' }}>{formatMontant(rapport.resume.couts_administratifs.budget_prevu)}</td>
                  <td className="td-amount">{formatMontant(rapport.resume.couts_administratifs.budget_prevu)}</td>
                  <td style={{ borderLeft: '2px solid var(--border)' }}></td>
                  <td style={{ borderLeft: '2px solid var(--border)' }}></td>
                  <td className="td-amount">{formatMontant(rapport.resume.couts_administratifs.depenses)}</td>
                  <td style={{ borderLeft: '2px solid var(--border)' }}></td>
                  <td className="td-amount">{formatMontant(rapport.resume.couts_administratifs.depenses)}</td>
                  <td style={{ borderLeft: '2px solid var(--border)' }}></td>
                  <td></td>
                </tr>
              )}

              {/* Grand Total */}
              <tr style={{ background: 'rgba(139, 92, 246, 0.12)', fontWeight: 800, fontSize: '0.85rem', borderTop: '3px solid var(--primary)' }}>
                <td colSpan={2} style={{ paddingLeft: '0.5rem' }}>Coût Total projet (a+b)</td>
                <td className="td-amount" style={{ borderLeft: '2px solid var(--border)' }}>{formatMontant(rapport.resume.budget_total)}</td>
                <td className="td-amount">{formatMontant(rapport.resume.budget_total)}</td>
                <td style={{ borderLeft: '2px solid var(--border)' }}></td>
                <td style={{ borderLeft: '2px solid var(--border)' }}></td>
                <td className="td-amount">{formatMontant(rapport.resume.depenses_totales)}</td>
                <td style={{ borderLeft: '2px solid var(--border)' }}></td>
                <td className="td-amount" style={{ color: 'var(--primary)' }}>{formatMontant(rapport.resume.depenses_totales)}</td>
                <td className="td-amount" style={{ borderLeft: '2px solid var(--border)' }}>{formatMontant(rapport.resume.solde_restant)}</td>
                <td className="td-amount">{rapport.resume.taux_execution_global}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Alerts */}
      {rapport.alertes.length > 0 && (
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>⚠️ Observations & Alertes</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {rapport.alertes.map((a, i) => (
              <div key={i} className={`alert-card ${a.type === 'depassement' ? 'haute' : 'moyenne'}`}>
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{a.ligne}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{a.message}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Section component for Annexe VII structured view */
function SectionRows({ section, formatMontant, renderVariation }) {
  return (
    <>
      {/* Section Header */}
      <tr style={{ background: 'rgba(59, 130, 246, 0.05)', fontWeight: 700 }}>
        <td colSpan={11} style={{ paddingLeft: '0.5rem', fontSize: '0.82rem', color: 'var(--primary)' }}>
          {section.titre}
        </td>
      </tr>

      {section.sous_sections.map(ss => (
        <SubSectionRows key={ss.code} ss={ss} formatMontant={formatMontant} renderVariation={renderVariation} />
      ))}

      {/* Section Subtotal */}
      <tr style={{ background: 'rgba(0,0,0,0.02)', fontWeight: 600, fontStyle: 'italic', fontSize: '0.8rem' }}>
        <td colSpan={2} style={{ paddingLeft: '0.5rem' }}>Sous-total {section.titre.split('.')[0]}.</td>
        <td className="td-amount" style={{ borderLeft: '2px solid var(--border)' }}>{formatMontant(section.total.budget_prevu)}</td>
        <td className="td-amount">{formatMontant(section.total.budget_prevu)}</td>
        <td style={{ borderLeft: '2px solid var(--border)' }}></td>
        <td style={{ borderLeft: '2px solid var(--border)' }}></td>
        <td className="td-amount" style={{ fontWeight: 700 }}>{formatMontant(section.total.depenses_periode)}</td>
        <td className="td-amount" style={{ borderLeft: '2px solid var(--border)' }}>{section.total.couts_cumulatifs_avant > 0 ? formatMontant(section.total.couts_cumulatifs_avant) : ''}</td>
        <td className="td-amount" style={{ fontWeight: 700 }}>{formatMontant(section.total.couts_cumulatifs_total)}</td>
        <td className="td-amount" style={{ borderLeft: '2px solid var(--border)' }}>{formatMontant(section.total.variation_valeur)}</td>
        <td></td>
      </tr>
    </>
  );
}

function SubSectionRows({ ss, formatMontant, renderVariation }) {
  if (ss.lignes.length === 0) return null;

  return (
    <>
      {ss.lignes.length > 1 && (
        <tr style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          <td colSpan={11} style={{ paddingLeft: '1rem', fontStyle: 'italic' }}>{ss.titre}</td>
        </tr>
      )}
      {ss.lignes.map(l => (
        <tr key={l.id}>
          <td style={{ paddingLeft: '1.2rem', fontWeight: 500 }}>
            <span className="badge badge-info" style={{ fontSize: '0.7rem', padding: '1px 6px' }}>{l.code}</span>
          </td>
          <td style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={l.intitule}>
            {l.intitule}
          </td>
          <td className="td-amount" style={{ borderLeft: '2px solid var(--border)' }}>{formatMontant(l.budget_prevu)}</td>
          <td className="td-amount">{formatMontant(l.budget_amussu)}</td>
          <td className="td-amount" style={{ borderLeft: '2px solid var(--border)', color: 'var(--text-muted)' }}>{l.reallocation || ''}</td>
          <td className="td-amount" style={{ borderLeft: '2px solid var(--border)' }}>{l.nbre_unites_reel > 0 ? l.nbre_unites_reel : ''}</td>
          <td className="td-amount" style={{ fontWeight: l.depenses_periode > 0 ? 600 : 400 }}>
            {l.depenses_periode > 0 ? formatMontant(l.depenses_periode) : '-'}
          </td>
          <td className="td-amount" style={{ borderLeft: '2px solid var(--border)' }}>
            {l.couts_cumulatifs_avant > 0 ? formatMontant(l.couts_cumulatifs_avant) : '-'}
          </td>
          <td className="td-amount" style={{ fontWeight: l.couts_cumulatifs_total > 0 ? 600 : 400 }}>
            {l.couts_cumulatifs_total > 0 ? formatMontant(l.couts_cumulatifs_total) : '-'}
          </td>
          <td className="td-amount" style={{ borderLeft: '2px solid var(--border)' }}>
            <span style={{ color: l.variation_valeur < 0 ? 'var(--red)' : l.variation_valeur < l.budget_prevu * 0.1 ? 'var(--orange)' : 'var(--text-secondary)' }}>
              {formatMontant(l.variation_valeur)}
            </span>
          </td>
          <td className="td-amount">
            {l.budget_prevu > 0 ? renderVariation(l.variation_pourcent) : '-'}
          </td>
        </tr>
      ))}
    </>
  );
}
