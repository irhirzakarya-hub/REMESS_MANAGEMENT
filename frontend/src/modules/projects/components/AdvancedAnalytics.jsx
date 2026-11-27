import React from 'react';
import {
  PieChart as RechartsPieChart, Pie, Cell,
  BarChart, Bar,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer
} from 'recharts';
import { useTranslation } from 'react-i18next';
import ScrollReveal from '@/shared/components/ScrollReveal';

const CHART_COLORS = ['#f59e0b', '#3b82f6', '#10b981', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6'];

export default function AdvancedAnalytics({ report }) {
  const { t } = useTranslation();
  if (!report || !report.data || !report.data.categories) return null;

  const translatedCategories = report.data.categories
    .filter(cat => cat.categoryName !== 'finance.uncategorized')
    .map(cat => ({
      ...cat,
      categoryName: cat.categoryName
    }));

  return (
    <>
      <h2 style={{ marginTop: '48px', marginBottom: '24px', fontSize: '1.4rem', color: 'var(--text-primary)' }}>
        Analytique Avancée (Advanced Analytics)
      </h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px', marginBottom: '24px' }}>

        {/* 1. Donut Chart - Répartition des Dépenses */}
        <div className="glass-panel" style={{ padding: '24px', height: '350px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ margin: '0 0 16px 0', fontSize: '1.1rem', color: 'var(--text-secondary)' }}>Répartition des Dépenses par Ligne Budgétaire</h3>
          <div style={{ flex: 1, minHeight: 0 }}>
            <ScrollReveal>
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <defs>
                    <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
                      <feDropShadow dx="2" dy="5" stdDeviation="4" floodOpacity="0.4" floodColor="#000" />
                    </filter>
                    {CHART_COLORS.map((color, index) => (
                      <linearGradient key={`grad-${index}`} id={`colorUv-${index}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={color} stopOpacity={1} />
                        <stop offset="100%" stopColor={color} stopOpacity={0.4} />
                      </linearGradient>
                    ))}
                  </defs>
                  <Pie
                    data={translatedCategories.filter(c => c.totalDebit > 0)}
                    dataKey="totalDebit"
                    nameKey="categoryName"
                    cx="40%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={95}
                    paddingAngle={3}
                    stroke="rgba(255,255,255,0.15)"
                    strokeWidth={1}
                    style={{ filter: 'url(#shadow)' }}
                    isAnimationActive={true}
                    animationBegin={200}
                    animationDuration={1500}
                    animationEasing="ease-out"
                  >
                    {translatedCategories.filter(c => c.totalDebit > 0).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={`url(#colorUv-${index % CHART_COLORS.length})`} />
                    ))}
                  </Pie>
                  <RechartsTooltip
                    formatter={(value) => `${value.toLocaleString()} MAD`}
                    contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'var(--text-main)', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)' }}
                    itemStyle={{ color: 'var(--text-main)' }}
                  />
                  <Legend
                    layout="vertical"
                    verticalAlign="middle"
                    align="right"
                    content={(props) => {
                      const { payload } = props;
                      return (
                        <ul style={{ listStyle: 'none', margin: 0, padding: 0, maxHeight: '250px', overflowY: 'auto' }}>
                          {payload.map((entry, index) => {
                            const itemColor = CHART_COLORS[index % CHART_COLORS.length];
                            return (
                              <li key={`item-${index}`} style={{ display: 'flex', alignItems: 'center', marginBottom: '8px', fontSize: '0.8rem' }}>
                                <span style={{ color: itemColor, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '180px' }} title={entry.value}>
                                  {entry.value}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      );
                    }}
                  />
                </RechartsPieChart>
              </ResponsiveContainer>
            </ScrollReveal>
          </div>
        </div>

        {/* 2. Gauge Chart - Vitesse de Consommation */}
        <div className="glass-panel" style={{ padding: '24px', height: '350px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ margin: '0 0 16px 0', fontSize: '1.1rem', color: 'var(--text-secondary)' }}>Taux de Consommation (Liquidité)</h3>
          <div style={{ flex: 1, position: 'relative' }}>
            <div style={{ position: 'absolute', top: '70%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center', pointerEvents: 'none' }}>
              <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--text-main)' }}>
                {report.data.resume.total_credit > 0 ? ((report.data.resume.total_debit / report.data.resume.total_credit) * 100).toFixed(1) : 0}%
              </div>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Consommé</div>
            </div>
            <ScrollReveal style={{ zIndex: 10, position: 'relative' }}>
              <ResponsiveContainer width="100%" height="100%">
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
                    isAnimationActive={true}
                    animationBegin={400}
                    animationDuration={1500}
                    animationEasing="ease-out"
                  >
                    <Cell fill="#ef4444" />
                    <Cell fill="#10b981" />
                  </Pie>
                  <RechartsTooltip
                    formatter={(value) => `${value.toLocaleString()} MAD`}
                    contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'var(--text-main)', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)' }}
                    itemStyle={{ color: 'var(--text-main)' }}
                  />
                </RechartsPieChart>
              </ResponsiveContainer>
            </ScrollReveal>
          </div>
        </div>

        {/* 3. Radar Chart - Taux d'Exécution */}
        <div className="glass-panel" style={{ padding: '24px', height: '350px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ marginBottom: '16px', fontSize: '1.1rem', color: 'var(--text-primary)' }}>{t('finance.planned_vs_actual')}</h3>
          <div style={{ flex: 1, minHeight: 0 }}>
            <ScrollReveal>
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="65%" data={translatedCategories}>
                  <defs>
                    <linearGradient id="colorRadar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.8} />
                      <stop offset="100%" stopColor="#b45309" stopOpacity={0.3} />
                    </linearGradient>
                  </defs>
                  <PolarGrid stroke="rgba(255,255,255,0.1)" />
                  <PolarAngleAxis
                    dataKey="categoryName"
                    tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                    tickFormatter={(val) => val.length > 16 ? val.substring(0, 16) + '...' : val}
                  />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
                  <Radar name="Exécution" dataKey="taux_execution" stroke="#f59e0b" strokeWidth={2} fill="url(#colorRadar)" isAnimationActive={true} animationBegin={600} animationDuration={1500} animationEasing="ease-out" />
                  <RechartsTooltip
                    formatter={(value) => `${value}%`}
                    contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'var(--text-main)', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)' }}
                    itemStyle={{ color: 'var(--text-main)' }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </ScrollReveal>
          </div>
        </div>

      </div>

      {/* 4. Bar Chart - Alloué vs Dépensé (Full Width) */}
      <div style={{ marginBottom: '48px' }}>
        <div className="glass-panel" style={{ padding: '24px', width: '100%', height: '450px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ marginBottom: '16px', fontSize: '1.1rem', color: 'var(--text-primary)' }}>{t('finance.allocated_vs_spent')}</h3>
          <div style={{ flex: 1, minHeight: 0 }}>
            <ScrollReveal>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={translatedCategories} margin={{ top: 20, right: 30, left: 20, bottom: 40 }}>
                  <defs>
                    <linearGradient id="colorBudget" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3b82f6" stopOpacity={1} />
                      <stop offset="100%" stopColor="#1e3a8a" stopOpacity={0.6} />
                    </linearGradient>
                    <linearGradient id="colorSpent" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ef4444" stopOpacity={1} />
                      <stop offset="100%" stopColor="#7f1d1d" stopOpacity={0.6} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis
                    dataKey="categoryName"
                    stroke="var(--text-secondary)"
                    tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                    angle={-25}
                    textAnchor="end"
                    height={80}
                    tickFormatter={(val) => val.length > 40 ? val.substring(0, 40) + '...' : val}
                  />
                  <YAxis
                    stroke="var(--text-secondary)"
                    tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                    tickFormatter={(val) => `${val / 1000}k`}
                  />
                  <RechartsTooltip
                    formatter={(value) => `${value.toLocaleString()} MAD`}
                    contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'var(--text-main)', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)' }}
                    itemStyle={{ color: 'var(--text-main)' }}
                  />
                  <Legend wrapperStyle={{ bottom: -10, fontSize: '0.85rem' }} />
                  <Bar dataKey="budget_prevu" name={t('finance.budget_prevu', 'Budget Alloué')} fill="url(#colorBudget)" radius={[4, 4, 0, 0]} barSize={30} isAnimationActive={true} animationBegin={800} animationDuration={1500} animationEasing="ease-out" />
                  <Bar dataKey="totalDebit" name={t('finance.total_debit', 'Dépensé')} fill="url(#colorSpent)" radius={[4, 4, 0, 0]} barSize={30} isAnimationActive={true} animationBegin={1000} animationDuration={1500} animationEasing="ease-out" />
                </BarChart>
              </ResponsiveContainer>
            </ScrollReveal>
          </div>
        </div>
      </div>
    </>
  );
}
