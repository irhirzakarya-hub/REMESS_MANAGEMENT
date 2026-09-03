import React from 'react';
import { useTranslation } from 'react-i18next';

/**
 * A reusable DataTable component.
 * 
 * @param {Array} columns - Array of column definitions: { header: 'Name', accessor: 'key', render: (row) => JSX, align: 'left|center|right' }
 * @param {Array} data - Array of row data
 * @param {boolean} loading - Loading state
 * @param {string} emptyText - Text to display when data is empty
 */
export default function DataTable({ columns, data, loading, emptyText = 'No data available' }) {
  const { t } = useTranslation();

  return (
    <div className="glass-panel table-container">
      <table className="table">
        <thead>
          <tr>
            {columns.map((col, index) => (
              <th key={index} style={{ textAlign: col.align || 'left', padding: '12px 16px' }}>
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={columns.length} style={{ textAlign: 'center', padding: '32px' }}>
                {t('common.loading')}
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} style={{ textAlign: 'center', padding: '32px' }}>
                {emptyText}
              </td>
            </tr>
          ) : (
            data.map((row, rowIndex) => (
              <tr key={row._id || rowIndex}>
                {columns.map((col, colIndex) => (
                  <td key={colIndex} style={{ textAlign: col.align || 'left', padding: '12px 16px' }}>
                    {col.render ? col.render(row) : row[col.accessor]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
