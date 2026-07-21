export function formatMontant(amount, devise = 'MAD') {
  if (amount == null || isNaN(amount)) return '0,00 ' + devise;
  return new Intl.NumberFormat('fr-MA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount) + ' ' + devise;
}

export function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function formatPercent(value) {
  if (value == null || isNaN(value)) return '0%';
  return `${Math.round(value * 10) / 10}%`;
}

export function getProgressColor(percent) {
  if (percent > 100) return 'red';
  if (percent > 85) return 'orange';
  return 'green';
}

export function getStatusBadge(statut) {
  const map = {
    valide: { label: 'Validé', className: 'badge-success' },
    validee: { label: 'Validée', className: 'badge-success' },
    en_attente: { label: 'En attente', className: 'badge-warning' },
    rejete: { label: 'Rejeté', className: 'badge-danger' },
    brouillon: { label: 'Brouillon', className: 'badge-default' },
    actif: { label: 'Actif', className: 'badge-success' },
    termine: { label: 'Terminé', className: 'badge-default' },
    suspendu: { label: 'Suspendu', className: 'badge-warning' },
    archive: { label: 'Archivé', className: 'badge-default' },
    verifie: { label: 'Vérifié', className: 'badge-success' },
    uploade: { label: 'Uploadé', className: 'badge-info' },
  };
  return map[statut] || { label: statut, className: 'badge-default' };
}

export function getAlertSeverityClass(severite) {
  return { haute: 'haute', moyenne: 'moyenne', basse: 'basse' }[severite] || 'basse';
}

export function getAlertTypeLabel(type) {
  const map = {
    depassement_budget: 'Dépassement budget',
    sous_consommation: 'Sous-consommation',
    operation_sans_justificatif: 'Justificatif manquant',
    fin_projet_proche: 'Fin de projet proche',
    budget_presque_epuise: 'Budget presque épuisé',
    ligne_non_utilisee: 'Ligne non utilisée',
    seuil_caisse: 'Seuil caisse',
  };
  return map[type] || type;
}

export const ROLE_COLORS = {
  administrateur: '#3b82f6',
  directeur_financier: '#8b5cf6',
  comptable: '#10b981',
  chef_projet: '#f59e0b',
  observateur: '#64748b',
};

export const ROLE_LABELS = {
  administrateur: 'Administrateur',
  directeur_financier: 'Directeur Financier',
  comptable: 'Comptable',
  chef_projet: 'Chef de Projet',
  observateur: 'Observateur',
};
