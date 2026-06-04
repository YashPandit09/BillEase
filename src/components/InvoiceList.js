import React, { useState } from 'react';
import { FiArrowLeft, FiPlus, FiSettings, FiTrash2, FiFileText, FiSearch } from 'react-icons/fi';
import { read, write, KEYS } from '../utils/storage';
import { formatAmount, financialYear, initials } from '../utils/invoice';
import { useToast } from './Toast';
import ConfirmDialog from './ConfirmDialog';

const InvoiceList = ({ seller, onNew, onOpen, onSettings, onBack }) => {
  const toast = useToast();
  const [invoices, setInvoices] = useState(() =>
    read(KEYS.invoices, []).filter((inv) => inv.sellerId === seller.id),
  );
  const [query, setQuery] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);

  const confirmDelete = () => {
    const id = pendingDelete.id;
    const remaining = read(KEYS.invoices, []).filter((inv) => inv.id !== id);
    write(KEYS.invoices, remaining);
    setInvoices(remaining.filter((inv) => inv.sellerId === seller.id));
    setPendingDelete(null);
    toast('Invoice deleted', 'success');
  };

  const currentFy = financialYear(new Date());
  const stats = {
    count: invoices.length,
    value: invoices.reduce((sum, inv) => sum + (inv.amountAfterTax || 0), 0),
    fyCount: invoices.filter((inv) => financialYear(inv.invoiceDate) === currentFy).length,
  };

  const q = query.trim().toLowerCase();
  const filtered = invoices
    .filter((inv) =>
      !q ||
      String(inv.invoiceNo).toLowerCase().includes(q) ||
      (inv.customerSnapshot && inv.customerSnapshot.name.toLowerCase().includes(q)))
    .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));

  return (
    <div className="invoice-list">
      <div className="list-toolbar">
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <FiArrowLeft /> Switch Company
        </button>
        <div className="toolbar-actions">
          <button className="btn btn-secondary" onClick={onSettings}>
            <FiSettings /> Company Settings
          </button>
          <button className="btn btn-primary" onClick={onNew}>
            <FiPlus /> New Invoice
          </button>
        </div>
      </div>

      <div className="list-header">
        <span className="list-logo">{initials(seller.name)}</span>
        <div>
          <h1 className="page-title">{seller.name}</h1>
          <p className="muted">{seller.description}</p>
        </div>
      </div>

      <div className="stat-cards">
        <div className="stat-card">
          <span className="stat-label">Total Invoices</span>
          <span className="stat-value">{stats.count}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total Value</span>
          <span className="stat-value">₹{formatAmount(stats.value)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">This FY ({currentFy})</span>
          <span className="stat-value">{stats.fyCount}</span>
        </div>
      </div>

      <div className="list-search">
        <FiSearch />
        <input
          type="text"
          placeholder="Search by invoice no. or customer…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="card">
        <table className="invoices-table">
          <thead>
            <tr>
              <th>Invoice No.</th>
              <th>Date</th>
              <th>Customer</th>
              <th>Tax</th>
              <th className="align-right">Amount</th>
              <th className="center">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length > 0 ? (
              filtered.map((inv) => (
                <tr key={inv.id} className="invoice-row" onClick={() => onOpen(inv.id)}>
                  <td className="mono">{inv.invoiceNo}</td>
                  <td>{inv.invoiceDate}</td>
                  <td>{inv.customerSnapshot ? inv.customerSnapshot.name : '—'}</td>
                  <td>
                    <span className={`chip ${inv.interstate ? 'chip-igst' : 'chip-gst'}`}>
                      {inv.interstate ? 'IGST' : 'CGST+SGST'}
                    </span>
                  </td>
                  <td className="align-right mono">₹{formatAmount(inv.amountAfterTax)}</td>
                  <td className="center">
                    <button
                      className="btn btn-ghost btn-icon icon-danger"
                      title="Delete invoice"
                      onClick={(e) => { e.stopPropagation(); setPendingDelete(inv); }}
                    >
                      <FiTrash2 />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="empty-state">
                  <FiFileText size={30} />
                  <p>
                    {q
                      ? 'No invoices match your search.'
                      : <>No invoices yet. Click <strong>New Invoice</strong> to create your first one.</>}
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete invoice?"
        message={pendingDelete ? `Invoice ${pendingDelete.invoiceNo} will be permanently removed. This cannot be undone.` : ''}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
};

export default InvoiceList;
