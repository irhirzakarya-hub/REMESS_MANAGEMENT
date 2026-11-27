# REMESS Management (Gestion Financière)

Plateforme web full-stack de pilotage financier, suivi budgétaire et reporting pour projets associatifs et de développement multi-bailleurs (REMESS).

---

## 🚀 Démarrage Rapide (Quick Start)

### 1. Prérequis
- Node.js (v20+)
- MongoDB (`localhost:27017`)
- Redis (`localhost:6379`)

### 2. Démarrer Redis
```bash
cd redis
.\redis-server.exe redis.windows.conf
```

### 3. Démarrer le Backend (API)
```bash
cd API
npm install
npm run dev
```
*Le serveur tourne sur `http://localhost:5000` (Santé : `http://localhost:5000/api/health`).*

### 4. Démarrer le Frontend
```bash
cd frontend
npm install
npm run dev
```
*L'application est accessible sur `http://localhost:5173/`.*

### 5. Compte Administrateur Initial (Seed)
- **Email** : `admin01@example.com`
- **Mot de passe** : `Password123`

---

## 📖 Guide Complet pour les Développeurs
Pour comprendre l'architecture détaillée, le modèle de données financier, le système temps réel (Socket.io + Redis) et la feuille de route, consultez :  
👉 **[DEVELOPER_HANDOVER_GUIDE.md](./DEVELOPER_HANDOVER_GUIDE.md)**
