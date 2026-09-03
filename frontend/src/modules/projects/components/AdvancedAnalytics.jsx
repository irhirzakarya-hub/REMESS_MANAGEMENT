import React from 'react';
import { 
  PieChart as RechartsPieChart, Pie, Cell, 
  BarChart, Bar, 
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer 
} from 'recharts';

import { useTranslation } from 'react-i18next';

const CHART_COLORS = ['#f59e0b', '#3b82f6', '#10b981', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6'];

export default function AdvancedAnalytics({ report }) {
  const { t } = useTranslation();
  if (!report || !report.data || !report.data.categories) return null;

  const translatedCategories = report.data.categories.map(cat => ({
    ...cat,
    categoryName: cat.categoryName === 'finance.uncategorized' ? t('finance.uncategorized') : cat.categoryName
  }));

  return (
    <>
      <h2 style={{ marginTop: '48px', marginBottom: '24px', fontSize: '1.4rem', color: 'var(--text-primary)' }}>
        Analytique Avancée (Advanced Analytics)
      </h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px', marginBottom: '48px' }}>
        
        {/* 1. Donut Chart - Répartition des Dépenses */}
        <div className="glass-panel" style={{ padding: '24px', height: '350px' }}>
          <h3 style={{ margin: '0 0 16px 0', fontSize: '1.1rem', color: 'var(--text-secondary)' }}>Répartition des Dépenses par Catégorie</h3>
          <ResponsiveContainer width="100%" height="100%">
            <RechartsPieChart>
              <Pie
                data={translatedCategories.filter(c => c.totalDebit > 0)}
                dataKey="totalDebit"
                nameKey="categoryName"
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={100}
                paddingAngle={5}
              >
                {translatedCategories.filter(c => c.totalDebit > 0).map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Pie>
              <RechartsTooltip 
                formatter={(value) => `${value.toLocaleString()} MAD`} 
                contentStyle={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'var(--text-main)' }}
                itemStyle={{ color: 'var(--text-main)' }}
              />
              <Legend />
            </RechartsPieChart>
          </ResponsiveContainer>
        </div>

        {/* 2. Bar Chart - Alloué vs Dépensé */}
        <div className="glass-panel" style={{ padding: '24px', flex: '1 1 400px', minHeight: '300px' }}>
          <h3 style={{ marginBottom: '16px', fontSize: '1.1rem', color: 'var(--text-primary)' }}>{t('finance.allocated_vs_spent')}</h3>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={translatedCategories} margin={{ top: 20, right: 30, left: 20, bottom: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
              <XAxis dataKey="categoryName" stroke="var(--text-secondary)" tick={{ fill: 'var(--text-secondary)' }} angle={-20} textAnchor="end" height={60} />
              <YAxis stroke="var(--text-secondary)" tick={{ fill: 'var(--text-secondary)' }} tickFormatter={(val) => `${val / 1000}k`} />
              <RechartsTooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '8px' }} />
              <Legend wrapperStyle={{ paddingTop: '10px' }} />
              <Bar dataKey="budgetPrevu" name={t('finance.budget_prevu', 'Budget Alloué')} fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="totalDebit" name={t('finance.total_debit', 'Dépensé')} fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* 3. Radar Chart - Taux d'Exécution */}
        <div className="glass-panel" style={{ padding: '24px', flex: '1 1 400px', minHeight: '300px' }}>
          <h3 style={{ marginBottom: '16px', fontSize: '1.1rem', color: 'var(--text-primary)' }}>{t('finance.planned_vs_actual')}</h3>
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={translatedCategories}>
              <PolarGrid stroke="rgba(255,255,255,0.1)" />
              <PolarAngleAxis dataKey="categoryName" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: 'var(--text-secondary)' }} />
              <Radar name="Exécution" dataKey="taux_execution" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.5} />
              <RechartsTooltip 
                formatter={(value) => `${value}%`} 
                contentStyle={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'var(--text-main)' }}
                itemStyle={{ color: 'var(--text-main)' }}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* 4. Gauge Chart - Vitesse de Consommation */}
        <div className="glass-panel" style={{ padding: '24px', height: '350px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ margin: '0 0 16px 0', fontSize: '1.1rem', color: 'var(--text-secondary)' }}>Taux de Consommation (Liquidité)</h3>
          <div style={{ flex: 1, position: 'relative' }}>
            <div style={{ position: 'absolute', top: '70%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center', pointerEvents: 'none' }}>
              <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--text-main)' }}>
                {report.data.resume.total_credit > 0 ? ((report.data.resume.total_debit / report.data.resume.total_credit) * 100).toFixed(1) : 0}%
              </div>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Consommé</div>
            </div>
            <ResponsiveContainer width="100%" height="100%" style={{ zIndex: 10, position: 'relative' }}>
              <RechartsPieChart>
                <Pie
                  data={[
                    { name: 'Consommé', value: report.data.resume.total_debit },
                    { name: 'Restant', value: Math.max(0, report.data.resume.total_credit - report.data.resume.total_debit) }
                  ]}
                  cx="50%"
                  cy="80%"
                  startAngle={180}
                  endAngle={0}
                  innerRadius={80}
                  outerRadius={110}
                  paddingAngle={2}
                  dataKey="value"
                >
                  <Cell fill="#ef4444" />
                  <Cell fill="#10b981" />
                </Pie>
                <RechartsTooltip 
                  formatter={(value) => `${value.toLocaleString()} MAD`} 
                  contentStyle={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'var(--text-main)' }}
                  itemStyle={{ color: 'var(--text-main)' }}
                />
              </RechartsPieChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </>
  );
}
