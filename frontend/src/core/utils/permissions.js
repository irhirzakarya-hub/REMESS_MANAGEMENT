// Helper function to check if a user has a specific permission or is an owner
export const hasPermission = (user, permission) => {
  if (!user) return false;
  if (user.role === 'owner') return true; // Owner has all permissions implicitly
  return Array.isArray(user.permissions) && user.permissions.includes(permission);
};

export const hasModuleAccess = (user, moduleKey) => {
  if (!user) return false;
  if (user.role === 'owner') return true;
  if (!Array.isArray(user.permissions)) return false;
  return user.permissions.some(p => p.startsWith(`${moduleKey}.`));
};

// Available system permissions with grouping for the User Management UI
export const PERMISSION_GROUPS = [
  {
    category: 'projects',
    titleKey: 'users.perm_projects',
    permissions: [
      { key: 'projects.view', labelKey: 'users.perm_projects_view', fallbackLabel: 'View Projects' },
      { key: 'projects.create', labelKey: 'users.perm_projects_create' },
      { key: 'projects.update', labelKey: 'users.perm_projects_update' },
      { key: 'projects.delete', labelKey: 'users.perm_projects_delete' }
    ]
  },
  {
    category: 'budget',
    titleKey: 'users.perm_budget',
    permissions: [
      { key: 'budget.view', labelKey: 'users.perm_budget_view', fallbackLabel: 'View Budget' },
      { key: 'budget.create', labelKey: 'users.perm_budget_create' },
      { key: 'budget.update', labelKey: 'users.perm_budget_update' },
      { key: 'budget.delete', labelKey: 'users.perm_budget_delete' }
    ]
  },
  {
    category: 'operations',
    titleKey: 'users.perm_operations',
    permissions: [
      { key: 'operations.view', labelKey: 'users.perm_operations_view', fallbackLabel: 'View Operations' },
      { key: 'operations.create', labelKey: 'users.perm_operations_create' },
      { key: 'operations.update', labelKey: 'users.perm_operations_update' },
      { key: 'operations.delete', labelKey: 'users.perm_operations_delete' }
    ]
  },
  {
    category: 'tranches',
    titleKey: 'users.perm_tranches',
    permissions: [
      { key: 'tranches.view', labelKey: 'users.perm_tranches_view', fallbackLabel: 'View Tranches' },
      { key: 'tranches.create', labelKey: 'users.perm_tranches_create' },
      { key: 'tranches.update', labelKey: 'users.perm_tranches_update' },
      { key: 'tranches.delete', labelKey: 'users.perm_tranches_delete' },
      { key: 'tranches.allocate', labelKey: 'users.perm_tranches_allocate' }
    ]
  },
  {
    category: 'bailleurs',
    titleKey: 'users.perm_bailleurs',
    permissions: [
      { key: 'bailleurs.view', labelKey: 'users.perm_bailleurs_view', fallbackLabel: 'View Bailleurs' },
      { key: 'bailleurs.create', labelKey: 'users.perm_bailleurs_create' },
      { key: 'bailleurs.update', labelKey: 'users.perm_bailleurs_update' },
      { key: 'bailleurs.delete', labelKey: 'users.perm_bailleurs_delete' }
    ]
  },
  {
    category: 'bankAccounts',
    titleKey: 'users.perm_bankAccounts',
    permissions: [
      { key: 'bankAccounts.view', labelKey: 'users.perm_bankAccounts_view', fallbackLabel: 'View Bank Accounts' },
      { key: 'bankAccounts.create', labelKey: 'users.perm_bankAccounts_create' },
      { key: 'bankAccounts.update', labelKey: 'users.perm_bankAccounts_update' },
      { key: 'bankAccounts.delete', labelKey: 'users.perm_bankAccounts_delete' }
    ]
  },
  {
    category: 'reports',
    titleKey: 'users.perm_reports',
    permissions: [
      { key: 'reports.view', labelKey: 'users.perm_reports_view', fallbackLabel: 'View Reports' },
      { key: 'reports.export', labelKey: 'users.perm_reports_export' },
      { key: 'reports.periods', labelKey: 'users.perm_reports_periods' }
    ]
  }
];

