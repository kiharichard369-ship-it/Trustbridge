import React, { useState } from 'react';
import { 
  exportToCSV, 
  exportToPDF, 
  exportToExcelAdvanced,
  exportMultiSheetExcel,
  getTimestamp 
} from '../utils/exportUtils';
import '../styles/ExportButton.css';

const ExportButton = ({ data, filename = 'export', multi = false }) => {
  const [showMenu, setShowMenu] = useState(false);

  const handleExport = (format) => {
    const ts = getTimestamp();
    const fullFilename = `${filename}_${ts}`;

    if (multi) {
      exportMultiSheetExcel(data, `${fullFilename}.xlsx`);
    } else {
      switch (format) {
        case 'csv':
          exportToCSV(data, `${fullFilename}.csv`);
          break;
        case 'json':
          // eslint-disable-next-line no-undef
          exportToJSON(data, `${fullFilename}.json`);
          break;
        case 'pdf':
          exportToPDF(data, `${fullFilename}.pdf`, filename);
          break;
        case 'excel':
          exportToExcelAdvanced(data, `${fullFilename}.xlsx`);
          break;
        default:
          break;
      }
    }
    setShowMenu(false);
  };

  return (
    <div className="export-button-wrapper">
      <button 
        className="export-button"
        onClick={() => setShowMenu(!showMenu)}
      >
        📥 Export
      </button>
      {showMenu && (
        <div className="export-menu">
          <button onClick={() => handleExport('csv')} className="export-option">
            📄 Export as CSV
          </button>
          <button onClick={() => handleExport('excel')} className="export-option">
            📊 Export as Excel
          </button>
          <button onClick={() => handleExport('pdf')} className="export-option">
            📑 Export as PDF
          </button>
          <button onClick={() => handleExport('json')} className="export-option">
            ⚙️ Export as JSON
          </button>
        </div>
      )}
    </div>
  );
};

export default ExportButton;