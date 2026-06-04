import React from 'react';
import { FiRepeat } from 'react-icons/fi';
import { initials } from '../utils/invoice';

const AppBar = ({ company, onSwitchCompany }) => (
  <header className="app-bar no-print">
    <div className="app-brand">
      <span className="brand-mark">₹</span>
      <span className="brand-name">Bill<span>Ease</span></span>
    </div>
    {company && (
      <div className="app-bar-right">
        <span className="app-bar-company">
          <span className="appbar-avatar">{initials(company.name)}</span>
          <strong>{company.name}</strong>
        </span>
        <button className="btn btn-ghost btn-sm" onClick={onSwitchCompany}>
          <FiRepeat /> Switch
        </button>
      </div>
    )}
  </header>
);

export default AppBar;
