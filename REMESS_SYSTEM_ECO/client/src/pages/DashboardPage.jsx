import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Wallet, FolderKanban, AlertTriangle, ArrowRight } from 'lucide-react';
import api from '../services/api';
import { formatMontant, formatDate, getStatusBadge } from '../utils/formatters';

const CHART_COLORS = ['#3b82f6', '#8b5cf6', '#14b8a6', '#f59e0b', '#ef4444', '#06b6d4'];

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.getDashboard().then(d => { setData(d); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="empty-state"><p>Chargement du tableau de bord...</p></div>;
  if (!data) return <div className="empty-state"><p>Erreur de chargement</p></div>;

  const { kpis, graphiques, operations_recentes, alertes_recentes } = data;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Tableau de Bord</h1>
          <p className="page-subtitle">Vue d'ensemble de la gestion financière</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid-4" style={{ marginBottom: '1.5rem' }}>
        <div className="kpi-card kpi-blue">
          <div className="kpi-label"><Wallet size={14} style={{ marginRight: 4, verticalAlign: -2 }} />Budget Total</div>
          <div className="kpi-value">{formatMontant(kpis.budget_total)}</div>
          <div className="kpi-sub">{kpis.projets_actifs} projets actifs</div>
        </div>
        <div className="kpi-card kpi-orange">
          <div className="kpi-label"><TrendingUp size={14} style={{ marginRight: 4, verticalAlign: -2 }} />Dépenses Totales</div>
          <div className="kpi-value">{formatMontant(kpis.depenses_totales)}</div>
          <div className="kpi-sub">Taux d'exécution: {kpis.taux_execution_moyen}%</div>
        </div>
        <div className="kpi-card kpi-green">
          <div className="kpi-label"><Wallet size={14} style={{ marginRight: 4, verticalAlign: -2 }} />Solde Restant</div>
          <div className="kpi-value">{formatMontant(kpis.solde_restant)}</div>
          <div className="kpi-sub">{(100 - kpis.taux_execution_moyen).toFixed(1)}% du budget</div>
        </div>
        <div className="kpi-card kpi-purple">
          <div className="kpi-label"><FolderKanban size={14} style={{ marginRight: 4, verticalAlign: -2 }} />Projets</div>
          <div className="kpi-value">{kpis.projets_actifs}</div>
          <div className="kpi-sub">{kpis.alertes_non_resolues} alertes actives</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid-2" style={{ marginBottom: '1.5rem' }}>
        <div className="chart-card">
          <div className="chart-title">📊 Évolution des Dépenses Mensuelles</div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={graphiques.depenses_mensuelles}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
              <XAxis dataKey="mois" tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={v => `${(v/1000).toFixed(0)}K`} />
              <Tooltip
                contentStyle={{ background: '#1e293b', border: '1px solid rgba(148,163,184,0.2)', borderRadius: 10, color: '#f8fafc' }}
                formatter={(v) => [formatMontant(v), 'Dépenses']}
              />
              <Bar dataKey="montant" fill="url(#blueGrad)" radius={[6, 6, 0, 0]} />
              <defs>
                <linearGradient id="blueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" />
                  <stop offset="100%" stopColor="#2563eb" />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <div className="chart-title">🍩 Répartition Budget par Projet</div>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={graphiques.budget_par_projet} dataKey="budget" nameKey="nom" cx="50%" cy="50%"
                   innerRadius={60} outerRadius={100} paddingAngle={3} label={({ nom, percent }) => `${nom} (${(percent * 100).toFixed(0)}%)`}
                   labelLine={{ stroke: '#64748b' }}>
                {graphiques.budget_par_projet.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid rgba(148,163,184,0.2)', borderRadius: 10, color: '#f8fafc' }}
                       formatter={(v) => formatMontant(v)} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Section */}
      <div className="grid-2">
        {/* Recent Operations */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1rem' }}>Dernières Opérations</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/projects')}>
              Voir tout <ArrowRight size={14} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {operations_recentes.map(op => {
              const status = getStatusBadge(op.statut);
              return (
                <div key={op.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.6rem 0', borderBottom: '1px solid var(--border-color)' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{op.libelle}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatDate(op.date)} • {op.projet}</div>
                  </div>
                  <div style={{ textAlign: 'right', marginLeft: '1rem' }}>
                    <div className={`mono ${op.type === 'debit' ? 'text-red' : 'text-green'}`} style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                      {op.type === 'debit' ? '-' : '+'}{formatMontant(op.montant)}
                    </div>
                    <span className={`badge ${status.className}`}>{status.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Alerts */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1rem' }}>🔔 Alertes Actives</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/alerts')}>
              Voir tout <ArrowRight size={14} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {alertes_recentes.length === 0 && <p className="text-muted" style={{ textAlign: 'center', padding: '1rem' }}>Aucune alerte active ✅</p>}
            {alertes_recentes.map(a => (
              <div key={a.id} className={`alert-card ${a.severite}`}>
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 500 }}>{a.message}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>{formatDate(a.date_creation)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
