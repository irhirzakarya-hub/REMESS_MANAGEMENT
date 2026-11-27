# 📘 REMESS Management — Developer Handover & Architecture Guide
> **Document de Passation Technique & Guide d'Architecture pour Développeurs**  
> **دليل التسليم التقني والهندسي للمطورين**

Bienvenue sur le projet **REMESS Management** (précédemment codé sous le nom *Ez Kra*). Ce document complet est rédigé pour permettre à tout nouveau développeur de comprendre le projet de A à Z en moins d'une heure, de le lancer localement sans friction, de comprendre la logique métier financière, et de continuer le développement en toute sérénité.

---

## 📑 Sommaire
1. [Vue d'ensemble & Objectif Métier](#1-vue-densemble--objectif-métier)
2. [Stack Technique Complète](#2-stack-technique-complète)
3. [Arborescence du Projet & Rôle des Dossiers](#3-arborescence-du-projet--rôle-des-dossiers)
4. [Installation & Démarrage Local (Guide Pas à Pas)](#4-installation--démarrage-local-guide-pas-à-pas)
5. [Variables d'Environnement (.env)](#5-variables-denvironnement-env)
6. [Architecture Backend (API) & Flux de Données](#6-architecture-backend-api--flux-de-données)
7. [Architecture Frontend (React / Vite)](#7-architecture-frontend-react--vite)
8. [Logique Métier & Modèle de Données Financier](#8-logique-métier--modèle-de-données-financier)
9. [Système Temps Réel (WebSockets + Redis)](#9-système-temps-réel-websockets--redis)
10. [Sécurité, Authentification & Permissions](#10-sécurité-authentification--permissions)
11. [Export Excel (Annexe VII) & Reporting](#11-export-excel-annexe-vii--reporting)
12. [Assistant IA Gemini](#12-assistant-ia-gemini)
13. [Feuille de Route (Roadmap) & Tâches à Venir](#13-feuille-de-route-roadmap--tâches-à-venir)
14. [Pièges Courants & Dépannage (Troubleshooting)](#14-pièges-courants--dépannage-troubleshooting)

---

## 1. Vue d'ensemble & Objectif Métier

### C'est quoi REMESS Management ?
**REMESS Management** est une plateforme SaaS de **pilotage financier et de gestion de projets de développement / associatifs multi-bailleurs**. 

Dans les projets de subventions internationales (Union Européenne, AFD, Banque Mondiale, PNUD, GIZ, etc.), la gestion comptable classique ne suffit pas : il faut suivre les budgets par **lignes budgétaires précises**, par **tranches de financement débloquées**, et générer des rapports stricts exigés par les bailleurs (notamment l'**Annexe VII**).

### Ce que fait l'application :
- 📁 **Portefeuille de projets** : Suivi des durées, budgets globaux, avancement.
- 🤝 **Bailleurs de fonds & Bénéficiaires** : Gestion des partenaires institutionnels.
- 🏦 **Comptes Bancaires & Trésorerie** : Suivi des comptes et rapprochement bancaire.
- 💶 **Gestion Budgétaire & Opérations** :
  - Enregistrement des tranches de subventions reçues.
  - Découpage en lignes budgétaires thématiques.
  - Journal complet des opérations de dépenses et recettes (avec justificatifs).
  - Gestion des transferts budgétaires entre lignes.
  - Calcul instantané des taux d'exécution et des reliquats disponibles.
- 📊 **Tableaux de bord & Analytics** : Graphiques d'évolution budgétaire, alertes de dépassement.
- 📑 **Export Annexe VII** : Génération automatisée des rapports Excel de dépenses prêts pour audit.
- 🤖 **Assistant IA (Gemini)** : Chatbot contextuel multilingue d'orientation dans l'application.
- 🌐 **Multilingue natif** : Français, Arabe (avec support complet du sens de lecture RTL), et Anglais.

---

## 2. Stack Technique Complète

### Backend (`/API`)
- **Runtime** : Node.js (v20+ / v24 compatible)
- **Framework** : Express 5 (`express@^5.2.1`)
- **Base de données principale** : MongoDB (`mongoose@^9.0.1`)
- **Cache & Message Broker** : Redis (`ioredis@^6.0.0`) + `@socket.io/redis-adapter`
- **Temps réel** : Socket.io 4 (`socket.io@^4.8.1`)
- **Sécurité** : `helmet`, `bcryptjs`, `jsonwebtoken`, `express-mongo-sanitize`, `express-rate-limit` + `rate-limit-redis`
- **Validation** : Joi (`joi@^18.0.2`)
- **Traitement de fichiers & Excel** : `multer`, `multer-gridfs-storage`, `xlsx`, `exceljs`
- **Intelligence Artificielle** : Google Gemini API (`@google/genai` / API REST)

### Frontend (`/frontend`)
- **Framework** : React 19 (`react@^19.2.7`) + Vite 8 (`vite@^8.1.1`)
- **Routage** : React Router v7 (`react-router-dom@^7.18.1`)
- **Gestion d'état** :
  - État serveur : TanStack Query v5 (`@tanstack/react-query`)
  - État client global : Zustand v5 (`zustand@^5.0.14`)
- **Formulaires & Validations** : `react-hook-form` + `zod` + `@hookform/resolvers`
- **Animations & UI** : Framer Motion (`framer-motion`), Lucide Icons (`lucide-react`), Sonner Toasts (`sonner`)
- **Graphiques** : Recharts (`recharts@^3.10.0`)
- **Internationalisation** : `i18next`, `react-i18next`, `i18next-browser-languagedetector`
- **Export Client** : `file-saver`, `exceljs`

---

## 3. Arborescence du Projet & Rôle des Dossiers

```
ez_kra/
├── API/                          # Backend Express & logique métier
│   ├── config/                   # Configurations DB alternatives / legacy
│   ├── core/                     # Fondations transversales (Architecture hexagonale légère)
│   │   ├── auth/                 # Hachage mot de passe & tokens
│   │   ├── db/                   # Connexions MongoDB (Mongoose) et Redis (ioredis)
│   │   ├── errors/               # Types d'erreurs (AppError, ValidationError...) & handler global
│   │   ├── middleware/           # Auth loader, rate limiter, async handler, i18n
│   │   ├── response/             # Standardisation des réponses API (res.sendSuccess...)
│   │   ├── security/             # Sanitization contre injections
│   │   └── services/             # Socket.io emitter service
│   ├── modules/                  # Modules découpés par domaine métier
│   │   ├── assistant/            # Assistant IA Gemini
│   │   ├── auth/                 # Login, refresh tokens, déconnexion, denylist
│   │   ├── bailleurs/            # Gestion des bailleurs de fonds (alias / modules)
│   │   ├── bankAccounts/         # Comptes bancaires (RIB, banques, soldes)
│   │   ├── beneficiaries/        # Bénéficiaires / partenaires subventionnés
│   │   ├── categories/           # Catégories de dépenses
│   │   ├── dashboard/            # Statistiques agrégées du dashboard
│   │   ├── files/                # Gestion des pièces jointes et uploads
│   │   ├── finance/              # ⭐️ Cœur financier : BudgetLines, Tranches, Operations
│   │   ├── integrations/         # Intégrations externes (Google Sheets sync)
│   │   ├── language/             # Préférence de langue utilisateur
│   │   ├── logs/                 # Traçabilité & logs d'audit des actions
│   │   ├── notifications/        # Notifications internes
│   │   ├── projects/             # Portefeuille de projets
│   │   └── users/                # Utilisateurs, rôles et permissions
│   ├── scripts/                  # Scripts de migration et d'injection de données (Seeds)
│   ├── app.js                    # Initialisation Express, middlewares et montage des routes
│   ├── server.js                 # Point d'entrée HTTP + WebSockets + Redis Adapter
│   └── seed.js                   # Script d'initialisation de base (admin, démos)
│
├── frontend/                     # Application Single Page React (Vite)
│   ├── public/                   # Fichiers statiques et locales
│   │   └── locales/              # Traductions : ar/ (arabe), en/ (anglais), fr/ (français)
│   ├── src/
│   │   ├── core/                 # Couche technique transverse
│   │   │   ├── api/client.js     # Client HTTP (fetchClient) avec refresh auto des tokens
│   │   │   ├── providers/        # SocketProvider (écoute des db_changed pour React Query)
│   │   │   ├── store/            # Stores Zustand (useAppStore, useSettingsStore)
│   │   │   └── utils/            # Contrôle d'accès & permissions UI (permissions.js)
│   │   ├── modules/              # Écrans et composants découpés par domaine
│   │   │   ├── assistant/        # Widget de chat flottant avec l'IA
│   │   │   ├── auth/             # Pages Login, AuthContext, ProtectedRoute
│   │   │   ├── bailleurs/        # Annuaire et fiches des bailleurs
│   │   │   ├── bankAccounts/     # Vue des comptes bancaires
│   │   │   ├── beneficiaries/    # Gestion des bénéficiaires
│   │   │   ├── categories/       # Gestion des catégories budgétaires
│   │   │   ├── dashboard/        # Vue analytique principale
│   │   │   ├── finance/          # Écrans BudgetLines, Operations, Tranches, Modales
│   │   │   ├── logs/             # Consultation des logs d'audit
│   │   │   ├── projects/         # Cartes projets, détails projet, modales
│   │   │   ├── reports/          # Génération et export des rapports
│   │   │   └── users/            # Gestion des utilisateurs et rôles
│   │   ├── shared/               # Composants réutilisables (Modal, DataTable, AnimatedCard...)
│   │   ├── App.jsx               # Routeur principal & Layout avec Sidebar / Header
│   │   ├── i18n.js               # Configuration du moteur de traduction
│   │   └── main.jsx              # Point d'entrée React
│   └── vite.config.js            # Configuration Vite avec alias '@' -> 'src/'
│
├── redis/                        # Binaire Redis autonome pour Windows (redis-server.exe)
├── map-widget/                   # Widget cartographique Leaflet du Maroc
└── package.json / .gitignore     # Fichiers de configuration racine
```

---

## 4. Installation & Démarrage Local (Guide Pas à Pas)

### Prérequis
- **Node.js** v20 ou supérieur (`node -v`)
- **MongoDB** installé localement et démarré sur le port `27017`
- **Redis** démarré sur le port `6379` (soit via le dossier `/redis`, soit via WSL / Docker / Service Windows)

---

### Étape 1 : Démarrer MongoDB
Vérifiez que le service MongoDB tourne :
```powershell
# Sur Windows :
net start MongoDB
# Ou vérifiez le port 27017 :
Test-NetConnection -ComputerName localhost -Port 27017
```

---

### Étape 2 : Démarrer Redis
Si Redis n'est pas déjà un service système, utilisez le binaire portable inclus dans le projet :
```powershell
cd redis
.\redis-server.exe redis.windows.conf
```
*Port par défaut : `6379`.*

---

### Étape 3 : Installer & Configurer le Backend
```powershell
cd API
npm install
```
Créez ou vérifiez le fichier `API/.env` :
```env
MONGODB_URI=mongodb://localhost:27017/ez_kra
PORT=5000
JWT_SECRET=votre_cle_secrete_jwt_robuste
GEMINI_API_KEY=votre_cle_api_google_studio
GEMINI_MODEL=gemini-2.5-flash
ASSISTANT_RATE_LIMIT=30
```

#### *(Optionnel)* Injecter les données de test (Seed) :
```powershell
node seed.js
```
> **Compte administrateur créé par le seed :**
> - **Email** : `admin01@example.com`
> - **Mot de passe** : `Password123`

#### Démarrer l'API :
```powershell
npm run dev
```
Le serveur démarrera sur **`http://localhost:5000`** (ou le port défini dans `.env`).  
Vérifiez la santé sur : `http://localhost:5000/api/health`.

---

### Étape 4 : Installer & Démarrer le Frontend
Ouvrez un nouveau terminal :
```powershell
cd frontend
npm install
```
Créez ou vérifiez le fichier `frontend/.env` :
```env
VITE_API_URL=http://localhost:5000/api
VITE_WS_URL=http://localhost:5000
```
#### Lancer le serveur de développement :
```powershell
npm run dev
```
L'application est accessible sur : **`http://localhost:5173/`**.

---

## 5. Variables d'Environnement (.env)

### ⚠️ Sécurité importante
Les fichiers `.env` et `credentials.json` sont protégés par `.gitignore` et ne doivent **JAMAIS** être envoyés sur GitHub.

### Variables Backend (`API/.env`)
| Variable | Description | Exemple / Défaut |
| :--- | :--- | :--- |
| `MONGODB_URI` | Chaîne de connexion MongoDB | `mongodb://localhost:27017/ez_kra` |
| `PORT` | Port d'écoute du serveur Express | `5000` |
| `JWT_SECRET` | Clé secrète de signature des tokens JWT | `mysecretkey1231` |
| `GEMINI_API_KEY` | Clé Google AI Studio pour le bot assistant | *(Clé Google Gemini)* |
| `GEMINI_MODEL` | Modèle Gemini utilisé | `gemini-2.5-flash` |
| `ASSISTANT_RATE_LIMIT`| Requêtes max autorisées par minute | `30` |
| `REDIS_URL` | *(Optionnel)* URL de connexion Redis | `redis://127.0.0.1:6379` |

### Variables Frontend (`frontend/.env`)
| Variable | Description | Exemple / Défaut |
| :--- | :--- | :--- |
| `VITE_API_URL` | URL de base de l'API REST | `http://localhost:5000/api` |
| `VITE_WS_URL` | URL de base du serveur WebSocket | `http://localhost:5000` |

---

## 6. Architecture Backend (API) & Flux de Données

Le backend utilise une architecture modulaire propre :
```
Requête HTTP 
   │
   ▼
[app.js] ──> Middlewares Globaux (Helmet, CORS, BodyParser, CookieParser, i18n, Sanitize)
   │
   ├──> RateLimiter (Redis-backed)
   │
   ▼
[Routeur de Module] (ex: finance.routes.js)
   │
   ├──> Authentification (requireAuth / configureAuthLoader)
   ├──> Validation des entrées (Joi / validations)
   │
   ▼
[Contrôleur] (ex: finance.controller.js)
   │
   ▼
[Service Métier] (ex: finance.service.js)
   │
   ├──> Modèles Mongoose (Lecture/Écriture MongoDB)
   ├──> Émission WebSockets (via socket.service.js -> Redis Adapter)
   │
   ▼
Réponse Standardisée (res.sendSuccess(...) ou res.sendCreated(...))
```

### Format Standard des Réponses :
- **Succès** :
```json
{
  "success": true,
  "data": { ... }
}
```
- **Erreur** :
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Message explicatif ou clé i18n"
  }
}
```

---

## 7. Architecture Frontend (React / Vite)

### 1. Client HTTP Intelligent (`src/core/api/client.js`)
L'application utilise un wrapper personnalisé au-dessus de l'API `fetch` standard avec :
- Injection automatique du jeton Bearer (`Authorization: Bearer <token>`).
- **Gestion transparente du renouvellement de token (Refresh Token)** : Si une requête reçoit une `401 Unauthorized`, le client met en file d'attente les requêtes concurrentes, appelle `/api/auth/refresh`, met à jour le token dans `localStorage`, puis rejoue automatiquement la requête initiale.
- Notification Toast automatique (`Sonner`) pour les créations/modifications/suppressions réussies.

### 2. Gestion des Rôles & Permissions (`src/core/utils/permissions.js`)
Les rôles supportés sont :
- `owner` : Droits absolus sur tout le système.
- `admin` : Gestion des projets, finances, opérations, rapports.
- `user` / `agent` : Consultation et saisie d'opérations selon les droits accordés.

---

## 8. Logique Métier & Modèle de Données Financier

### Relation entre les entités financières :
```mermaid
erDiagram
    Project ||--o{ Tranche : "reçoit"
    Project ||--o{ BudgetLine : "définit"
    Project ||--o{ BankAccount : "possède"
    Project ||--o{ JournalOperation : "enregistre"
    
    Tranche ||--o{ TrancheAllocation : "est ventilée dans"
    BudgetLine ||--o{ TrancheAllocation : "reçoit fonds de"
    
    Category ||--o{ BudgetLine : "classe"
    BudgetLine ||--o{ JournalOperation : "imputée par"
    BankAccount ||--o{ JournalOperation : "payée via"
    Beneficiary ||--o{ Project : "finance (Bailleur)"
```

### Concepts Clés :
1. **Tranche** : Somme d'argent versée par un bailleur à une date donnée pour un projet.
2. **BudgetLine (Ligne Budgétaire)** : Ligne prévisionnelle de dépense (ex: `1.1 Salaires`, `2.1 Matériel informatique`) rattachée à une catégorie. Elle a un montant prévu (`budget_prevu`).
3. **TrancheAllocation** : Ventilation réelle d'une tranche vers une ligne budgétaire. La somme allouée devient le budget disponible réel.
4. **JournalOperation** : Dépense ou recette réelle enregistrée avec sa date de pièce, date de paiement, mode de paiement (Virement, Chèque, Espèces), compte bancaire et pièce justificative.
5. **Taux d'Exécution** : 
   $$\text{Taux d'Exécution} = \frac{\sum \text{Dépenses Réalisées}}{\text{Budget Alloué}} \times 100$$

---

## 9. Système Temps Réel (WebSockets + Redis)

Pour que plusieurs gestionnaires puissent travailler simultanément sans recharger la page :
1. Lorsqu'une opération, une ligne budgétaire ou un projet est créé ou modifié dans `API`, le service appelle `emitDbChange(entity, id)`.
2. Socket.io diffuse l'événement `db_changed` à tous les clients connectés via le Redis Adapter (permettant un scaling horizontal multi-serveurs).
3. Le composant `SocketProvider.jsx` côté frontend intercepte l'événement et appelle `queryClient.invalidateQueries(...)` de TanStack Query.
4. Les données à l'écran sont instantanément rafraîchies sans aucun lag.

---

## 10. Sécurité, Authentification & Permissions

- **Stockage des mots de passe** : Hachage avec `bcryptjs` (salt rounds = 12).
- **Session & Tokens** : 
  - Access Token (JWT) : Courte durée de vie.
  - Refresh Token : Stocké de manière chiffrée avec identifiant de session unique (`jti`).
  - Révocation instantanée : La table `JtiDenylist` et `RefreshSession` permet d'invalider une session à distance (ex: en cas de blocage d'un utilisateur).
- **Sanitisation** : Middleware anti-injection NoSQL (`express-mongo-sanitize`).
- **Rate Limiting** : Limiteur Redis anti-brute force sur `/api/auth/login` et anti-spam sur les routes générales.

---

## 11. Export Excel (Annexe VII) & Reporting

L'un des atouts majeurs du projet est la conformité aux exigences des bailleurs internationaux :
- Le fichier `VF_JUIN_2026_AMUSSU_Annexe_VII_rempli.xlsx` sert de modèle officiel de référence.
- Le backend (`API/modules/finance/services/finance.service.js`) et le frontend (`src/shared/utils/exportExcel.js`) permettent de générer des exports formatés reprenant :
  - Les codes budgétaires hiérarchiques (ex: `1.1`, `1.1.1`).
  - Le budget initialement contracté vs dépenses engagées.
  - Le pourcentage d'exécution par bailleur et par période d'audit.

---

## 12. Assistant IA Gemini

- Implémenté dans `API/modules/assistant` et `frontend/src/modules/assistant`.
- Propulsé par le modèle **Gemini 2.5 Flash** de Google.
- Comprend le contexte de la page active où se trouve l'utilisateur et lui explique comment naviguer, créer un virement, clôturer un rapport ou saisir une opération.
- Sécurisé avec limitation du taux de requêtes (`ASSISTANT_RATE_LIMIT`).

---

## 13. Feuille de Route (Roadmap) & Tâches à Venir

Pour le développeur qui reprend le projet, voici les évolutions recommandées et fonctionnalités prêtes à être étendues :

1. **Génération PDF des Rapports d'Exécution** :
   - Ajouter un moteur de rendu PDF (ex: `puppeteer` ou `pdfmake`) pour éditer des fiches de synthèse de projet imprimables.
2. **Workflow de Validation des Dépenses (Approbation multi-niveaux)** :
   - Statuts pour une opération : `Brouillon` ➔ `En attente de validation` ➔ `Approuvé par Directeur Financier` ➔ `Comptabilisé`.
3. **Module OCR / Numérisation de Factures** :
   - Connecter l'API Gemini Vision ou Google Document AI pour extraire automatiquement le montant, la TVA, la date et le fournisseur depuis les pièces jointes PDF/JPEG uploadées.
4. **Intégration Google Sheets Bidirectionnelle** :
   - Le socle existe déjà dans `API/modules/integrations/routes/googleSheets.routes.js`. Il peut être finalisé pour synchroniser les opérations avec une feuille Google Drive partagée.

---

## 14. Pièges Courants & Dépannage (Troubleshooting)

| Problème rencontré | Cause probable | Solution |
| :--- | :--- | :--- |
| `Error: listen EADDRINUSE: address already in use :::3000` | Le port 3000 est utilisé par une autre application (ex: Next.js) | Changez `PORT=5000` dans `API/.env` et `VITE_API_URL=http://localhost:5000/api` dans `frontend/.env`. |
| `Redis Client Error: ECONNREFUSED 127.0.0.1:6379` | Le serveur Redis n'est pas lancé | Démarrez `.\redis-server.exe redis.windows.conf` dans le dossier `redis/`. |
| `MongoServerError: connect ECONNREFUSED 127.0.0.1:27017` | MongoDB n'est pas démarré | Démarrez le service MongoDB (`net start MongoDB` sur Windows). |
| `Invalid token / 401 Unauthorized en boucle` | Incohérence de `JWT_SECRET` ou token expiré | Videz le `localStorage` du navigateur (`localStorage.clear()`) et reconnectez-vous. |
| Textes manquants ou clés affichées brutes | Clé i18n absente d'une langue | Ajoutez la traduction correspondante dans `frontend/public/locales/{ar,fr,en}/translation.json`. |

---

*Document rédigé pour assurer une transmission d'excellence et une continuité sans faille du projet REMESS Management.*  
**Bon code ! 🚀**
