import { useState, useEffect } from 'react';
import api from '../services/api';

export default function SettingsPage() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { api.getSettings().then(setSettings).catch(console.error).finally(() => setLoading(false)); }, []);

  if (loading) return <div className="empty-state"><p>Chargement...</p></div>;
  if (!settings) return <div className="empty-state"><p>Erreur de chargement</p></div>;

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">⚙️ Paramètres</h1>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Informations de l'Association</h3>
          {[
            ['Nom', settings.association?.nom],
            ['Nom Complet', settings.association?.nom_complet],
            ['Adresse', settings.association?.adresse],
            ['Téléphone', settings.association?.telephone],
            ['Email', settings.association?.email],
            ['ICE', settings.association?.ice],
            ['RC', settings.association?.rc],
          ].map(([label, value]) => (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border-color)' }}>
              <span className="text-muted">{label}</span>
              <span style={{ fontWeight: 500 }}>{value || '-'}</span>
            </div>
          ))}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Seuils d'Alertes</h3>
          {[
            ['Dépassement budget (%)', settings.seuils_alertes?.depassement_budget_pourcent],
            ['Sous-consommation (%)', settings.seuils_alertes?.sous_consommation_pourcent],
            ['Jours avant fin projet', settings.seuils_alertes?.jours_avant_fin_projet],
            ['Jours sans justificatif', settings.seuils_alertes?.operation_sans_justificatif_jours],
            ['Budget épuisé (%)', settings.seuils_alertes?.budget_presque_epuise_pourcent],
          ].map(([label, value]) => (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border-color)' }}>
              <span className="text-muted">{label}</span>
              <span className="mono" style={{ fontWeight: 600 }}>{value}</span>
            </div>
          ))}

          <h3 style={{ margin: '1.5rem 0 1rem', fontSize: '1rem' }}>Configuration</h3>
          {[
            ['Devise par défaut', settings.devise_par_defaut],
            ['Exercice fiscal', `${settings.exercice_fiscal?.debut} → ${settings.exercice_fiscal?.fin}`],
            ['Plafond caisse', `${settings.plafond_caisse?.toLocaleString()} MAD`],
            ['Formats export', settings.formats_export?.join(', ').toUpperCase()],
          ].map(([label, value]) => (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border-color)' }}>
              <span className="text-muted">{label}</span>
              <span style={{ fontWeight: 500 }}>{value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card" style={{ marginTop: '1rem', textAlign: 'center', padding: '2rem' }}>
        <span className="badge badge-warning" style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}>
          ⚡ Prototype — Les paramètres sont en lecture seule dans cette version de démonstration
        </span>
      </div>
    </div>
  );
}
