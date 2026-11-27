import { motion } from 'framer-motion';
import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import Modal from '@/shared/components/Modal';
import { useTranslation } from 'react-i18next';

const operationSchema = z.object({
  type: z.enum(['debit', 'credit']),
  journalType: z.string(),
  projectId: z.string().min(1, 'Project is required'),
  bankAccountId: z.string().optional().nullable(),
  libelle: z.string().min(1, 'Description is required'),
  montant: z.preprocess((val) => Number(val), z.number().min(0.01, 'Amount must be greater than 0')),
  ligneBudgetaireId: z.string().optional().nullable(),
  sourceFinancement: z.string().optional().nullable(),
  codeImputation: z.string().optional().nullable(),
  numeroPiece: z.string().optional().nullable(),
  datePiece: z.string().optional().nullable(),
  beneficiaire: z.string().optional().nullable(),
  datePaiement: z.string().optional().nullable(),
  modalitePaiement: z.string().optional().nullable(),
  numeroCheque: z.string().optional().nullable(),
});

export default function OperationFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  projects,
  budgetLines,
  bankAccounts = [],
  isEditing
}) {
  const { t } = useTranslation();

  const { register, handleSubmit, reset, watch, setValue, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(operationSchema),
    defaultValues: initialData
  });

  useEffect(() => {
    if (isOpen) {
      reset(initialData);
    }
  }, [isOpen, initialData, reset]);

  const type = watch('type');
  const journalType = watch('journalType');
  const modalitePaiement = watch('modalitePaiement');

  useEffect(() => {
    if (journalType === 'CAISSE') {
      setValue('modalitePaiement', 'Espèces');
      setValue('numeroCheque', '');
    } else if (journalType === 'BANQUE' && modalitePaiement === 'Espèces') {
      setValue('modalitePaiement', '');
    }
  }, [journalType, setValue]); // only trigger when journalType changes

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEditing ? t('operations.edit', 'Modifier Opération') : t('operations.new', 'Nouvelle Opération')}>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div className="input-group">
            <label>{t('operations.type')} *</label>
            <select className="input-field" {...register('type')}>
              <option value="debit">{t('operations.expense')}</option>
              <option value="credit">{t('operations.income')}</option>
            </select>
            {errors.type && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.type.message}</span>}
          </div>
          <div className="input-group">
            <label>{t('operations.journal')} *</label>
            <select className="input-field" {...register('journalType')}>
              <option value="BANQUE">BANQUE</option>
              <option value="CAISSE">CAISSE</option>
            </select>
            {errors.journalType && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.journalType.message}</span>}
          </div>
        </div>

        <div className="input-group">
          <label>{t('operations.project')} *</label>
          <select className="input-field" {...register('projectId')} disabled={isEditing}>
            <option value="" disabled>Select Project</option>
            {projects.map(p => (
              <option key={p._id} value={p._id}>{p.nom}</option>
            ))}
          </select>
          {errors.projectId && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.projectId.message}</span>}
        </div>

        {/* Compte Bancaire is automatically handled based on Project */}

        <div className="input-group">
          <label>{t('operations.description')} *</label>
          <input type="text" className="input-field" {...register('libelle')} />
          {errors.libelle && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.libelle.message}</span>}
        </div>


        <div className="input-group">
          <label>{t('operations.amount')} (MAD) *</label>
          <input type="number" min="0" step="0.01" className="input-field" {...register('montant')} />
          {errors.montant && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.montant.message}</span>}
        </div>

        <div className="input-group">
          <label>{t('operations.link_budget')}</label>
          <select className="input-field" {...register('ligneBudgetaireId')}>
            <option value="">{t('operations.no_budget_line')}</option>
            {budgetLines.map(bl => (
              <option key={bl._id} value={bl._id}>{bl.code} - {bl.intitule} (Dispo: {bl.solde_restant?.toLocaleString() || 0} MAD)</option>
            ))}
          </select>
        </div>

        {type === 'credit' && (
          <div className="input-group">
            <label>Source de Financement</label>
            <select className="input-field" {...register('sourceFinancement')}>
              <option value="BUDGET_OFFICIEL">Budget Officiel (Bailleur Principal)</option>
              <option value="FINANCEMENT_EXTERNE">Financement Externe / Autre</option>
            </select>
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div className="input-group">
            <label>Code (ex: Code imputation)</label>
            <input type="text" className="input-field" {...register('codeImputation')} />
          </div>
        </div>


        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div className="input-group">
            <label>Date de la piece</label>
            <input type="date" className="input-field" {...register('datePiece')} />
          </div>
          <div className="input-group">
            <label>Date de paiement</label>
            <input type="date" className="input-field" {...register('datePaiement')} />
          </div>
        </div>


        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div className="input-group">
            <label>Modalité paiement</label>
            <select className="input-field" {...register('modalitePaiement')}>
              <option value="">-- Sélectionnez --</option>
              {journalType === 'CAISSE' ? (
                <option value="Espèces">Espèces</option>
              ) : (
                <>
                  <option value="Chèque">Chèque</option>
                  <option value="Virement">Virement</option>
                  <option value="Carte Bancaire">Carte Bancaire</option>
                  <option value="Mise a disposition">Mise à disposition</option>
                  <option value="prélèvement">Prélèvement</option>
                  <option value="Autre">Autre</option>
                </>
              )}
            </select>
          </div>
          <div className="input-group">
            <label>No. chèque</label>
            <input type="text" className="input-field" {...register('numeroCheque')} disabled={journalType === 'CAISSE'} />
          </div>
        </div>

        <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }} disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : t('common.save')}
        </motion.button>
      </form>
    </Modal>
  );
}
