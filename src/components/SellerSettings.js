import React, { useState } from 'react';
import { FiArrowLeft, FiSave } from 'react-icons/fi';
import { read, write, KEYS } from '../utils/storage';
import { useToast } from './Toast';

const FIELDS = [
  { key: 'name', label: 'Company Name *' },
  { key: 'description', label: 'Description' },
  { key: 'regdAddress', label: 'Registered Address' },
  { key: 'place', label: 'Place / Pincode line (e.g. Maharashtra-400606)' },
  { key: 'mobile', label: 'Mobile No.' },
  { key: 'udyogAadhaar', label: 'Udyog Aadhaar No.' },
  { key: 'gstin', label: 'GSTIN' },
  { key: 'stateCode', label: 'State Code (e.g. 27)' },
];

const SellerSettings = ({ seller, onBack, onSaved }) => {
  const toast = useToast();
  const [form, setForm] = useState({ ...seller });

  const handleSave = () => {
    if (!form.name || !form.stateCode) {
      toast('Company name and state code are required', 'error');
      return;
    }
    const sellers = read(KEYS.sellers, []);
    write(KEYS.sellers, sellers.map((s) => (s.id === seller.id ? { ...s, ...form } : s)));
    toast('Company details saved', 'success');
    onSaved();
  };

  return (
    <div className="seller-settings">
      <div className="list-toolbar">
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <FiArrowLeft /> Back
        </button>
        <button className="btn btn-primary" onClick={handleSave}>
          <FiSave /> Save Company Details
        </button>
      </div>

      <h1 className="page-title">Company Details</h1>
      <p className="page-subtitle">These details appear on every invoice for this company.</p>

      <div className="card settings-form">
        {FIELDS.map(({ key, label }) => (
          <div className="form-group" key={key}>
            <label className="form-label">{label}</label>
            <input
              type="text"
              className="form-control"
              value={form[key] || ''}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export default SellerSettings;
