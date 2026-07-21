const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');

class JsonManager {
  static readFile(filePath) {
    const fullPath = path.join(DATA_DIR, filePath);
    if (!fs.existsSync(fullPath)) return null;
    const raw = fs.readFileSync(fullPath, 'utf-8');
    return JSON.parse(raw);
  }

  static writeFile(filePath, data) {
    const fullPath = path.join(DATA_DIR, filePath);
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(fullPath, JSON.stringify(data, null, 2), 'utf-8');
  }

  static getUsers() { return this.readFile('users.json')?.users || []; }
  static getProjects() { return this.readFile('projects.json')?.projects || []; }
  static getBudgetLines() { return this.readFile('budget_lines.json')?.budget_lines || []; }
  static getPlanComptable() { return this.readFile('plan_comptable.json')?.plan_comptable || {}; }
  static getSettings() { return this.readFile('settings.json')?.settings || {}; }
  static getAlerts() { return this.readFile('alerts.json')?.alerts || []; }
  static getAuditTrail() { return this.readFile('audit_trail.json')?.audit_trail || []; }
  static getPiecesJustificatives() { return this.readFile('pieces_justificatives.json')?.pieces_justificatives || []; }
  static getEcrituresComptables() { return this.readFile('ecritures_comptables.json')?.ecritures_comptables || []; }

  static getJournalBanque(projetId) {
    return this.readFile(`journal_banque/${projetId}.json`);
  }

  static getJournalCaisse(projetId) {
    return this.readFile(`journal_caisse/${projetId}.json`);
  }

  static saveUsers(users) { this.writeFile('users.json', { users }); }
  static saveProjects(projects) { this.writeFile('projects.json', { projects }); }
  static saveBudgetLines(lines) { this.writeFile('budget_lines.json', { budget_lines: lines }); }
  static saveAlerts(alerts) { this.writeFile('alerts.json', { alerts }); }
  static saveAuditTrail(trail) { this.writeFile('audit_trail.json', { audit_trail: trail }); }
  static savePiecesJustificatives(pj) { this.writeFile('pieces_justificatives.json', { pieces_justificatives: pj }); }
  static saveEcrituresComptables(ec) { this.writeFile('ecritures_comptables.json', { ecritures_comptables: ec }); }

  static saveJournalBanque(projetId, data) {
    this.writeFile(`journal_banque/${projetId}.json`, data);
  }

  static saveJournalCaisse(projetId, data) {
    this.writeFile(`journal_caisse/${projetId}.json`, data);
  }

  static generateId(prefix) {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    return `${prefix}-${timestamp}${random}`;
  }
}

module.exports = JsonManager;
