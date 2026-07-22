import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import Modal from '../components/Modal';
import { Plus, Wallet, FileText, Edit, Trash2, List } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

export default function BudgetLines() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [budgetLines, setBudgetLines] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Form State
  const [code, setCode] = useState('');
  const [intitule, setIntitule] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [budgetPrevu, setBudgetPrevu] = useState('');
  
  // Annexe 7 Fields
  const [isAnnexe7Mode, setIsAnnexe7Mode] = useState(false);
  const [unite, setUnite] = useState('');
  const [nbreUnites, setNbreUnites] = useState('');
  const [valeurUnitaire, setValeurUnitaire] = useState('');

  const [editingId, setEditingId] = useState(null);

  // Auto-calculate budget_prevu if in Annexe 7 mode
  useEffect(() => {
    if (isAnnexe7Mode) {
      const nbre = Number(nbreUnites) || 0;
      const valeur = Number(valeurUnitaire) || 0;
      setBudgetPrevu((nbre * valeur).toString());
    }
  }, [nbreUnites, valeurUnitaire, isAnnexe7Mode]);

  useEffect(() => {
    // Fetch initial filter data
    Promise.all([
      api.get('/projects'),
      api.get('/categories')
    ]).then(([projRes, catRes]) => {
      setProjects(projRes.data.data);
      setCategories(catRes.data.data);
      
      if (projRes.data.data.length > 0) {
        const savedProjectId = localStorage.getItem('lastSelectedProjectId');
        const projectExists = projRes.data.data.some(p => p._id === savedProjectId);
        setSelectedProjectId(projectExists ? savedProjectId : projRes.data.data[0]._id);
      } else {
        setLoading(false);
      }
    });
  }, []);

  useEffect(() => {
    if (selectedProjectId) {
      fetchBudgetLines();
    }
  }, [selectedProjectId]);

  const fetchBudgetLines = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/finance/budget-lines?projectId=${selectedProjectId}`);
      setBudgetLines(res.data.data);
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
        code, 
        intitule, 
        categoryId,
        budget_prevu: Number(budgetPrevu),
        unite: isAnnexe7Mode ? unite : '',
        nbre_unites: isAnnexe7Mode ? Number(nbreUnites) : null,
        valeur_unitaire: isAnnexe7Mode ? Number(valeurUnitaire) : null
      };
      
      if (editingId) {
        await api.put(`/finance/budget-lines/${editingId}`, payload);
      } else {
        await api.post('/finance/budget-lines', payload);
      }
      setIsModalOpen(false);
      setCode(''); setIntitule(''); setCategoryId(''); setBudgetPrevu(''); 
      setUnite(''); setNbreUnites(''); setValeurUnitaire(''); setIsAnnexe7Mode(false);
      setEditingId(null);
      fetchBudgetLines();
    } catch (err) {
      alert('Error saving budget line: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleEdit = (line) => {
    setCode(line.code);
    setIntitule(line.intitule);
    setCategoryId(line.categoryId?._id || line.categoryId || '');
    setBudgetPrevu(line.budget_prevu);
    
    if (line.nbre_unites !== null && line.nbre_unites !== undefined) {
      setIsAnnexe7Mode(true);
      setUnite(line.unite || '');
      setNbreUnites(line.nbre_unites);
      setValeurUnitaire(line.valeur_unitaire);
    } else {
      setIsAnnexe7Mode(false);
      setUnite('');
      setNbreUnites('');
      setValeurUnitaire('');
    }

    setEditingId(line._id);
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('budget_lines.delete_confirm'))) return;
    try {
      await api.delete(`/finance/budget-lines/${id}`);
      fetchBudgetLines();
    } catch (err) {
      alert('Error deleting budget line: ' + (err.response?.data?.error || err.message));
    }
  };

  if (loading && projects.length === 0) return <div>{t('common.loading')}</div>;

  return (
    <>
      <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
        <div>
          <h1>{t('budget_lines.title')}</h1>
          <p className="subtitle">{t('budget_lines.subtitle')}</p>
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

          <button className="btn btn-primary" onClick={() => {
            setCode(''); setIntitule(''); setCategoryId(''); setBudgetPrevu(''); 
            setUnite(''); setNbreUnites(''); setValeurUnitaire(''); setIsAnnexe7Mode(false);
            setEditingId(null); setIsModalOpen(true);
          }} disabled={!selectedProjectId}>
            <Plus size={18} /> {t('budget_lines.add_line')}
          </button>
        </div>
      </div>

      <div className="glass-panel table-container">
        <table className="table">
          <thead>
            <tr>
              <th>{t('budget_lines.code')}</th>
              <th>{t('budget_lines.description')}</th>
              <th>{t('budget_lines.category')}</th>
              <th>{t('budget_lines.allocated')}</th>
              <th>{t('budget_lines.available')}</th>
              <th>{t('budget_lines.spent')}</th>
              <th>{t('budget_lines.execution')}</th>
              <th style={{ textAlign: 'right' }}></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
               <tr><td colSpan="8" style={{ textAlign: 'center', padding: '32px' }}>{t('common.loading')}</td></tr>
            ) : budgetLines.length === 0 ? (
              <tr><td colSpan="8" style={{ textAlign: 'center', padding: '32px' }}>{t('budget_lines.no_lines')}</td></tr>
            ) : budgetLines.map(line => (
              <tr key={line._id}>
                <td style={{ fontWeight: 600 }}>{line.code}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <FileText size={16} color="var(--accent-primary)" />
                    {line.intitule}
                  </div>
                </td>
                <td style={{ color: 'var(--text-secondary)' }}>{line.categoryId?.name || 'N/A'}</td>
                <td style={{ fontWeight: 600 }}>{line.budget_prevu.toLocaleString()} MAD</td>
                <td style={{ color: 'var(--success)', fontWeight: 600 }}>{line.solde_restant.toLocaleString()} MAD</td>
                <td style={{ color: 'var(--danger)', fontWeight: 600 }}>{line.depenses_reelles.toLocaleString()} MAD</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ flex: 1, background: 'rgba(255,255,255,0.1)', height: '6px', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(line.taux_consomme, 100)}%`, background: 'var(--warning)', height: '100%' }}></div>
                    </div>
                    <span style={{ fontSize: '0.85rem' }}>{line.taux_consomme}%</span>
                  </div>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                    <button className="icon-btn" title="Voir les opérations" onClick={() => navigate(`/operations?projectId=${selectedProjectId}&budgetLineId=${line._id}`)}>
                      <List size={18} />
                    </button>
                    <button className="icon-btn" title={t('budget_lines.edit')} onClick={() => handleEdit(line)}>
                      <Edit size={18} />
                    </button>
                    <button className="icon-btn danger" title={t('budget_lines.delete')} onClick={() => handleDelete(line._id)}>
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

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? t('budget_lines.edit') : t('budget_lines.add_line')}>
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '16px' }}>
            <div className="input-group">
              <label>{t('budget_lines.code')} *</label>
              <input type="text" className="input-field" placeholder="e.g. 1.1" value={code} onChange={e => setCode(e.target.value)} required />
            </div>
            <div className="input-group">
              <label>{t('budget_lines.description')} *</label>
              <input type="text" className="input-field" value={intitule} onChange={e => setIntitule(e.target.value)} required />
            </div>
          </div>
          
          <div className="input-group">
            <label>{t('budget_lines.category')} *</label>
            <select className="input-field" value={categoryId} onChange={e => setCategoryId(e.target.value)} required>
              <option value="" disabled>Select Category</option>
              {categories.map(c => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="input-group" style={{ marginBottom: '16px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input type="checkbox" checked={isAnnexe7Mode} onChange={e => setIsAnnexe7Mode(e.target.checked)} />
              Détails Avancés (Annexe VII Mode)
            </label>
          </div>

          {isAnnexe7Mode ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '16px', background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)' }}>
              <div className="input-group">
                <label>Unité (ex: Mois, Pax) *</label>
                <input type="text" className="input-field" value={unite} onChange={e => setUnite(e.target.value)} required />
              </div>
              <div className="input-group">
                <label>Nbre d'unités *</label>
                <input type="number" min="0" step="0.01" className="input-field" value={nbreUnites} onChange={e => setNbreUnites(e.target.value)} required />
              </div>
              <div className="input-group">
                <label>Valeur unitaire *</label>
                <input type="number" min="0" step="0.01" className="input-field" value={valeurUnitaire} onChange={e => setValeurUnitaire(e.target.value)} required />
              </div>
            </div>
          ) : null}

          <div className="input-group">
            <label>{t('budget_lines.allocated')} (MAD) *</label>
            <input type="number" min="0" className="input-field" value={budgetPrevu} onChange={e => setBudgetPrevu(e.target.value)} required disabled={isAnnexe7Mode} />
            {isAnnexe7Mode && <small style={{ color: 'var(--success)' }}>Calculé automatiquement (Nbre × Valeur)</small>}
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }}>
            {t('budget_lines.save')}
          </button>
        </form>
      </Modal>
    </>
  );
}
