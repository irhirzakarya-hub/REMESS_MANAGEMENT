import { motion } from 'framer-motion';
import React, { useState } from 'react';
import { Search, List, LayoutGrid } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function DataLayout({ 
  searchTerm, 
  setSearchTerm, 
  renderTable, 
  renderGrid 
}) {
  const { t } = useTranslation();
  const [viewMode, setViewMode] = useState('list');

  return (
    <>
      <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: '300px' }}>
          <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input
            type="text"
            className="input-field"
            placeholder={t('common.search', 'Search...')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ paddingLeft: '40px', width: '100%', marginBottom: 0 }}
          />
        </div>
        
        <div style={{ display: 'flex', gap: '4px', background: 'var(--bg-secondary)', padding: '4px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }}
            onClick={() => setViewMode('list')}
            className="icon-btn"
            style={{ background: viewMode === 'list' ? 'var(--bg-primary)' : 'transparent', boxShadow: viewMode === 'list' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none', color: viewMode === 'list' ? 'var(--text-primary)' : 'var(--text-secondary)' }}
            title={t('common.list_view', 'Vue liste')}
          >
            <List size={18} />
          </motion.button>
          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }}
            onClick={() => setViewMode('grid')}
            className="icon-btn"
            style={{ background: viewMode === 'grid' ? 'var(--bg-primary)' : 'transparent', boxShadow: viewMode === 'grid' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none', color: viewMode === 'grid' ? 'var(--text-primary)' : 'var(--text-secondary)' }}
            title={t('common.grid_view', 'Vue grille')}
          >
            <LayoutGrid size={18} />
          </motion.button>
        </div>
      </div>
      
      {viewMode === 'list' ? renderTable() : renderGrid()}
    </>
  );
}
