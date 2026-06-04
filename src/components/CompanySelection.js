import React, { useRef } from 'react';
import { FiEdit, FiDownload, FiUpload } from 'react-icons/fi';
import { initials } from '../utils/invoice';
import { exportAll, importAll } from '../utils/storage';
import { useToast } from './Toast';

const CompanySelection = ({ companies, onSelectCompany, onEditCompany }) => {
  const toast = useToast();
  const fileInput = useRef(null);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(exportAll(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `billease-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Backup downloaded', 'success');
  };

  const handleImport = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        importAll(JSON.parse(reader.result));
        window.location.reload();
      } catch (err) {
        toast('Invalid backup file', 'error');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Carbide Tools Billing</h1>
        <p>Select a company to view its invoices and create new ones</p>
      </div>

      <div className="company-cards">
        {companies.map((company) => (
          <div key={company.id} className="company-card" onClick={() => onSelectCompany(company)}>
            <button
              className="card-edit-button"
              title="Edit company details"
              onClick={(e) => {
                e.stopPropagation();
                onEditCompany(company);
              }}
            >
              <FiEdit />
            </button>
            <div className="company-avatar">{initials(company.name)}</div>
            <h2>{company.name}</h2>
            <p>{company.description}</p>
            <button className="btn btn-primary" style={{ width: '100%' }}>Open</button>
          </div>
        ))}
      </div>

      <div className="backup-bar">
        <span className="muted">Keep your data safe — back it up regularly.</span>
        <div className="backup-actions">
          <button className="btn btn-secondary btn-sm" onClick={handleExport}>
            <FiDownload /> Export backup
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => fileInput.current.click()}>
            <FiUpload /> Import backup
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={handleImport}
          />
        </div>
      </div>
    </div>
  );
};

export default CompanySelection;
