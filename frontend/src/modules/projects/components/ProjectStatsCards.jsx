import React from 'react';
import { Layers, TrendingUp, TrendingDown, PieChart, Landmark, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import useAppStore from '@/core/store/useAppStore';
import AnimatedNumber from '@/shared/components/AnimatedNumber';
import AnimatedCard from '@/shared/components/AnimatedCard';

export default function ProjectStatsCards({ report, project, currency = 'MAD' }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { setShortcutFilter } = useAppStore();

  const navigateToOperations = (type) => {
    setShortcutFilter(type);
    navigate('/operations');
  };

  if (!report || !report.data || !report.data.resume) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>

      {/* Section 1: Encaissements */}
      <div>
        <h2 style={{ fontSize: '1.4rem', color: 'var(--text-primary)', marginBottom: '16px' }}>
          {t('finance.funding_progress', 'Avancement des Encaissements')}
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
          <AnimatedCard delay={0.1} style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <Layers color="var(--accent-primary)" />
              <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('finance.budget_conventionne', 'Budget Conventionné')}</h3>
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700 }}>
              <AnimatedNumber value={report.data.resume.budget_conventionne} suffix={` ${currency}`} />
            </div>
          </AnimatedCard>

          <AnimatedCard
            delay={0.2}
            style={{ padding: '24px', cursor: 'pointer' }}
            onClick={() => navigateToOperations('credit')}
            title="View Incomes"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <TrendingUp color="var(--success)" />
              <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>Total Encaissé (Bailleur)</h3>
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--success)' }}>
              <AnimatedNumber value={report.data.resume.total_credit_officiel} prefix="+" suffix={` ${currency}`} />
            </div>

            {report.data.resume.total_credit_externe > 0 && (
              <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.1)', fontSize: '0.9rem', color: 'var(--accent-primary)' }}>
                + Financement Externe: <AnimatedNumber value={report.data.resume.total_credit_externe} suffix={` ${currency}`} />
              </div>
            )}
          </AnimatedCard>

          <AnimatedCard delay={0.3} style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <TrendingDown color="var(--warning)" />
              <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('finance.reste_a_encaisser', 'Reste à Encaisser')}</h3>
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--warning)' }}>
              <AnimatedNumber value={report.data.resume.reste_a_encaisser} suffix={` ${currency}`} />
            </div>
          </AnimatedCard>

          <AnimatedCard delay={0.4} style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <PieChart color="var(--accent-primary)" />
              <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('finance.taux_encaissement', "Taux d'encaissement")}</h3>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <div style={{ fontSize: '1.8rem', fontWeight: 700 }}>
                <AnimatedNumber value={report.data.resume.taux_encaissement} format="percentage" suffix="%" />
              </div>
              <div style={{ fontSize: '1.2rem', fontWeight: 500, color: 'var(--warning)', alignSelf: 'flex-end' }}>
                {t('finance.taux_reste_encaissement', 'Reste')}: <AnimatedNumber value={report.data.resume.budget_conventionne > 0 ? (100 - report.data.resume.taux_encaissement) : 0} format="percentage" suffix="%" />
              </div>
            </div>
            <div style={{ width: '100%', background: 'rgba(255,255,255,0.1)', height: '8px', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ width: `${Math.min(report.data.resume.taux_encaissement, 100)}%`, background: 'var(--success)', height: '100%', transition: 'width 1.5s ease-out' }}></div>
            </div>
          </AnimatedCard>
        </div>
      </div>

      {/* Section 2: Dépenses */}
      <div>
        <h2 style={{ fontSize: '1.4rem', color: 'var(--text-primary)', marginBottom: '16px' }}>
          {t('finance.spending_progress', 'Avancement des Dépenses')}
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>

          <AnimatedCard
            delay={0.5}
            style={{ padding: '24px', cursor: 'pointer' }}
            onClick={() => navigateToOperations('debit')}
            title="View Expenses"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <TrendingDown color="var(--danger)" />
              <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('finance.total_depenses', 'Dépenses Totales')}</h3>
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--danger)' }}>
              <AnimatedNumber value={report.data.resume.total_debit} prefix="-" suffix={` ${currency}`} />
            </div>
          </AnimatedCard>

          <AnimatedCard delay={0.6} style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <Layers color="var(--accent-primary)" />
              <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('finance.reste_a_depenser', 'Reste à Dépenser (du total encaissé)')}</h3>
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--success)' }}>
              <AnimatedNumber value={report.data.resume.total_credit - report.data.resume.total_debit} suffix={` ${currency}`} />
            </div>
          </AnimatedCard>

          <AnimatedCard delay={0.7} style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <PieChart color="var(--danger)" />
              <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('finance.taux_depense', 'Taux de Dépense')}</h3>
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '8px' }}>
              <AnimatedNumber value={report.data.resume.total_credit > 0 ? ((report.data.resume.total_debit / report.data.resume.total_credit) * 100) : 0} format="percentage" suffix="%" />
            </div>
            <div style={{ width: '100%', background: 'rgba(255,255,255,0.1)', height: '8px', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ width: `${Math.min(report.data.resume.total_credit > 0 ? (report.data.resume.total_debit / report.data.resume.total_credit) * 100 : 0, 100)}%`, background: 'var(--danger)', height: '100%', transition: 'width 1.5s ease-out' }}></div>
            </div>
          </AnimatedCard>

          <AnimatedCard delay={0.8} style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <PieChart color="var(--warning)" />
              <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>{t('finance.taux_reste_depense', 'Taux Reste à Dépenser')}</h3>
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '8px', color: 'var(--warning)' }}>
              <AnimatedNumber value={report.data.resume.total_credit > 0 ? (100 - (report.data.resume.total_debit / report.data.resume.total_credit) * 100) : 0} format="percentage" suffix="%" />
            </div>
            <div style={{ width: '100%', background: 'rgba(255,255,255,0.1)', height: '8px', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ width: `${Math.min(report.data.resume.total_credit > 0 ? 100 - (report.data.resume.total_debit / report.data.resume.total_credit) * 100 : 0, 100)}%`, background: 'var(--warning)', height: '100%', transition: 'width 1.5s ease-out' }}></div>
            </div>
          </AnimatedCard>

        </div>
      </div>

      {/* Section 3: Solde Bancaire */}
      {project && project.bankAccount && (() => {
        const acc = project.bankAccount;
        const soldeActuel = acc.solde_actuel ?? (acc.solde_initial || 0);
        // نستخدم القيمة الثابتة للمشروع وإلا نستعمل القيمة القديمة كاحتياط
        const soldeInitial = project.solde_initial_du_compte ?? (acc.solde_initial_calcule ?? (acc.solde_initial || 0));
        const totalEncaisseOfficiel = report?.data?.resume?.total_credit_officiel || 0;
        const totalEncaisseExterne = report?.data?.resume?.total_credit_externe || 0;
        const totalEncaisse = report?.data?.resume?.total_credit || 0;
        const totalDepenses = report?.data?.resume?.total_debit || 0;
        const soldeTheorique = soldeInitial + totalEncaisse - totalDepenses;

        return (
          <div>
            <h2 style={{ fontSize: '1.4rem', color: 'var(--text-primary)', marginBottom: '16px' }}>
              Solde Bancaire
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>

              {/* Carte 1 — Solde Bancaire (solde réel du compte toutes projets confondus) */}
              <AnimatedCard delay={0.9} style={{ padding: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                  <Landmark color="var(--accent-primary)" />
                  <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>Solde Bancaire</h3>
                </div>
                <div style={{ fontSize: '1.8rem', fontWeight: 700 }}>
                  <AnimatedNumber value={soldeActuel} suffix={` ${currency}`} />
                </div>
                <div style={{ marginTop: '10px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  {acc.nom} — {acc.banque}
                </div>
              </AnimatedCard>

              {/* Carte 2 — Total Encaissé (Global) pour ce projet */}
              <AnimatedCard delay={1.0} style={{ padding: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                  <TrendingUp color="var(--success)" />
                  <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>Total Encaissé</h3>
                </div>
                <div style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--success)' }}>
                  <AnimatedNumber value={totalEncaisse} prefix="+" suffix={` ${currency}`} />
                </div>
                <div style={{ marginTop: '10px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Virements reçus (Bailleur & Externe)
                </div>
              </AnimatedCard>

              {/* Carte 3 — Solde Théorique (calculé depuis le début du projet) */}
              <AnimatedCard delay={1.1} style={{ padding: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                  <Wallet color={soldeTheorique >= 0 ? 'var(--accent-primary)' : 'var(--danger)'} />
                  <h3 style={{ margin: 0, fontWeight: 500, color: 'var(--text-secondary)' }}>Solde Théorique</h3>
                </div>
                <div style={{ fontSize: '1.8rem', fontWeight: 700, color: soldeTheorique >= 0 ? 'var(--accent-primary)' : 'var(--danger)' }}>
                  <AnimatedNumber value={soldeTheorique} suffix={` ${currency}`} />
                </div>
                <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.08)', fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <span>Solde initial du compte: <AnimatedNumber value={soldeInitial} suffix={` ${currency}`} /></span>
                  <span style={{ color: 'var(--success)' }}>+ Encaissé (Bailleur): <AnimatedNumber value={totalEncaisseOfficiel} /></span>
                  {totalEncaisseExterne > 0 && (
                    <span style={{ color: 'var(--success)' }}>+ Encaissé (Externe): <AnimatedNumber value={totalEncaisseExterne} /></span>
                  )}
                  <span style={{ color: 'var(--danger)' }}>− Dépenses: <AnimatedNumber value={totalDepenses} /></span>
                </div>
              </AnimatedCard>

            </div>
          </div>
        );
      })()}

    </div>
  );
}
