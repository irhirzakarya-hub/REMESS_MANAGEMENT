const fs = require('fs');

const collection = {
  info: {
    name: "Ez Kra (Project & Finance API)",
    description: "Postman collection for the Project and Finance Management API.",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  variable: [
    {
      key: "baseUrl",
      value: "http://localhost:3000",
      type: "string"
    },
    {
      key: "token",
      value: "",
      type: "string"
    }
  ],
  item: [
    {
      name: "Auth",
      item: [
        {
          name: "Register",
          event: [
            {
              listen: "test",
              script: {
                exec: [
                  "const response = pm.response.json();",
                  "if (response && response.token) {",
                  "    pm.collectionVariables.set(\"token\", response.token);",
                  "}"
                ],
                type: "text/javascript"
              }
            }
          ],
          request: {
            method: "POST",
            header: [{ key: "Content-Type", value: "application/json" }],
            url: { raw: "{{baseUrl}}/api/auth/register", host: ["{{baseUrl}}"], path: ["api", "auth", "register"] },
            body: {
              mode: "raw",
              raw: JSON.stringify({ fullName: "Admin User", email: "admin@example.com", password: "Password123", role: "owner" }, null, 2)
            }
          }
        },
        {
          name: "Login",
          event: [
            {
              listen: "test",
              script: {
                exec: [
                  "const response = pm.response.json();",
                  "if (response && response.token) {",
                  "    pm.collectionVariables.set(\"token\", response.token);",
                  "}"
                ],
                type: "text/javascript"
              }
            }
          ],
          request: {
            method: "POST",
            header: [{ key: "Content-Type", value: "application/json" }],
            url: { raw: "{{baseUrl}}/api/auth/login", host: ["{{baseUrl}}"], path: ["api", "auth", "login"] },
            body: {
              mode: "raw",
              raw: JSON.stringify({ email: "admin@example.com", password: "password123" }, null, 2)
            }
          }
        },
        {
          name: "Logout",
          request: {
            method: "POST",
            header: [{ key: "Authorization", value: "Bearer {{token}}" }],
            url: { raw: "{{baseUrl}}/api/auth/logout", host: ["{{baseUrl}}"], path: ["api", "auth", "logout"] }
          }
        }
      ]
    },
    {
      name: "Projects",
      item: [
        {
          name: "Create Project",
          request: {
            method: "POST",
            header: [{ key: "Authorization", value: "Bearer {{token}}" }, { key: "Content-Type", value: "application/json" }],
            url: { raw: "{{baseUrl}}/api/projects", host: ["{{baseUrl}}"], path: ["api", "projects"] },
            body: {
              mode: "raw",
              raw: JSON.stringify({ nom: "Projet Alpha", bailleur: "Union Européenne", date_debut: "2024-01-01", date_fin: "2025-12-31", devise: "EUR", numero_convention: "CONV-2024-01" }, null, 2)
            }
          }
        },
        {
          name: "Get All Projects",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{token}}" }],
            url: { raw: "{{baseUrl}}/api/projects", host: ["{{baseUrl}}"], path: ["api", "projects"] }
          }
        },
        {
          name: "Get Project By Id",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{token}}" }],
            url: { raw: "{{baseUrl}}/api/projects/:id", host: ["{{baseUrl}}"], path: ["api", "projects", ":id"], variable: [{ key: "id", value: "PROJECT_ID_HERE" }] }
          }
        }
      ]
    },
    {
      name: "Report Periods",
      item: [
        {
          name: "Create Report Period",
          request: {
            method: "POST",
            header: [{ key: "Authorization", value: "Bearer {{token}}" }, { key: "Content-Type", value: "application/json" }],
            url: { raw: "{{baseUrl}}/api/report-periods", host: ["{{baseUrl}}"], path: ["api", "report-periods"] },
            body: {
              mode: "raw",
              raw: JSON.stringify({ projectId: "PROJECT_ID_HERE", name: "Rapport 1", startDate: "2024-01-01", endDate: "2024-06-30", isGlobal: false }, null, 2)
            }
          }
        },
        {
          name: "Get Periods By Project",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{token}}" }],
            url: { raw: "{{baseUrl}}/api/report-periods/project/:projectId", host: ["{{baseUrl}}"], path: ["api", "report-periods", "project", ":projectId"], variable: [{ key: "projectId", value: "PROJECT_ID_HERE" }] }
          }
        }
      ]
    },
    {
      name: "Finance",
      item: [
        {
          name: "Create Budget Line",
          request: {
            method: "POST",
            header: [{ key: "Authorization", value: "Bearer {{token}}" }, { key: "Content-Type", value: "application/json" }],
            url: { raw: "{{baseUrl}}/api/finance/budget-lines", host: ["{{baseUrl}}"], path: ["api", "finance", "budget-lines"] },
            body: { mode: "raw", raw: JSON.stringify({ projectId: "PROJECT_ID_HERE", code: "1.1.1", intitule: "Coordinateur/chargé de projet", categoryId: "CATEGORY_ID_HERE", budget_prevu: 117000 }, null, 2) }
          }
        },
        {
          name: "Get Budget Lines",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{token}}" }],
            url: { raw: "{{baseUrl}}/api/finance/budget-lines?projectId=PROJECT_ID_HERE", host: ["{{baseUrl}}"], path: ["api", "finance", "budget-lines"], query: [{ key: "projectId", value: "PROJECT_ID_HERE" }] }
          }
        },
        {
          name: "Add Operation",
          request: {
            method: "POST",
            header: [{ key: "Authorization", value: "Bearer {{token}}" }, { key: "Content-Type", value: "application/json" }],
            url: { raw: "{{baseUrl}}/api/finance/operations", host: ["{{baseUrl}}"], path: ["api", "finance", "operations"] },
            body: { mode: "raw", raw: JSON.stringify({ projectId: "PROJECT_ID_HERE", journalType: "BANQUE", libelle: "Salaire coordinateur", debit: 5000, credit: 0, ligne_budgetaire_id: "BUDGET_LINE_ID_HERE" }, null, 2) }
          }
        },
        {
          name: "Get Operations",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{token}}" }],
            url: { raw: "{{baseUrl}}/api/finance/operations?projectId=PROJECT_ID_HERE&journalType=BANQUE", host: ["{{baseUrl}}"], path: ["api", "finance", "operations"], query: [{ key: "projectId", value: "PROJECT_ID_HERE" }, { key: "journalType", value: "BANQUE" }] }
          }
        },
        {
          name: "Get Financial Report (Specific Period)",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{token}}" }],
            url: { raw: "{{baseUrl}}/api/finance/report?projectId=PROJECT_ID_HERE&reportPeriodId=PERIOD_ID_HERE", host: ["{{baseUrl}}"], path: ["api", "finance", "report"], query: [{ key: "projectId", value: "PROJECT_ID_HERE" }, { key: "reportPeriodId", value: "PERIOD_ID_HERE" }] }
          }
        },
        {
          name: "Get Financial Report (Global)",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{token}}" }],
            url: { raw: "{{baseUrl}}/api/finance/report?projectId=PROJECT_ID_HERE", host: ["{{baseUrl}}"], path: ["api", "finance", "report"], query: [{ key: "projectId", value: "PROJECT_ID_HERE" }] }
          }
        }
      ]
    },
    {
      name: "Categories",
      item: [
        {
          name: "Create Category",
          request: {
            method: "POST",
            header: [{ key: "Authorization", value: "Bearer {{token}}" }, { key: "Content-Type", value: "application/json" }],
            url: { raw: "{{baseUrl}}/api/categories", host: ["{{baseUrl}}"], path: ["api", "categories"] },
            body: { mode: "raw", raw: JSON.stringify({ name: "Fournitures", description: "Matériel de bureau" }, null, 2) }
          }
        },
        {
          name: "Get Categories",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{token}}" }],
            url: { raw: "{{baseUrl}}/api/categories", host: ["{{baseUrl}}"], path: ["api", "categories"] }
          }
        },
        {
          name: "Update Category",
          request: {
            method: "PUT",
            header: [{ key: "Authorization", value: "Bearer {{token}}" }, { key: "Content-Type", value: "application/json" }],
            url: { raw: "{{baseUrl}}/api/categories/:id", host: ["{{baseUrl}}"], path: ["api", "categories", ":id"], variable: [{ key: "id", value: "CATEGORY_ID_HERE" }] },
            body: { mode: "raw", raw: JSON.stringify({ description: "Matériel de bureau et informatique" }, null, 2) }
          }
        },
        {
          name: "Delete Category",
          request: {
            method: "DELETE",
            header: [{ key: "Authorization", value: "Bearer {{token}}" }],
            url: { raw: "{{baseUrl}}/api/categories/:id", host: ["{{baseUrl}}"], path: ["api", "categories", ":id"], variable: [{ key: "id", value: "CATEGORY_ID_HERE" }] }
          }
        }
      ]
    },
    {
      name: "Dashboard",
      item: [
        {
          name: "Get Dashboard Stats",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{token}}" }],
            url: { raw: "{{baseUrl}}/api/dashboard/stats", host: ["{{baseUrl}}"], path: ["api", "dashboard", "stats"] }
          }
        }
      ]
    },
    {
      name: "Language",
      item: [
        {
          name: "Get Guest Language",
          request: {
            method: "GET",
            header: [],
            url: { raw: "{{baseUrl}}/api/user/language/guest", host: ["{{baseUrl}}"], path: ["api", "user", "language", "guest"] }
          }
        },
        {
          name: "Update Guest Language",
          request: {
            method: "PUT",
            header: [{ key: "Content-Type", value: "application/json" }],
            url: { raw: "{{baseUrl}}/api/user/language/guest", host: ["{{baseUrl}}"], path: ["api", "user", "language", "guest"] },
            body: { mode: "raw", raw: JSON.stringify({ language: "fr" }, null, 2) }
          }
        },
        {
          name: "Get Language",
          request: {
            method: "GET",
            header: [{ key: "Authorization", value: "Bearer {{token}}" }],
            url: { raw: "{{baseUrl}}/api/user/language", host: ["{{baseUrl}}"], path: ["api", "user", "language"] }
          }
        },
        {
          name: "Update Language",
          request: {
            method: "PUT",
            header: [{ key: "Authorization", value: "Bearer {{token}}" }, { key: "Content-Type", value: "application/json" }],
            url: { raw: "{{baseUrl}}/api/user/language", host: ["{{baseUrl}}"], path: ["api", "user", "language"] },
            body: { mode: "raw", raw: JSON.stringify({ language: "fr" }, null, 2) }
          }
        }
      ]
    }
  ]
};

fs.writeFileSync('postman_collection.json', JSON.stringify(collection, null, 2));
console.log('Postman collection generated successfully: postman_collection.json');
