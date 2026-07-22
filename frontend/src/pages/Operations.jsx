import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import Modal from '../components/Modal';
import { Plus, Edit, Trash2, Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { generateJournalExcel } from '../utils/exportExcel';
import { RefreshCw } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

export default function Operations() {
  const { t } = useTranslation();
  const [projects, setProjects] = useState([]);
  const [budgetLines, setBudgetLines] = useState([]);
  const [operations, setOperations] = useState([]);
  
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Form State
  const [journalType, setJournalType] = useState('BANQUE');
  const [libelle, setLibelle] = useState('');
  const [type, setType] = useState('debit'); // debit or credit
  const [montant, setMontant] = useState('');
  const [ligneBudgetaireId, setLigneBudgetaireId] = useState('');
  const [editingId, setEditingId] = useState(null);
  
  // Google Sheets State
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [spreadsheetId, setSpreadsheetId] = useState(localStorage.getItem('savedSpreadsheetId') || '1s80TG0einzjIio4dAyQjgdCaRrm9JUpZTHVN_oG-iPU');
  const [syncing, setSyncing] = useState(false);
  
  // Display Filter
  const [searchParams, setSearchParams] = useSearchParams();
  const [filterType, setFilterType] = useState('all');
  const [filterJournal, setFilterJournal] = useState('all');
  const [filterBudgetLineId, setFilterBudgetLineId] = useState(searchParams.get('budgetLineId') || 'all');

  useEffect(() => {
    const savedFilter = localStorage.getItem('shortcutFilter');
    if (savedFilter) {
      setFilterType(savedFilter);
      localStorage.removeItem('shortcutFilter');
    }

    api.get('/projects').then(res => {
      setProjects(res.data.data);
      if (res.data.data.length > 0) {
        const urlProjectId = searchParams.get('projectId');
        const savedProjectId = localStorage.getItem('lastSelectedProjectId');
        
        let initialProjId = '';
        if (urlProjectId && res.data.data.some(p => p._id === urlProjectId)) {
          initialProjId = urlProjectId;
        } else if (savedProjectId && res.data.data.some(p => p._id === savedProjectId)) {
          initialProjId = savedProjectId;
        } else {
          initialProjId = res.data.data[0]._id;
        }
        setSelectedProjectId(initialProjId);
      } else {
        setLoading(false);
      }
    });
  }, []);

  useEffect(() => {
    if (selectedProjectId) {
      fetchOperations();
      // Fetch budget lines for the selected project to populate the dropdown
      api.get(`/finance/budget-lines?projectId=${selectedProjectId}`).then(res => {
        setBudgetLines(res.data.data);
      });
    }
  }, [selectedProjectId]);

  const fetchOperations = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/finance/operations?projectId=${selectedProjectId}`);
      setOperations(res.data.data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        projectId: selectedProjectId,
        journalType,
        libelle,
        debit: type === 'debit' ? Number(montant) : 0,
        credit: type === 'credit' ? Number(montant) : 0,
        ligne_budgetaire_id: ligneBudgetaireId || undefined
      };
      
      if (editingId) {
        await api.put(`/finance/operations/${editingId}`, payload);
      } else {
        await api.post('/finance/operations', payload);
      }
      setIsModalOpen(false);
      setLibelle(''); setMontant(''); setLigneBudgetaireId(''); setEditingId(null);
      fetchOperations();
    } catch (err) {
      alert('Error recording operation: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleEdit = (op) => {
    setJournalType(op.journalType);
    setLibelle(op.libelle);
    setType(op.debit > 0 ? 'debit' : 'credit');
    setMontant(Math.max(op.debit, op.credit));
    setLigneBudgetaireId(op.ligne_budgetaire_id?._id || op.ligne_budgetaire_id || '');
    setEditingId(op._id);
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('operations.delete_confirm'))) return;
    try {
      await api.delete(`/finance/operations/${id}`);
      fetchOperations();
    } catch (err) {
      alert('Error deleting operation: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleSyncToGoogle = async (e) => {
    e.preventDefault();
    if (!spreadsheetId) return;
    setSyncing(true);
    localStorage.setItem('savedSpreadsheetId', spreadsheetId);

    try {
      const res = await api.post('/integrations/google-sheets/sync', {
        spreadsheetId,
        projectId: selectedProjectId || 'all'
      });
      alert(res.data.message);
      setIsSyncModalOpen(false);
    } catch (err) {
      alert('Error syncing to Google Sheets: ' + (err.response?.data?.error || err.response?.data?.message || err.message));
    }
    setSyncing(false);
  };

  const filteredOperations = operations.filter(op => {
    let matchType = true;
    if (filterType === 'credit') matchType = op.credit > 0;
    if (filterType === 'debit') matchType = op.debit > 0;

    let matchJournal = true;
    if (filterJournal !== 'all') matchJournal = op.journalType === filterJournal;

    let matchBudgetLine = true;
    if (filterBudgetLineId !== 'all') matchBudgetLine = (op.ligne_budgetaire_id?._id || op.ligne_budgetaire_id) === filterBudgetLineId;

    return matchType && matchJournal && matchBudgetLine;
  });

  if (loading && projects.length === 0) return <div>{t('common.loading')}</div>;

  return (
    <>
      <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
        <div>
          <h1>{t('operations.title')}</h1>
          <p className="subtitle">{t('operations.subtitle')}</p>
        </div>
        
        <div style={{ display: 'flex', gap: '16px' }}>
          <select 
            className="input-field" 
            style={{ width: 'auto', marginBottom: 0 }}
            value={selectedProjectId}
            onChange={(e) => {
              setSelectedProjectId(e.target.value);
              localStorage.setItem('lastSelectedProjectId', e.target.value);
            }}
          >
            <option value="" disabled>{t('budget_lines.select_project')}</option>
            {projects.map(p => (
              <option key={p._id} value={p._id}>{p.nom}</option>
            ))}
          </select>

          <select 
            className="input-field" 
            style={{ width: 'auto', marginBottom: 0 }}
            value={filterJournal}
            onChange={(e) => setFilterJournal(e.target.value)}
          >
            <option value="all">-- Tous les Journaux --</option>
            <option value="BANQUE">BANQUE</option>
            <option value="CAISSE">CAISSE</option>
          </select>

          <select 
            className="input-field" 
            style={{ width: 'auto', marginBottom: 0 }}
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
          >
            <option value="all">-- Tous les Types --</option>
            <option value="credit">{t('operations.income')}</option>
            <option value="debit">{t('operations.expense')}</option>
          </select>

          <select 
            className="input-field" 
            style={{ width: 'auto', marginBottom: 0, maxWidth: '200px' }}
            value={filterBudgetLineId}
            onChange={(e) => {
              setFilterBudgetLineId(e.target.value);
              if (searchParams.has('budgetLineId')) {
                searchParams.delete('budgetLineId');
                setSearchParams(searchParams);
              }
            }}
          >
            <option value="all">-- Toutes les Lignes --</option>
            {budgetLines.map(bl => (
              <option key={bl._id} value={bl._id}>{bl.code} - {bl.intitule}</option>
            ))}
          </select>

          <button className="btn btn-primary" onClick={() => {
            setLibelle(''); setMontant(''); setLigneBudgetaireId(''); setEditingId(null); setIsModalOpen(true);
          }} disabled={!selectedProjectId}>
            <Plus size={18} /> {t('operations.new_operation')}
          </button>

          <button 
            className="btn btn-primary" 
            style={{ padding: '10px 16px', display: 'flex', gap: '8px', background: 'var(--success)' }}
            disabled={filteredOperations.length === 0}
            onClick={() => {
              const proj = projects.find(p => p._id === selectedProjectId);
              const projName = proj ? proj.nom : '';
              generateJournalExcel(filteredOperations, projName, { journal: filterJournal, type: filterType }, t);
            }}
          >
            <Download size={18} /> {t('common.export') || 'Exporter'}
          </button>
          
          <button 
            className="btn btn-primary" 
            style={{ padding: '10px 16px', display: 'flex', gap: '8px', background: '#10b981' }}
            onClick={() => setIsSyncModalOpen(true)}
          >
            <RefreshCw size={18} /> Sync Google Sheets
          </button>
        </div>
      </div>

      <div className="glass-panel table-container">
        <table className="table">
          <thead>
            <tr>
              <th>{t('operations.no')}</th>
              <th>{t('operations.date')}</th>
              <th>{t('operations.journal')}</th>
              <th>{t('operations.description')}</th>
              <th>{t('operations.budget_line')}</th>
              <th>{t('operations.amount')}</th>
              <th style={{ textAlign: 'right' }}></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
               <tr><td colSpan="7" style={{ textAlign: 'center', padding: '32px' }}>{t('common.loading')}</td></tr>
            ) : filteredOperations.length === 0 ? (
              <tr><td colSpan="7" style={{ textAlign: 'center', padding: '32px' }}>{t('operations.no_operations')}</td></tr>
            ) : filteredOperations.map(op => (
              <tr key={op._id}>
                <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{op.numero_operation}</td>
                <td style={{ fontSize: '0.9rem' }}>{new Date(op.date).toLocaleDateString()}</td>
                <td>
                  <span className="badge">{op.journalType}</span>
                </td>
                <td style={{ fontWeight: 500 }}>{op.libelle}</td>
                <td style={{ color: 'var(--text-secondary)' }}>
                  {op.ligne_budgetaire_id ? `${op.ligne_budgetaire_id.code} - ${op.ligne_budgetaire_id.intitule}` : '-'}
                </td>
                <td style={{ 
                  color: op.debit > 0 ? 'var(--danger)' : 'var(--success)', 
                  fontWeight: 700 
                }}>
                  {op.debit > 0 ? '-' : '+'}{Math.max(op.debit, op.credit).toLocaleString()} MAD
                </td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                    <button className="icon-btn" title={t('operations.edit')} onClick={() => handleEdit(op)}>
                      <Edit size={18} />
                    </button>
                    <button className="icon-btn danger" title={t('operations.delete')} onClick={() => handleDelete(op._id)}>
                      <Trash2 size={18} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? t('operations.edit') : t('operations.new')}>
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="input-group">
              <label>{t('operations.type')} *</label>
              <select className="input-field" value={type} onChange={e => setType(e.target.value)} required>
                <option value="debit">{t('operations.expense')}</option>
                <option value="credit">{t('operations.income')}</option>
              </select>
            </div>
            <div className="input-group">
              <label>{t('operations.journal')} *</label>
              <select className="input-field" value={journalType} onChange={e => setJournalType(e.target.value)} required>
                <option value="BANQUE">BANQUE</option>
                <option value="CAISSE">CAISSE</option>
              </select>
            </div>
          </div>
          
          <div className="input-group">
            <label>{t('operations.project')} *</label>
            <select className="input-field" value={selectedProjectId} onChange={e => {
              setSelectedProjectId(e.target.value);
              setLigneBudgetaireId('');
            }} required disabled={!!editingId}>
              <option value="" disabled>Select Project</option>
              {projects.map(p => (
                <option key={p._id} value={p._id}>{p.nom}</option>
              ))}
            </select>
          </div>

          <div className="input-group">
            <label>{t('operations.description')} *</label>
            <input type="text" className="input-field" value={libelle} onChange={e => setLibelle(e.target.value)} required />
          </div>

          <div className="input-group">
            <label>{t('operations.amount')} (MAD) *</label>
            <input type="number" min="0" className="input-field" value={montant} onChange={e => setMontant(e.target.value)} required />
          </div>

          <div className="input-group">
            <label>{t('operations.link_budget')}</label>
            <select className="input-field" value={ligneBudgetaireId} onChange={e => setLigneBudgetaireId(e.target.value)}>
              <option value="">{t('operations.no_budget_line')}</option>
              {budgetLines.map(bl => (
                <option key={bl._id} value={bl._id}>{bl.code} - {bl.intitule}</option>
              ))}
            </select>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }}>
            {t('common.save')}
          </button>
        </form>
      </Modal>

      <Modal isOpen={isSyncModalOpen} onClose={() => setIsSyncModalOpen(false)} title="Sync to Google Sheets">
        <form onSubmit={handleSyncToGoogle}>
          <div className="input-group">
            <label>Google Spreadsheet ID *</label>
            <input 
              type="text" 
              className="input-field" 
              placeholder="e.g. 1BxiMVs0XRYFgwnTE... (from URL)" 
              value={spreadsheetId} 
              onChange={e => setSpreadsheetId(e.target.value)} 
              required 
            />
            <small style={{ color: 'var(--text-secondary)' }}>
              Make sure to share your sheet with the service account email before syncing!
            </small>
          </div>
          
          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px', background: '#10b981' }} disabled={syncing}>
            {syncing ? 'Syncing...' : 'Start Sync'}
          </button>
        </form>
      </Modal>
    </>
  );
}
