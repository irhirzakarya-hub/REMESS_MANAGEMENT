const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Ensure upload directories exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// Import services
const JsonManager = require('./services/JsonManager');
const JournalService = require('./services/JournalService');
const ComptabiliteService = require('./services/ComptabiliteService');
const ReportService = require('./services/ReportService');

// ═══════════════════════════════════════════════════════════
// AUTH ROUTES
// ═══════════════════════════════════════════════════════════
app.get('/api/users', (req, res) => {
  res.json(JsonManager.getUsers());
});

app.post('/api/auth/login', (req, res) => {
  const { userId } = req.body;
  const users = JsonManager.getUsers();
  const user = users.find(u => u.id === userId);
  if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });
  user.derniere_connexion = new Date().toISOString();
  JsonManager.saveUsers(users);
  res.json({ user, token: `demo-token-${user.id}` });
});

// ═══════════════════════════════════════════════════════════
// DASHBOARD ROUTES
// ═══════════════════════════════════════════════════════════
app.get('/api/dashboard', (req, res) => {
  try {
    res.json(ReportService.getDashboardData());
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ═══════════════════════════════════════════════════════════
// PROJECTS ROUTES
// ═══════════════════════════════════════════════════════════
app.get('/api/projects', (req, res) => {
  const projects = JsonManager.getProjects();
  const budgetLines = JsonManager.getBudgetLines();

  const enriched = projects.map(p => {
    const lines = budgetLines.filter(bl => bl.projet_id === p.id);
    const totalDepenses = lines.reduce((s, bl) => s + bl.depenses_reelles, 0);
    const taux = p.budget_total > 0 ? (totalDepenses / p.budget_total) * 100 : 0;
    return { ...p, depenses_totales: totalDepenses, taux_execution: Math.round(taux * 10) / 10 };
  });

  res.json(enriched);
});

app.get('/api/projects/:id', (req, res) => {
  const projects = JsonManager.getProjects();
  const projet = projects.find(p => p.id === req.params.id);
  if (!projet) return res.status(404).json({ error: 'Projet non trouvé' });

  const budgetLines = JsonManager.getBudgetLines().filter(bl => bl.projet_id === req.params.id);
  const totalDepenses = budgetLines.reduce((s, bl) => s + bl.depenses_reelles, 0);

  res.json({
    ...projet,
    budget_lines: budgetLines.map(bl => ({
      ...bl,
      solde_restant: bl.budget_prevu - bl.depenses_reelles,
      taux_execution: bl.budget_prevu > 0 ? Math.round((bl.depenses_reelles / bl.budget_prevu) * 1000) / 10 : 0
    })),
    depenses_totales: totalDepenses,
    taux_execution: projet.budget_total > 0 ? Math.round((totalDepenses / projet.budget_total) * 1000) / 10 : 0
  });
});

app.post('/api/projects', (req, res) => {
  const projects = JsonManager.getProjects();
  const id = JsonManager.generateId('PRJ');
  const now = new Date().toISOString();

  const newProject = {
    id,
    nom: req.body.nom,
    description: req.body.description || '',
    bailleur: req.body.bailleur || { id: '', nom: '', pays: '' },
    date_debut: req.body.date_debut,
    date_fin: req.body.date_fin,
    devise: req.body.devise || 'MAD',
    budget_total: parseFloat(req.body.budget_total) || 0,
    responsable_id: req.body.responsable_id || '',
    statut: 'actif',
    numero_convention: req.body.numero_convention || '',
    metadata: { cree_par: req.body.user_id || 'USR-001', date_creation: now, modifie_par: null, date_modification: null }
  };

  projects.push(newProject);
  JsonManager.saveProjects(projects);

  // Initialize empty journals for the new project
  JsonManager.saveJournalBanque(id, {
    projet_id: id,
    banque: req.body.banque || { nom: '', numero_compte: '', rib: '' },
    solde_initial: parseFloat(req.body.solde_initial_banque) || 0,
    operations: []
  });
  JsonManager.saveJournalCaisse(id, {
    projet_id: id,
    solde_initial: parseFloat(req.body.solde_initial_caisse) || 0,
    plafond_caisse: 100000,
    operations: []
  });

  // Default budget lines
  let initialLines = req.body.budget_lines;
  if (!initialLines || !Array.isArray(initialLines)) {
    initialLines = [
      { code: "RH-01", intitule: "Ressources Humaines", categorie: "Personnel", compte_comptable: "6171" },
      { code: "EQ-01", intitule: "Équipement et Matériel", categorie: "Équipement", compte_comptable: "2332" },
      { code: "FM-01", intitule: "Formation et Ateliers", categorie: "Activités", compte_comptable: "6144" },
      { code: "DP-01", intitule: "Déplacements et Missions", categorie: "Déplacements", compte_comptable: "6142" },
      { code: "FB-01", intitule: "Fournitures de Bureau", categorie: "Fonctionnement", compte_comptable: "6125" },
      { code: "CM-01", intitule: "Communication et Visibilité", categorie: "Communication", compte_comptable: "6148" },
      { code: "LY-01", intitule: "Location et Charges", categorie: "Fonctionnement", compte_comptable: "6131" }
    ];
  }

  const allLines = JsonManager.getBudgetLines();
  for (const bl of initialLines) {
    allLines.push({
      id: JsonManager.generateId('BL'),
      projet_id: id,
      code: bl.code || '',
      intitule: bl.intitule,
      categorie: bl.categorie || '',
      budget_prevu: parseFloat(bl.budget_prevu) || 0,
      depenses_reelles: 0,
      compte_comptable: bl.compte_comptable || ''
    });
  }
  JsonManager.saveBudgetLines(allLines);

  res.status(201).json(newProject);
});

app.put('/api/projects/:id', (req, res) => {
  const projects = JsonManager.getProjects();
  const idx = projects.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Projet non trouvé' });

  const updated = {
    ...projects[idx],
    ...req.body,
    id: req.params.id,
    metadata: { ...projects[idx].metadata, modifie_par: req.body.user_id || null, date_modification: new Date().toISOString() }
  };
  projects[idx] = updated;
  JsonManager.saveProjects(projects);
  res.json(updated);
});

// ═══════════════════════════════════════════════════════════
// BUDGET LINES ROUTES
// ═══════════════════════════════════════════════════════════
app.get('/api/budget-lines', (req, res) => {
  let lines = JsonManager.getBudgetLines();
  if (req.query.projet_id) lines = lines.filter(bl => bl.projet_id === req.query.projet_id);
  res.json(lines.map(bl => ({
    ...bl,
    solde_restant: bl.budget_prevu - bl.depenses_reelles,
    taux_execution: bl.budget_prevu > 0 ? Math.round((bl.depenses_reelles / bl.budget_prevu) * 1000) / 10 : 0
  })));
});

app.post('/api/budget-lines', (req, res) => {
  const lines = JsonManager.getBudgetLines();
  const newLine = {
    id: JsonManager.generateId('BL'),
    projet_id: req.body.projet_id,
    code: req.body.code || '',
    intitule: req.body.intitule,
    categorie: req.body.categorie || '',
    budget_prevu: parseFloat(req.body.budget_prevu) || 0,
    depenses_reelles: 0,
    compte_comptable: req.body.compte_comptable || ''
  };
  lines.push(newLine);
  JsonManager.saveBudgetLines(lines);
  res.status(201).json(newLine);
});

app.put('/api/budget-lines/:id', (req, res) => {
  const lines = JsonManager.getBudgetLines();
  const idx = lines.findIndex(bl => bl.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Ligne non trouvée' });
  const updated = { ...lines[idx], ...req.body, id: req.params.id };
  lines[idx] = updated;
  JsonManager.saveBudgetLines(lines);
  res.json(updated);
});

app.delete('/api/budget-lines/:id', (req, res) => {
  const lines = JsonManager.getBudgetLines();
  const idx = lines.findIndex(bl => bl.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Ligne non trouvée' });
  lines.splice(idx, 1);
  JsonManager.saveBudgetLines(lines);
  res.json({ success: true });
});

// ═══════════════════════════════════════════════════════════
// JOURNAL ROUTES
// ═══════════════════════════════════════════════════════════
app.get('/api/journal/:type/:projetId', (req, res) => {
  const { type, projetId } = req.params;
  if (type !== 'banque' && type !== 'caisse') return res.status(400).json({ error: 'Type invalide' });
  const data = JournalService.getJournalWithSolde(projetId, type);
  if (!data) return res.status(404).json({ error: 'Journal non trouvé' });
  res.json(data);
});

app.post('/api/journal/:type/:projetId', (req, res) => {
  try {
    const { type, projetId } = req.params;
    const userId = req.body.user_id || 'USR-003';
    const operation = JournalService.addOperation(projetId, type, req.body, userId);
    res.status(201).json(operation);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/journal/:type/:projetId/:operationId', (req, res) => {
  try {
    const { type, projetId, operationId } = req.params;
    const userId = req.body.user_id || req.query.user_id || 'USR-003';
    const updatedOp = JournalService.updateOperation(projetId, type, operationId, req.body, userId);
    res.json(updatedOp);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/journal/:type/:projetId/:operationId', (req, res) => {
  try {
    const { type, projetId, operationId } = req.params;
    const userId = req.body.user_id || req.query.user_id || 'USR-003';
    JournalService.deleteOperation(projetId, type, operationId, userId);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/journal/:type/:projetId/:operationId/validate', (req, res) => {
  try {
    const { type, projetId, operationId } = req.params;
    const userId = req.body.user_id || 'USR-002';
    const op = JournalService.validateOperation(projetId, type, operationId, userId);
    res.json(op);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/journal/:type/:projetId/:operationId/reject', (req, res) => {
  try {
    const { type, projetId, operationId } = req.params;
    const userId = req.body.user_id || 'USR-002';
    const op = JournalService.rejectOperation(projetId, type, operationId, userId, req.body.motif || '');
    res.json(op);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ═══════════════════════════════════════════════════════════
// DOCUMENTS (PIECES JUSTIFICATIVES) ROUTES
// ═══════════════════════════════════════════════════════════
app.get('/api/documents', (req, res) => {
  let docs = JsonManager.getPiecesJustificatives();
  if (req.query.projet_id) docs = docs.filter(d => d.projet_id === req.query.projet_id);
  if (req.query.operation_id) docs = docs.filter(d => d.operation_id === req.query.operation_id);
  res.json(docs);
});

app.post('/api/documents', (req, res) => {
  const docs = JsonManager.getPiecesJustificatives();
  const newDoc = {
    id: JsonManager.generateId('PJ'),
    type: req.body.type || 'autre',
    numero: req.body.numero || '',
    titre: req.body.titre,
    fichier: req.body.fichier || '',
    format: req.body.format || 'pdf',
    taille_ko: parseInt(req.body.taille_ko) || 0,
    projet_id: req.body.projet_id,
    operation_id: req.body.operation_id || null,
    journal_type: req.body.journal_type || null,
    date_document: req.body.date_document || new Date().toISOString().split('T')[0],
    montant: parseFloat(req.body.montant) || 0,
    fournisseur: req.body.fournisseur || null,
    statut: 'uploade',
    metadata: { uploade_par: req.body.user_id || 'USR-003', date_upload: new Date().toISOString() }
  };

  docs.push(newDoc);
  JsonManager.savePiecesJustificatives(docs);

  // Link to operation if provided
  if (newDoc.operation_id && newDoc.journal_type) {
    const journal = newDoc.journal_type === 'banque'
      ? JsonManager.getJournalBanque(newDoc.projet_id)
      : JsonManager.getJournalCaisse(newDoc.projet_id);

    if (journal) {
      const op = journal.operations.find(o => o.id === newDoc.operation_id);
      if (op) {
        op.pieces_justificatives = op.pieces_justificatives || [];
        op.pieces_justificatives.push(newDoc.id);
        if (newDoc.journal_type === 'banque') {
          JsonManager.saveJournalBanque(newDoc.projet_id, journal);
        } else {
          JsonManager.saveJournalCaisse(newDoc.projet_id, journal);
        }
      }
    }
  }

  res.status(201).json(newDoc);
});

app.put('/api/documents/:id', (req, res) => {
  const docs = JsonManager.getPiecesJustificatives();
  const idx = docs.findIndex(d => d.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Document non trouvé' });
  const updatedDoc = {
    ...docs[idx],
    ...req.body,
    id: req.params.id,
    metadata: { ...docs[idx].metadata, modifie_par: req.body.user_id || req.query.user_id || 'USR-003', date_modification: new Date().toISOString() }
  };
  docs[idx] = updatedDoc;
  JsonManager.savePiecesJustificatives(docs);
  res.json(updatedDoc);
});

app.delete('/api/documents/:id', (req, res) => {
  const docs = JsonManager.getPiecesJustificatives();
  const idx = docs.findIndex(d => d.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Document non trouvé' });
  const doc = docs[idx];
  
  // Unlink from operation if linked
  if (doc.operation_id && doc.journal_type) {
    const journal = doc.journal_type === 'banque' ? JsonManager.getJournalBanque(doc.projet_id) : JsonManager.getJournalCaisse(doc.projet_id);
    if (journal) {
      const op = journal.operations.find(o => o.id === doc.operation_id);
      if (op && op.pieces_justificatives) {
        op.pieces_justificatives = op.pieces_justificatives.filter(id => id !== doc.id);
        doc.journal_type === 'banque' ? JsonManager.saveJournalBanque(doc.projet_id, journal) : JsonManager.saveJournalCaisse(doc.projet_id, journal);
      }
    }
  }

  docs.splice(idx, 1);
  JsonManager.savePiecesJustificatives(docs);
  res.json({ success: true });
});

// ═══════════════════════════════════════════════════════════
// COMPTABILITE ROUTES
// ═══════════════════════════════════════════════════════════
app.get('/api/comptabilite/balance', (req, res) => {
  res.json(ComptabiliteService.getBalanceGenerale(req.query.projet_id || null));
});

app.get('/api/comptabilite/grand-livre', (req, res) => {
  res.json(ComptabiliteService.getGrandLivre(req.query.projet_id || null, req.query.compte || null));
});

app.get('/api/comptabilite/compte-resultat', (req, res) => {
  res.json(ComptabiliteService.getCompteResultat(req.query.projet_id || null));
});

app.get('/api/comptabilite/bilan', (req, res) => {
  res.json(ComptabiliteService.getBilan(req.query.projet_id || null));
});

app.get('/api/comptabilite/plan-comptable', (req, res) => {
  res.json(JsonManager.getPlanComptable());
});

app.get('/api/comptabilite/ecritures', (req, res) => {
  let ecritures = JsonManager.getEcrituresComptables();
  if (req.query.projet_id) ecritures = ecritures.filter(e => e.projet_id === req.query.projet_id);
  if (req.query.journal) ecritures = ecritures.filter(e => e.journal === req.query.journal);
  res.json(ecritures);
});

// ═══════════════════════════════════════════════════════════
// REPORTS ROUTES
// ═══════════════════════════════════════════════════════════
app.get('/api/reports/financier/:projetId', (req, res) => {
  try {
    const periodeId = req.query.periode || 'global';
    res.json(ReportService.getRapportFinancier(req.params.projetId, periodeId));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

const ExcelExportService = require('./services/ExcelExportService');

app.get('/api/reports/export/:projetId', async (req, res) => {
  try {
    const wb = await ExcelExportService.exportProject(req.params.projetId);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="Rapport_Financier_${req.params.projetId}.xlsx"`);
    await wb.xlsx.write(res);
    res.end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ═══════════════════════════════════════════════════════════
// ALERTS ROUTES
// ═══════════════════════════════════════════════════════════
app.get('/api/alerts', (req, res) => {
  let alerts = JsonManager.getAlerts();
  if (req.query.projet_id) alerts = alerts.filter(a => a.projet_id === req.query.projet_id);
  if (req.query.resolue === 'false') alerts = alerts.filter(a => !a.resolue);
  res.json(alerts);
});

app.put('/api/alerts/:id/read', (req, res) => {
  const alerts = JsonManager.getAlerts();
  const alert = alerts.find(a => a.id === req.params.id);
  if (!alert) return res.status(404).json({ error: 'Alerte non trouvée' });
  alert.lue = true;
  JsonManager.saveAlerts(alerts);
  res.json(alert);
});

app.put('/api/alerts/:id/resolve', (req, res) => {
  const alerts = JsonManager.getAlerts();
  const alert = alerts.find(a => a.id === req.params.id);
  if (!alert) return res.status(404).json({ error: 'Alerte non trouvée' });
  alert.resolue = true;
  alert.lue = true;
  JsonManager.saveAlerts(alerts);
  res.json(alert);
});

// ═══════════════════════════════════════════════════════════
// AUDIT TRAIL ROUTES
// ═══════════════════════════════════════════════════════════
app.get('/api/audit', (req, res) => {
  let trail = JsonManager.getAuditTrail();
  if (req.query.projet_id) trail = trail.filter(a => a.projet_id === req.query.projet_id);
  if (req.query.module) trail = trail.filter(a => a.module === req.query.module);
  if (req.query.utilisateur_id) trail = trail.filter(a => a.utilisateur_id === req.query.utilisateur_id);
  trail.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  res.json(trail);
});

// ═══════════════════════════════════════════════════════════
// SEARCH ROUTES
// ═══════════════════════════════════════════════════════════
app.get('/api/search', (req, res) => {
  const { q, type, projet_id, date_from, date_to } = req.query;
  const results = [];
  const query = (q || '').toLowerCase();

  if (!type || type === 'operations') {
    const projects = JsonManager.getProjects();
    for (const projet of projects) {
      if (projet_id && projet.id !== projet_id) continue;
      for (const jType of ['banque', 'caisse']) {
        const journal = jType === 'banque' ? JsonManager.getJournalBanque(projet.id) : JsonManager.getJournalCaisse(projet.id);
        if (!journal) continue;
        for (const op of journal.operations) {
          if (date_from && op.date < date_from) continue;
          if (date_to && op.date > date_to) continue;
          if (query && !op.libelle.toLowerCase().includes(query) && !op.beneficiaire?.toLowerCase().includes(query)) continue;
          results.push({ type: 'operation', journal: jType, projet_nom: projet.nom, ...op });
        }
      }
    }
  }

  if (!type || type === 'projets') {
    const projects = JsonManager.getProjects();
    for (const p of projects) {
      if (projet_id && p.id !== projet_id) continue;
      if (query && !p.nom.toLowerCase().includes(query) && !p.bailleur.nom.toLowerCase().includes(query)) continue;
      results.push({ type: 'projet', ...p });
    }
  }

  if (!type || type === 'documents') {
    const docs = JsonManager.getPiecesJustificatives();
    for (const d of docs) {
      if (projet_id && d.projet_id !== projet_id) continue;
      if (query && !d.titre.toLowerCase().includes(query) && !d.fournisseur?.toLowerCase().includes(query)) continue;
      results.push({ type: 'document', ...d });
    }
  }

  res.json(results.slice(0, 50));
});

// ═══════════════════════════════════════════════════════════
// SETTINGS ROUTES
// ═══════════════════════════════════════════════════════════
app.get('/api/settings', (req, res) => {
  res.json(JsonManager.getSettings());
});

// ═══════════════════════════════════════════════════════════
// START SERVER
// ═══════════════════════════════════════════════════════════
app.listen(PORT, () => {
  console.log(`\n  🏛️  REMESS Financial Management System`);
  console.log(`  📡 API Server running on http://localhost:${PORT}`);
  console.log(`  📁 Data directory: ${path.join(__dirname, 'data')}\n`);
});
