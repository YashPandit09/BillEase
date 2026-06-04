import React, { useState, useEffect, useRef } from 'react';
import {
  FiSave, FiPrinter, FiArrowLeft, FiPlus, FiTrash2, FiEdit, FiUserPlus, FiTool,
} from 'react-icons/fi';
import { FaFilePdf } from 'react-icons/fa';
import { read, write, KEYS } from '../utils/storage';
import {
  computeTotals, formatAmount, rateForDiameter, buildDescription,
  parseInvoiceNumber, bumpCounter, toISODate, toDisplayDate,
} from '../utils/invoice';
import { downloadInvoicePdf, printInvoicePdf } from '../utils/pdf';
import { useToast } from './Toast';

const emptyCustomer = { name: '', address: '', stateCode: '', gstin: '' };

const InvoiceGenerator = ({ seller, invoiceId, onBack, onSaved }) => {
  const toast = useToast();
  // --- catalog + customers (persisted) -------------------------------------
  const [products, setProducts] = useState(() => read(KEYS.products, {})[seller.id] || []);
  const [customers, setCustomers] = useState(() => read(KEYS.customers, []));

  const persistProducts = (list) => {
    setProducts(list);
    const all = read(KEYS.products, {});
    all[seller.id] = list;
    write(KEYS.products, all);
  };
  const persistCustomers = (list) => {
    setCustomers(list);
    write(KEYS.customers, list);
  };

  // --- invoice fields ------------------------------------------------------
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState('');
  const [yourChNo, setYourChNo] = useState('');
  const [yourChDate, setYourChDate] = useState('');
  const [ourChNo, setOurChNo] = useState('');
  const [ourChDate, setOurChDate] = useState('');
  const [invoiceItems, setInvoiceItems] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [loadedSnapshot, setLoadedSnapshot] = useState(null);

  // --- add-item inputs -----------------------------------------------------
  const [selectedProduct, setSelectedProduct] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [rate, setRate] = useState(0);
  const [diameter, setDiameter] = useState('');

  // --- edit-item state -----------------------------------------------------
  const [editMode, setEditMode] = useState(false);
  const [editItemId, setEditItemId] = useState(null);
  const [editQuantity, setEditQuantity] = useState(1);
  const [editRate, setEditRate] = useState(0);
  const [editDiameter, setEditDiameter] = useState('');

  // --- modals --------------------------------------------------------------
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [editingCustomerId, setEditingCustomerId] = useState(null);
  const [customerFormData, setCustomerFormData] = useState(emptyCustomer);
  const [showProductForm, setShowProductForm] = useState(false);
  const [newProduct, setNewProduct] = useState({ name: '', hsn: '9988', defaultRate: '' });

  const invoiceRef = useRef(null);

  // Load an existing invoice for editing, or initialise a new one.
  useEffect(() => {
    if (invoiceId) {
      const inv = read(KEYS.invoices, []).find((i) => i.id === invoiceId);
      if (inv) {
        setInvoiceNumber(inv.invoiceNo);
        setInvoiceDate(inv.invoiceDate);
        setYourChNo(inv.yourChNo || '');
        setYourChDate(inv.yourChDate || '');
        setOurChNo(inv.ourChNo || '');
        setOurChDate(inv.ourChDate || '');
        setInvoiceItems(inv.items || []);
        setSelectedCustomer(inv.customerId != null ? String(inv.customerId) : '');
        setLoadedSnapshot(inv.customerSnapshot || null);
        return;
      }
    }
    setInvoiceNumber('');
    setInvoiceDate('');
    setYourChNo(''); setYourChDate(''); setOurChNo(''); setOurChDate('');
    setInvoiceItems([]);
    setSelectedCustomer('');
    setLoadedSnapshot(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoiceId, seller.id]);

  const liveCustomer = customers.find((c) => String(c.id) === String(selectedCustomer)) || null;
  const customerDetails = liveCustomer || loadedSnapshot;
  const totals = computeTotals(invoiceItems, seller, customerDetails);

  // --- add / edit / remove line items --------------------------------------
  const handleProductChange = (e) => {
    const pid = e.target.value;
    setSelectedProduct(pid);
    setRate(rateForDiameter(products.find((p) => String(p.id) === pid), diameter));
  };

  const handleDiameterChange = (e) => {
    const d = e.target.value;
    setDiameter(d);
    const product = products.find((p) => String(p.id) === selectedProduct);
    if (product) setRate(rateForDiameter(product, d));
  };

  const handleAddItem = () => {
    const product = products.find((p) => String(p.id) === selectedProduct);
    if (!product) { toast('Please select a product', 'error'); return; }
    const q = parseInt(quantity, 10);
    const r = parseFloat(rate);
    if (!q || q <= 0) { toast('Please enter a valid quantity', 'error'); return; }
    if (!r || r <= 0) { toast('Please enter a valid rate', 'error'); return; }

    const nextSrNo = invoiceItems.length ? Math.max(...invoiceItems.map((i) => i.srNo)) + 1 : 1;
    const item = {
      id: Date.now(),
      srNo: nextSrNo,
      productId: product.id,
      description: buildDescription(product.name, diameter),
      hsn: product.hsn,
      qty: q,
      unit: 'Pcs',
      rate: r,
      total: r * q,
      diameter,
    };
    setInvoiceItems([...invoiceItems, item]);
    setSelectedProduct('');
    setQuantity(1);
    setRate(0);
    setDiameter('');
  };

  const handleRemoveItem = (id) => {
    setInvoiceItems(
      invoiceItems.filter((i) => i.id !== id).map((i, idx) => ({ ...i, srNo: idx + 1 })),
    );
  };

  const handleEditItem = (id) => {
    const item = invoiceItems.find((i) => i.id === id);
    if (!item) return;
    setEditItemId(id);
    setEditQuantity(item.qty);
    setEditRate(item.rate);
    setEditDiameter(item.diameter || '');
    setEditMode(true);
  };

  const handleSaveEdit = () => {
    const q = parseInt(editQuantity, 10);
    const r = parseFloat(editRate);
    if (!q || q <= 0) { toast('Please enter a valid quantity', 'error'); return; }
    if (!r || r <= 0) { toast('Please enter a valid rate', 'error'); return; }

    setInvoiceItems(invoiceItems.map((item) => {
      if (item.id !== editItemId) return item;
      const product = products.find((p) => p.id === item.productId);
      const baseName = product ? product.name : item.description;
      return {
        ...item,
        qty: q,
        rate: r,
        total: r * q,
        diameter: editDiameter,
        description: buildDescription(baseName, editDiameter),
      };
    }));
    setEditMode(false);
    setEditItemId(null);
  };

  const handleCancelEdit = () => {
    setEditMode(false);
    setEditItemId(null);
  };

  // --- customer modal ------------------------------------------------------
  const openCustomerForm = (customerId = null) => {
    if (customerId) {
      const c = customers.find((x) => String(x.id) === String(customerId));
      if (c) {
        setCustomerFormData({ ...c });
        setEditingCustomerId(customerId);
      }
    } else {
      setCustomerFormData(emptyCustomer);
      setEditingCustomerId(null);
    }
    setShowCustomerForm(true);
  };

  const handleSaveCustomer = () => {
    if (!customerFormData.name || !customerFormData.stateCode) {
      toast('Please fill in the customer name and state code', 'error');
      return;
    }
    if (editingCustomerId) {
      persistCustomers(customers.map((c) => (
        String(c.id) === String(editingCustomerId) ? { ...customerFormData, id: c.id } : c
      )));
    } else {
      const newId = customers.length ? Math.max(...customers.map((c) => c.id)) + 1 : 1;
      const created = { ...customerFormData, id: newId };
      persistCustomers([...customers, created]);
      setSelectedCustomer(String(newId));
    }
    setShowCustomerForm(false);
    setEditingCustomerId(null);
    setCustomerFormData(emptyCustomer);
  };

  // --- product modal -------------------------------------------------------
  const handleAddNewProduct = () => {
    if (!newProduct.name || !newProduct.hsn) {
      toast('Please fill in the product name and HSN', 'error');
      return;
    }
    const newId = products.length ? Math.max(...products.map((p) => p.id)) + 1 : 1;
    persistProducts([...products, {
      id: newId,
      name: newProduct.name,
      hsn: newProduct.hsn,
      defaultRate: parseFloat(newProduct.defaultRate) || 0,
      rates: {},
    }]);
    setShowProductForm(false);
    setNewProduct({ name: '', hsn: '9988', defaultRate: '' });
  };

  // --- save / print / pdf --------------------------------------------------
  const handleSave = () => {
    if (!invoiceNumber.trim()) { toast('Please enter an invoice number', 'error'); return; }
    if (!invoiceDate) { toast('Please select an invoice date', 'error'); return; }
    if (!liveCustomer) { toast('Please select a customer', 'error'); return; }
    if (invoiceItems.length === 0) { toast('Please add at least one item', 'error'); return; }

    const all = read(KEYS.invoices, []);
    const id = invoiceId || Date.now();
    const existing = all.find((i) => i.id === id);
    const now = new Date().toISOString();
    const record = {
      id,
      sellerId: seller.id,
      invoiceNo: invoiceNumber,
      invoiceDate,
      customerId: liveCustomer.id,
      customerSnapshot: {
        name: liveCustomer.name,
        address: liveCustomer.address,
        stateCode: liveCustomer.stateCode,
        gstin: liveCustomer.gstin,
      },
      yourChNo, yourChDate, ourChNo, ourChDate,
      items: invoiceItems,
      amountBeforeTax: totals.subTotal,
      interstate: totals.interstate,
      cgstRate: totals.cgstRate, cgstAmt: totals.cgstAmt,
      sgstRate: totals.sgstRate, sgstAmt: totals.sgstAmt,
      igstRate: totals.igstRate, igstAmt: totals.igstAmt,
      totalTax: totals.totalTax,
      amountAfterTax: totals.amountAfterTax,
      amountInWords: totals.amountInWords,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };
    write(KEYS.invoices, existing ? all.map((i) => (i.id === id ? record : i)) : [...all, record]);

    const parsed = parseInvoiceNumber(invoiceNumber);
    if (parsed) {
      write(KEYS.counters, bumpCounter(read(KEYS.counters, {}), seller.id, parsed.fy, parsed.seq));
    }
    toast('Invoice saved', 'success');
    onSaved();
  };

  const readyToExport = () => {
    if (!invoiceNumber.trim()) { toast('Please enter an invoice number', 'error'); return false; }
    if (!invoiceDate) { toast('Please select an invoice date', 'error'); return false; }
    if (!customerDetails) { toast('Please select a customer', 'error'); return false; }
    if (invoiceItems.length === 0) { toast('Please add at least one item', 'error'); return false; }
    return true;
  };

  const buildPdfData = () => ({
    seller,
    customer: customerDetails,
    items: invoiceItems,
    totals,
    invoiceNo: invoiceNumber,
    invoiceDate,
    yourChNo, yourChDate, ourChNo, ourChDate,
  });

  const handlePrint = () => {
    if (!readyToExport()) return;
    printInvoicePdf(buildPdfData());
  };

  const handleDownloadPdf = () => {
    if (!readyToExport()) return;
    downloadInvoicePdf(buildPdfData());
  };

  return (
    <div className="invoice-generator">
      {/* Toolbar (never part of the printed/exported invoice) */}
      <div className="invoice-toolbar no-print">
        <button className="btn btn-secondary" onClick={onBack}>
          <FiArrowLeft /> Back to Invoices
        </button>
        <div className="toolbar-actions">
          <button className="btn btn-secondary" onClick={handlePrint}><FiPrinter /> Print</button>
          <button className="btn btn-secondary" onClick={handleDownloadPdf}><FaFilePdf /> Download PDF</button>
          <button className="btn btn-primary" onClick={handleSave}><FiSave /> Save</button>
        </div>
      </div>

      {/* Editing panel — add / edit line items */}
      <div className="edit-panel no-print">
        <div className="edit-panel-title">Add line item</div>
        <div className="inline-form">
          <div className="form-group" style={{ flex: 2 }}>
            <label className="form-label">Product</label>
            <div className="product-controls">
              <select className="form-control" value={selectedProduct} onChange={handleProductChange} disabled={editMode}>
                <option value="">Select Product</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <button className="btn btn-secondary btn-icon" title="Add new product" onClick={() => setShowProductForm(true)} disabled={editMode}>
                <FiTool />
              </button>
            </div>
          </div>
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">Diameter (Ø)</label>
            <input type="text" className="form-control" placeholder="e.g. 10" value={diameter} onChange={handleDiameterChange} disabled={editMode} />
          </div>
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">Quantity</label>
            <input type="number" className="form-control" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} disabled={editMode} />
          </div>
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">Rate</label>
            <input type="number" className="form-control" step="0.01" min="0" value={rate} onChange={(e) => setRate(e.target.value)} disabled={editMode} />
          </div>
          <div className="form-group" style={{ flex: 1, alignSelf: 'flex-end' }}>
            <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleAddItem} disabled={editMode}><FiPlus /> Add Item</button>
          </div>
        </div>

        {editMode && (
          <div className="edit-item-form">
            <h3>Edit Item</h3>
            <div className="inline-form">
              <div className="form-group">
                <label className="form-label">Diameter (Ø)</label>
                <input type="text" className="form-control" value={editDiameter} onChange={(e) => setEditDiameter(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Quantity</label>
                <input type="number" className="form-control" min="1" value={editQuantity} onChange={(e) => setEditQuantity(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Rate</label>
                <input type="number" className="form-control" step="0.01" min="0" value={editRate} onChange={(e) => setEditRate(e.target.value)} />
              </div>
              <div className="form-group inline-actions" style={{ alignSelf: 'flex-end' }}>
                <button className="btn btn-primary" onClick={handleSaveEdit}>Save</button>
                <button className="btn btn-secondary" onClick={handleCancelEdit}>Cancel</button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="preview-label no-print">Live preview — this matches the downloaded PDF</div>

      {/* The printable invoice */}
      <div className="invoice-container" ref={invoiceRef}>
        <div className="invoice-header tax-invoice">
          <h1 className="company-name">{seller.name}</h1>
          <p className="company-address">{seller.regdAddress}</p>
          <p className="company-state">{seller.place} Mobile No. {seller.mobile}</p>
          <p className="company-udyam">Udyog Aadhaar No.{seller.udyogAadhaar}</p>
          <p className="company-gstin">GSTIN NO. {seller.gstin}</p>
          <p className="tax-invoice-title">TAX INVOICE</p>
        </div>

        <div className="invoice-details-grid">
          <table className="invoice-details-table">
            <tbody>
              <tr>
                <td className="label-cell">Invoice No.</td>
                <td><input type="text" className="form-control" value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} /></td>
                <td className="right-col">YOUR CH. NO. <input type="text" className="form-control inline-input" value={yourChNo} onChange={(e) => setYourChNo(e.target.value)} /></td>
              </tr>
              <tr>
                <td className="label-cell">Invoice Date</td>
                <td><input type="date" className="form-control" value={toISODate(invoiceDate)} onChange={(e) => setInvoiceDate(toDisplayDate(e.target.value))} /></td>
                <td className="right-col">DATE:- <input type="date" className="form-control inline-input" value={toISODate(yourChDate)} onChange={(e) => setYourChDate(toDisplayDate(e.target.value))} /></td>
              </tr>
              <tr>
                <td colSpan="2" className="details-header">Details of Receiver (Bill to)</td>
                <td className="right-col"></td>
              </tr>
              <tr>
                <td colSpan="2" className="customer-data-cell">
                  <div className="customer-selection no-print">
                    <div className="customer-controls">
                      <select className="form-control" value={selectedCustomer} onChange={(e) => setSelectedCustomer(e.target.value)}>
                        <option value="">Select Customer</option>
                        {customers.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                      <button className="btn btn-secondary btn-icon" title="Add new customer" onClick={() => openCustomerForm(null)}>
                        <FiUserPlus />
                      </button>
                      {selectedCustomer && (
                        <button className="btn btn-secondary btn-icon" title="Edit selected customer" onClick={() => openCustomerForm(selectedCustomer)}>
                          <FiEdit />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="receiver-details">
                    <p>Name : {customerDetails ? customerDetails.name : ''}</p>
                    <p>Add : {customerDetails ? customerDetails.address : ''}</p>
                    <p>State Code :{customerDetails ? customerDetails.stateCode : ''}</p>
                    <p>GSTIN NO.:- {customerDetails ? customerDetails.gstin : ''}</p>
                  </div>
                </td>
                <td className="right-col challan-details-cell">
                  <p>Our Ch.No. <input type="text" className="form-control inline-input" value={ourChNo} onChange={(e) => setOurChNo(e.target.value)} /></p>
                  <p>Date:- <input type="date" className="form-control inline-input" value={toISODate(ourChDate)} onChange={(e) => setOurChDate(toDisplayDate(e.target.value))} /></p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="invoice-table-container">
          <table className="invoice-table">
            <thead>
              <tr>
                <th>Sr.No.</th>
                <th>Description of Goods</th>
                <th>HSN</th>
                <th>Qty/Unit</th>
                <th>Rate</th>
                <th>Total</th>
                <th className="col-action no-print">Action</th>
              </tr>
            </thead>
            <tbody>
              {invoiceItems.length > 0 ? (
                invoiceItems.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="center">{item.srNo}</td>
                    <td>{item.description}</td>
                    <td className="center">{idx === 0 ? item.hsn : ''}</td>
                    <td className="center">{item.qty}</td>
                    <td className="align-right">{item.rate.toFixed(2)}</td>
                    <td className="align-right">{item.total.toFixed(2)}</td>
                    <td className="col-action no-print">
                      <div className="action-buttons">
                        <button className="btn btn-ghost btn-icon" title="Edit" onClick={() => handleEditItem(item.id)} disabled={editMode}><FiEdit /></button>
                        <button className="btn btn-ghost btn-icon icon-danger" title="Remove" onClick={() => handleRemoveItem(item.id)} disabled={editMode}><FiTrash2 /></button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="center">No items added yet</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="invoice-footer">
          <table className="invoice-summary-table">
            <tbody>
              <tr>
                <td className="amount-words-cell">
                  <div className="amount-in-words">
                    <div className="summary-label"><strong>Total Invoice Amount in Words</strong></div>
                    <div className="summary-value words">{totals.amountInWords}</div>
                  </div>
                </td>
                <td className="totals-cell">
                  <table className="totals-table">
                    <tbody>
                      <tr>
                        <td colSpan="2">Total Invoice Amount before Tax</td>
                        <td className="align-right">{formatAmount(totals.subTotal)}</td>
                      </tr>
                      <tr>
                        <td>Add: CGST</td>
                        <td className="tax-rate">{totals.cgstRate}%</td>
                        <td className="align-right">{totals.cgstAmt ? formatAmount(totals.cgstAmt) : ''}</td>
                      </tr>
                      <tr>
                        <td>Add: SGST</td>
                        <td className="tax-rate">{totals.sgstRate}%</td>
                        <td className="align-right">{totals.sgstAmt ? formatAmount(totals.sgstAmt) : ''}</td>
                      </tr>
                      <tr>
                        <td>Add:IGST</td>
                        <td className="tax-rate">{totals.igstRate}%</td>
                        <td className="align-right">{totals.igstAmt ? formatAmount(totals.igstAmt) : ''}</td>
                      </tr>
                      <tr>
                        <td colSpan="2">Total Tax Amount</td>
                        <td className="align-right">{formatAmount(totals.totalTax)}</td>
                      </tr>
                      <tr className="grand-total">
                        <td colSpan="2">Total Invoice Amount After Tax</td>
                        <td className="align-right">{formatAmount(totals.amountAfterTax)}</td>
                      </tr>
                    </tbody>
                  </table>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="invoice-signature">
          <div className="sig-left"></div>
          <div className="sig-right">
            <div className="signature-for">FOR {seller.name}</div>
            <div className="signature-line">Signature</div>
          </div>
        </div>
      </div>

      {/* Customer modal */}
      {showCustomerForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{editingCustomerId ? 'Edit Customer' : 'Add New Customer'}</h3>
            <div className="form-group">
              <label className="form-label">Company Name *</label>
              <input type="text" className="form-control" value={customerFormData.name} onChange={(e) => setCustomerFormData({ ...customerFormData, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input type="text" className="form-control" value={customerFormData.address} onChange={(e) => setCustomerFormData({ ...customerFormData, address: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">State Code *</label>
              <input type="text" className="form-control" value={customerFormData.stateCode} onChange={(e) => setCustomerFormData({ ...customerFormData, stateCode: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">GSTIN</label>
              <input type="text" className="form-control" value={customerFormData.gstin} onChange={(e) => setCustomerFormData({ ...customerFormData, gstin: e.target.value })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCustomerForm(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveCustomer}>Save Customer</button>
            </div>
          </div>
        </div>
      )}

      {/* Product modal */}
      {showProductForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Add New Product</h3>
            <div className="form-group">
              <label className="form-label">Product Name *</label>
              <input type="text" className="form-control" value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">HSN *</label>
              <input type="text" className="form-control" value={newProduct.hsn} onChange={(e) => setNewProduct({ ...newProduct, hsn: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Default Rate</label>
              <input type="number" step="0.01" min="0" className="form-control" value={newProduct.defaultRate} onChange={(e) => setNewProduct({ ...newProduct, defaultRate: e.target.value })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowProductForm(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddNewProduct}>Add Product</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InvoiceGenerator;
