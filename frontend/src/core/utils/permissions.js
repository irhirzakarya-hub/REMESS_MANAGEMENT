// Helper function to check if a user has a specific permission or is an owner
export const hasPermission = (user, permission) => {
  if (!user) return false;
  if (user.role === 'owner') return true; // Owner has all permissions implicitly
  return Array.isArray(user.permissions) && user.permissions.includes(permission);
};

// Available system permissions with grouping for the User Management UI
export const PERMISSION_GROUPS = [
  {
    category: 'projects',
    titleKey: 'users.perm_projects',
    permissions: [
      { key: 'projects.create', labelKey: 'users.perm_projects_create' },
      { key: 'projects.update', labelKey: 'users.perm_projects_update' },
      { key: 'projects.delete', labelKey: 'users.perm_projects_delete' }
    ]
  },
  {
    category: 'budget',
    titleKey: 'users.perm_budget',
    permissions: [
      { key: 'budget.create', labelKey: 'users.perm_budget_create' },
      { key: 'budget.update', labelKey: 'users.perm_budget_update' },
      { key: 'budget.delete', labelKey: 'users.perm_budget_delete' }
    ]
  },
  {
    category: 'operations',
    titleKey: 'users.perm_operations',
    permissions: [
      { key: 'operations.create', labelKey: 'users.perm_operations_create' },
      { key: 'operations.update', labelKey: 'users.perm_operations_update' },
      { key: 'operations.delete', labelKey: 'users.perm_operations_delete' }
    ]
  },
  {
    category: 'categories',
    titleKey: 'users.perm_categories',
    permissions: [
      { key: 'categories.create', labelKey: 'users.perm_categories_create' },
      { key: 'categories.update', labelKey: 'users.perm_categories_update' },
      { key: 'categories.delete', labelKey: 'users.perm_categories_delete' }
    ]
  },
  {
    category: 'reports',
    titleKey: 'users.perm_reports',
    permissions: [
      { key: 'reports.export', labelKey: 'users.perm_reports_export' },
      { key: 'reports.periods', labelKey: 'users.perm_reports_periods' }
    ]
  }
];
