import { useState } from 'react';
import {
  Palette,
  Type,
  SunMoon,
  Sliders,
  Check,
  X,
  Lock,
  Unlock,
  Trash2,
  Copy,
  Layers,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  ChevronUp,
  Edit3,
  FileText,
  User,
  Calendar,
  CreditCard,
  Plus,
  ArrowLeft,
  Sparkles,
  Image as ImageIcon
} from 'lucide-react';
import type { CanvasElement, StudioDesignProperties, StudioLineItem } from '../../types/invoiceStudio';
import { ACCENT_PALETTES } from './templateGalleryData';
import { BrandLogoUploader } from './BrandLogoUploader';
import { INDIAN_GST_STATES } from './gstStateCodes';

interface ClientAccount {
  id: string;
  name: string;
  company_name: string;
  gst_number?: string;
  email?: string;
  phone?: string;
  address?: string;
}

interface InvoiceStudioRightPanelProps {
  properties: StudioDesignProperties;
  onUpdateProperties: (partial: Partial<StudioDesignProperties>) => void;
  selectedElement: CanvasElement | null;
  onUpdateSelectedElement: (updates: Partial<CanvasElement>) => void;
  onDuplicateSelectedElement: () => void;
  onDeleteSelectedElement: () => void;
  onReorderElementLayer: (direction: 'up' | 'down' | 'front' | 'back') => void;
  isOpen?: boolean;
  onToggleOpen?: () => void;
  onDeselectElement?: () => void;
  // Live Editable Data Props
  items?: StudioLineItem[];
  onAddItem?: () => void;
  onRemoveItem?: (id: string) => void;
  onUpdateItem?: (id: string, field: keyof StudioLineItem, val: any) => void;
  subtotal?: number;
  totalTax?: number;
  totalAmount?: number;
  clients?: ClientAccount[];
  clientId?: string;
  onClientChange?: (clientId: string) => void;
  onOpenCreateClientModal?: () => void;
  issueDate?: string;
  onIssueDateChange?: (val: string) => void;
  dueDate?: string;
  onDueDateChange?: (val: string) => void;
  currency?: string;
  onCurrencyChange?: (val: string) => void;
  invoiceNumber?: string;
  onInvoiceNumberChange?: (val: string) => void;
  seller?: {
    name: string;
    address?: string;
    gst?: string;
    email?: string;
    phone?: string;
  };
  isDark?: boolean;
}

export function InvoiceStudioRightPanel({
  properties,
  onUpdateProperties,
  selectedElement,
  onUpdateSelectedElement,
  onDuplicateSelectedElement,
  onDeleteSelectedElement,
  onReorderElementLayer,
  isOpen = true,
  onToggleOpen,
  onDeselectElement,
  items = [],
  onAddItem,
  onRemoveItem,
  onUpdateItem,
  subtotal = 0,
  totalTax = 0,
  totalAmount = 0,
  clients = [],
  clientId = '',
  onClientChange,
  onOpenCreateClientModal,
  issueDate = '',
  onIssueDateChange,
  dueDate = '',
  onDueDateChange,
  currency = 'USD',
  onCurrencyChange,
  invoiceNumber = '',
  onInvoiceNumberChange,
  seller,
  isDark = true,
}: InvoiceStudioRightPanelProps) {
  // Sub-tab when no element is selected: 'content' | 'style'
  const [globalTab, setGlobalTab] = useState<'content' | 'style'>('content');
  // Collapsible toggle for transform/layering controls
  const [showTransform, setShowTransform] = useState<boolean>(false);

  // Dynamic theme tokens
  const containerClasses = isDark
    ? 'border-line-strong bg-bg text-main'
    : 'border-line bg-white text-main shadow-sm';
  const headerClasses = isDark
    ? 'border-line-strong bg-bg'
    : 'border-line bg-surface-2';
  const cardClasses = isDark
    ? 'border-line-strong bg-surface'
    : 'border-line bg-surface-2/80';
  const inputClasses = isDark
    ? 'bg-bg border-line-strong text-main placeholder-muted/70 focus:border-accent'
    : 'bg-elevated border-line text-main placeholder-faint/70 focus:border-accent shadow-2xs';
  const labelClasses = isDark ? 'text-muted' : 'text-muted';
  const subtleBorder = isDark ? 'border-line-strong' : 'border-line';

  // Helper for quick payment terms
  const handleSetQuickTerm = (days: number) => {
    if (!onDueDateChange) return;
    const base = issueDate ? new Date(issueDate) : new Date();
    base.setDate(base.getDate() + days);
    onDueDateChange(base.toISOString().split('T')[0]);
  };

  const selectedClient = clients.find((c) => c.id === clientId);

  return (
    <aside
      className={`w-80 lg:w-96 flex flex-col border-l h-full shrink-0 select-none transition-all duration-200 ${containerClasses} ${
 isOpen ? 'block' : 'hidden'
      }`}
    >
      {/* ── PANEL HEADER ── */}
      <div className={`h-12 border-b px-4 flex items-center justify-between shrink-0 ${headerClasses}`}>
        <div className="flex items-center gap-2">
          {selectedElement ? (
            <>
              {onDeselectElement && (
                <button
                  type="button"
                  onClick={onDeselectElement}
                  className={`p-1 rounded transition-colors ${
 isDark ? 'hover:bg-ink text-faint hover:text-surface' : 'hover:bg-surface-3 text-muted hover:text-black'
                  }`}
                  title="Back to Global Properties"
                >
                  <ArrowLeft size={14} />
                </button>
              )}
              <Edit3 size={14} className="text-accent" />
              <div className="flex flex-col">
                <span className="text-2xs font-medium truncate max-w-[150px]">
                  {selectedElement.name}
                </span>
                <span className="text-2xs font-mono text-accent">Live Editable</span>
              </div>
            </>
          ) : (
            <>
              <Sliders size={14} className="text-accent" />
              <h2 className="text-xs font-medium">
                Studio Inspector
              </h2>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`text-2xs font-mono px-2 py-0.5 rounded font-semibold ${
 selectedElement
                ? 'bg-accent/15 text-accent border border-accent/30'
                : isDark
                ? 'bg-surface-2 text-muted'
                : 'bg-surface-2 text-muted'
            }`}
          >
            {selectedElement ? selectedElement.type : 'A4 Document'}
          </span>
          {onToggleOpen && (
            <button
              type="button"
              onClick={onToggleOpen}
              className={`p-1 rounded transition-colors ${
 isDark ? 'hover:bg-ink text-muted hover:text-main' : 'hover:bg-surface-3 text-muted hover:text-main'
              }`}
              title="Close Panel"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* ── MODE TABS (WHEN NO ELEMENT IS SELECTED) ── */}
      {!selectedElement && (
        <div className={`flex items-center border-b p-1.5 gap-1 shrink-0 ${subtleBorder} ${headerClasses}`}>
          <button
            type="button"
            onClick={() => setGlobalTab('content')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md font-mono text-xs font-semibold transition-all ${
 globalTab === 'content'
                ? 'bg-accent text-accent-fg shadow-xs'
                : isDark
                ? 'text-muted hover:text-main'
                : 'text-muted hover:text-main'
            }`}
          >
            <Edit3 size={13} />
            <span>Edit Content ({items.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setGlobalTab('style')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md font-mono text-xs font-semibold transition-all ${
 globalTab === 'style'
                ? 'bg-accent text-accent-fg shadow-xs'
                : isDark
                ? 'text-muted hover:text-main'
                : 'text-muted hover:text-main'
            }`}
          >
            <Palette size={13} />
            <span>Canvas Style</span>
          </button>
        </div>
      )}

      {/* ── SCROLLABLE BODY ── */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
        {/* ═══════════════════════════════════════════════════════ */}
        {/* CASE A: AN ELEMENT IS SELECTED                          */}
        {/* ═══════════════════════════════════════════════════════ */}
        {selectedElement ? (
          <div className="space-y-4">
            {/* Quick Actions Bar: Lock, Duplicate, Delete */}
            <div className={`flex items-center justify-between p-2.5 rounded-lg border ${cardClasses}`}>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                <span className="font-mono text-2xs font-semibold truncate max-w-[130px]">
                  {selectedElement.name}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSelectedElement({ isLocked: !selectedElement.isLocked })
                  }
                  className={`p-1.5 rounded transition-colors ${
 selectedElement.isLocked
                      ? 'bg-accent text-accent-fg'
                      : isDark
                      ? 'hover:bg-ink text-muted hover:text-main'
                      : 'hover:bg-surface-3 text-muted hover:text-main'
                  }`}
                  title={selectedElement.isLocked ? 'Unlock Element' : 'Lock Element Position'}
                >
                  {selectedElement.isLocked ? <Lock size={13} /> : <Unlock size={13} />}
                </button>

                <button
                  type="button"
                  onClick={onDuplicateSelectedElement}
                  className={`p-1.5 rounded transition-colors ${
 isDark
                      ? 'hover:bg-ink text-muted hover:text-main'
                      : 'hover:bg-surface-3 text-muted hover:text-main'
                  }`}
                  title="Duplicate Element (Ctrl+D)"
                >
                  <Copy size={13} />
                </button>

                <button
                  type="button"
                  onClick={onDeleteSelectedElement}
                  disabled={selectedElement.isLocked}
                  className={`p-1.5 rounded transition-colors disabled:opacity-30 ${
 isDark
                      ? 'hover:bg-ink text-muted hover:text-danger'
                      : 'hover:bg-surface-3 text-muted hover:text-danger'
                  }`}
                  title="Delete Element (Delete)"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>

            {/* ── 1. ELEMENT-SPECIFIC EDITABLE FORM ── */}

            {/* 1A: LINE ITEMS TABLE (data-items-table) */}
            {selectedElement.type === 'data-items-table' && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className={` font-medium text-2xs flex items-center gap-1.5 ${labelClasses}`}>
                    <FileText size={13} className="text-accent" />
                    <span>Line Items & Rates ({items.length})</span>
                  </span>
                  {onAddItem && (
                    <button
                      type="button"
                      onClick={onAddItem}
                      className="flex items-center gap-1 text-2xs font-semibold text-accent hover:underline"
                    >
                      <Plus size={12} /> Add Item
                    </button>
                  )}
                </div>

                <div className="space-y-2.5">
                  {items.map((it, idx) => {
                    const rowSub = it.quantity * it.rate - (it.discount || 0);
                    const rowTax = rowSub * ((it.tax_rate || 0) / 100);
                    const rowTotal = rowSub + rowTax;

                    return (
                      <div key={it.id} className={`p-2.5 rounded-lg border space-y-2 ${cardClasses}`}>
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-2xs font-mono text-accent font-semibold">
                            #{idx + 1}
                          </span>
                          <input aria-label="Item description"
                            type="text"
                            placeholder="Deliverable or item description..."
                            value={it.description}
                            onChange={(e) =>
                              onUpdateItem && onUpdateItem(it.id, 'description', e.target.value)
                            }
                            className={`flex-1 px-2 py-1 rounded text-xs border font-medium focus:outline-none ${inputClasses}`}
                          />
                          {onRemoveItem && (
                            <button
                              type="button"
                              onClick={() => onRemoveItem(it.id)}
                              aria-label="Remove line item"
                              disabled={items.length <= 1}
                              className="text-faint hover:text-danger disabled:opacity-20 p-1 transition-colors"
                              title="Delete Item"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 font-mono text-xs">
                          <div>
                            <label htmlFor="invoicestudiorightpanel-qty" className={`text-2xs block mb-0.5 ${labelClasses}`}>Qty</label>
                            <input aria-label="Quantity" id="invoicestudiorightpanel-qty"
                              type="number"
                              min="1"
                              value={it.quantity}
                              onChange={(e) =>
                                onUpdateItem &&
                                onUpdateItem(it.id, 'quantity', parseFloat(e.target.value) || 1)
                              }
                              className={`w-full px-1.5 py-1 rounded border text-right focus:outline-none ${inputClasses}`}
                            />
                          </div>

                          <div>
                            <label htmlFor="invoicestudiorightpanel-rate" className={`text-2xs block mb-0.5 ${labelClasses}`}>Rate ({currency})</label>
                            <input aria-label="Rate" id="invoicestudiorightpanel-rate"
                              type="number"
                              step="0.01"
                              value={it.rate}
                              onChange={(e) =>
                                onUpdateItem &&
                                onUpdateItem(it.id, 'rate', parseFloat(e.target.value) || 0)
                              }
                              className={`w-full px-1.5 py-1 rounded border text-right focus:outline-none ${inputClasses}`}
                            />
                          </div>

                          <div>
                            <label htmlFor="invoicestudiorightpanel-tax" className={`text-2xs block mb-0.5 ${labelClasses}`}>Tax (%)</label>
                            <input aria-label="Tax rate (%)" id="invoicestudiorightpanel-tax"
                              type="number"
                              value={it.tax_rate}
                              onChange={(e) =>
                                onUpdateItem &&
                                onUpdateItem(it.id, 'tax_rate', parseFloat(e.target.value) || 0)
                              }
                              className={`w-full px-1.5 py-1 rounded border text-right focus:outline-none ${inputClasses}`}
                            />
                          </div>
                        </div>

                        <div className={`flex justify-between items-center text-2xs font-mono pt-1 border-t ${subtleBorder}`}>
                          <span className={labelClasses}>Row Total:</span>
                          <span className="font-semibold text-accent">
                            {currency} {rowTotal.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Quick Summary Footprint */}
                <div className={`p-3 rounded-lg border font-mono text-xs space-y-1 ${cardClasses}`}>
                  <div className={`flex justify-between ${labelClasses}`}>
                    <span>Subtotal:</span>
                    <span>{currency} {subtotal.toFixed(2)}</span>
                  </div>
                  <div className={`flex justify-between ${labelClasses}`}>
                    <span>Tax:</span>
                    <span>{currency} {totalTax.toFixed(2)}</span>
                  </div>
                  <div className={`flex justify-between font-semibold pt-1.5 border-t text-sm ${subtleBorder}`}>
                    <span>Grand Total:</span>
                    <span className="text-accent">{currency} {totalAmount.toFixed(2)}</span>
                  </div>
                </div>
              </section>
            )}

            {/* 1B: CLIENT ACCOUNT (data-client) */}
            {selectedElement.type === 'data-client' && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className={` font-medium text-2xs flex items-center gap-1.5 ${labelClasses}`}>
                    <User size={13} className="text-accent" />
                    <span>Client Details & Account</span>
                  </span>
                  {onOpenCreateClientModal && (
                    <button
                      type="button"
                      onClick={onOpenCreateClientModal}
                      className="text-2xs font-semibold text-accent hover:underline flex items-center gap-0.5"
                    >
                      <Plus size={11} /> New Client
                    </button>
                  )}
                </div>

                <div>
                  <label htmlFor="invoicestudiorightpanel-select-client-account" className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                    Select Client Account
                  </label>
                  <select id="invoicestudiorightpanel-select-client-account"
                    value={clientId}
                    onChange={(e) => onClientChange && onClientChange(e.target.value)}
                    className={`w-full rounded-lg px-2.5 py-2 text-xs border focus:outline-none ${inputClasses}`}
                  >
                    {clients.length === 0 ? (
                      <option value="">Sample Client (Demo Preview)</option>
                    ) : (
                      <>
                        <option value="">Select client account...</option>
                        {clients.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.company_name || c.name}
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                </div>

                {/* Display client metadata card */}
                {selectedClient ? (
                  <div className={`p-3 rounded-lg border text-xs space-y-2 ${cardClasses}`}>
                    <div>
                      <span className={`text-2xs font-mono block ${labelClasses}`}>Contact Name</span>
                      <span className="font-semibold">{selectedClient.name}</span>
                    </div>
                    {selectedClient.company_name && (
                      <div>
                        <span className={`text-2xs font-mono block ${labelClasses}`}>Company</span>
                        <span className="font-semibold">{selectedClient.company_name}</span>
                      </div>
                    )}
                    {selectedClient.email && (
                      <div>
                        <span className={`text-2xs font-mono block ${labelClasses}`}>Email</span>
                        <span className="font-mono text-2xs">{selectedClient.email}</span>
                      </div>
                    )}
                    {selectedClient.gst_number && (
                      <div>
                        <span className={`text-2xs font-mono block ${labelClasses}`}>GSTIN / Tax ID</span>
                        <span className="font-mono text-2xs font-semibold text-accent">
                          {selectedClient.gst_number}
                        </span>
                      </div>
                    )}
                    {selectedClient.address && (
                      <div>
                        <span className={`text-2xs font-mono block ${labelClasses}`}>Billing Address</span>
                        <span className="text-2xs leading-relaxed block">{selectedClient.address}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className={`p-3 rounded-lg border text-xs text-warning/90 bg-warning/10 border-warning/30`}>
                    Previewing with sample client details. Select or register an official client account above to issue invoices.
                  </div>
                )}
              </section>
            )}

            {/* 1C: DATES & REFERENCE (data-dates) */}
            {selectedElement.type === 'data-dates' && (
              <section className="space-y-3">
                <span className={` font-medium text-2xs flex items-center gap-1.5 ${labelClasses}`}>
                  <Calendar size={13} className="text-accent" />
                  <span>Dates, Due Term & Currency</span>
                </span>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label htmlFor="invoicestudiorightpanel-issue-date" className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                      Issue Date
                    </label>
                    <input id="invoicestudiorightpanel-issue-date"
                      type="date"
                      value={issueDate}
                      onChange={(e) => onIssueDateChange && onIssueDateChange(e.target.value)}
                      className={`w-full rounded-lg px-2 py-1.5 text-xs font-mono border focus:outline-none ${inputClasses}`}
                    />
                  </div>

                  <div>
                    <label htmlFor="invoicestudiorightpanel-due-date" className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                      Due Date
                    </label>
                    <input id="invoicestudiorightpanel-due-date"
                      type="date"
                      value={dueDate}
                      onChange={(e) => onDueDateChange && onDueDateChange(e.target.value)}
                      className={`w-full rounded-lg px-2 py-1.5 text-xs font-mono border focus:outline-none ${inputClasses}`}
                    />
                  </div>
                </div>

                {/* Quick Payment Terms */}
                <div>
                  <span className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                    Quick Payment Terms
                  </span>
                  <div className="grid grid-cols-4 gap-1 text-2xs font-mono">
                    {[
                      { label: 'Receipt', days: 0 },
                      { label: 'Net 15', days: 15 },
                      { label: 'Net 30', days: 30 },
                      { label: 'Net 60', days: 60 },
                    ].map((term) => (
                      <button
                        key={term.label}
                        type="button"
                        onClick={() => handleSetQuickTerm(term.days)}
                        className={`p-1.5 rounded border text-center transition-colors ${
 isDark
                            ? 'bg-surface border-line-strong hover:border-accent text-faint'
                            : 'bg-surface-2 border-line hover:border-accent text-main'
                        }`}
                      >
                        {term.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="invoicestudiorightpanel-invoice-currency" className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                    Invoice Currency
                  </label>
                  <select id="invoicestudiorightpanel-invoice-currency"
                    value={currency}
                    onChange={(e) => onCurrencyChange && onCurrencyChange(e.target.value)}
                    className={`w-full rounded-lg px-2.5 py-1.5 text-xs border focus:outline-none ${inputClasses}`}
                  >
                    <option value="USD">USD ($ - United States Dollar)</option>
                    <option value="INR">INR (₹ - Indian Rupee)</option>
                    <option value="EUR">EUR (€ - Euro)</option>
                    <option value="GBP">GBP (£ - British Pound)</option>
                    <option value="CAD">CAD ($ - Canadian Dollar)</option>
                    <option value="AUD">AUD ($ - Australian Dollar)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="invoicestudiorightpanel-place-of-supply-gst-state" className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                    Place of Supply (GST State)
                  </label>
                  <select id="invoicestudiorightpanel-place-of-supply-gst-state"
                    value={properties.placeOfSupply || '34'}
                    onChange={(e) => onUpdateProperties({ placeOfSupply: e.target.value })}
                    className={`w-full rounded-lg px-2.5 py-1.5 text-xs font-mono border focus:outline-none ${inputClasses}`}
                  >
                    {INDIAN_GST_STATES.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.code} - {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </section>
            )}

            {/* 1D: HEADER & BRANDING (data-header) */}
            {selectedElement.type === 'data-header' && (
              <section className="space-y-3">
                <span className={` font-medium text-2xs flex items-center gap-1.5 ${labelClasses}`}>
                  <FileText size={13} className="text-accent" />
                  <span>Invoice Title & Organization</span>
                </span>

                <div>
                  <label className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                    Brand Logo
                  </label>
                  <BrandLogoUploader
                    logoUrl={properties.logoUrl}
                    logoPosition={properties.logoPosition}
                    logoSize={properties.logoSize}
                    onUpdateLogo={(url) => onUpdateProperties({ logoUrl: url })}
                    onUpdatePosition={(pos) => onUpdateProperties({ logoPosition: pos })}
                    onUpdateSize={(sz) => onUpdateProperties({ logoSize: sz })}
                    onRemoveLogo={() => onUpdateProperties({ logoUrl: '' })}
                    isDark={isDark}
                  />
                </div>

                <div>
                  <label htmlFor="invoicestudiorightpanel-invoice-serial-number" className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                    Invoice Serial Number
                  </label>
                  <input id="invoicestudiorightpanel-invoice-serial-number"
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => onInvoiceNumberChange && onInvoiceNumberChange(e.target.value)}
                    placeholder="INV-0001"
                    className={`w-full rounded-lg px-2.5 py-1.5 text-xs font-mono font-semibold border focus:outline-none ${inputClasses}`}
                  />
                </div>

                {seller && (
                  <div className={`p-3 rounded-lg border text-xs space-y-2 ${cardClasses}`}>
                    <div>
                      <span className={`text-2xs font-mono block ${labelClasses}`}>Organization / Seller</span>
                      <span className="font-semibold">{seller.name || 'Your Business Name'}</span>
                    </div>
                    {seller.address && (
                      <div>
                        <span className={`text-2xs font-mono block ${labelClasses}`}>Business Address</span>
                        <span className="text-2xs">{seller.address}</span>
                      </div>
                    )}
                    {seller.gst && (
                      <div>
                        <span className={`text-2xs font-mono block ${labelClasses}`}>GSTIN / Tax ID</span>
                        <span className="font-mono text-2xs font-semibold text-accent">{seller.gst}</span>
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* 1E: NOTES & TERMS (data-notes-terms) */}
            {selectedElement.type === 'data-notes-terms' && (
              <section className="space-y-3">
                <span className={` font-medium text-2xs flex items-center gap-1.5 ${labelClasses}`}>
                  <FileText size={13} className="text-accent" />
                  <span>Custom Notes & Payment Terms</span>
                </span>

                <div>
                  <label htmlFor="invoicestudiorightpanel-client-notes-greeting" className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                    Client Notes / Greeting
                  </label>
                  <textarea id="invoicestudiorightpanel-client-notes-greeting"
                    rows={3}
                    value={properties.customNotes}
                    onChange={(e) => onUpdateProperties({ customNotes: e.target.value })}
                    placeholder="Thank you for your business. Please reach out with any questions..."
                    className={`w-full rounded-lg p-2 text-xs border focus:outline-none resize-none ${inputClasses}`}
                  />
                </div>

                <div>
                  <label htmlFor="invoicestudiorightpanel-terms-payment-conditions" className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                    Terms & Payment Conditions
                  </label>
                  <textarea id="invoicestudiorightpanel-terms-payment-conditions"
                    rows={3}
                    value={properties.paymentTerms}
                    onChange={(e) => onUpdateProperties({ paymentTerms: e.target.value })}
                    placeholder="Payment is due within 30 days of issue date..."
                    className={`w-full rounded-lg p-2 text-xs border focus:outline-none resize-none ${inputClasses}`}
                  />
                </div>
              </section>
            )}

            {/* 1F: SETTLEMENT & REMITTANCE (data-remittance) */}
            {selectedElement.type === 'data-remittance' && (
              <section className="space-y-3">
                <span className={` font-medium text-2xs flex items-center gap-1.5 ${labelClasses}`}>
                  <CreditCard size={13} className="text-accent" />
                  <span>Bank Details & UPI Remittance</span>
                </span>

                <div>
                  <label htmlFor="invoicestudiorightpanel-beneficiary-bank-name" className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                    Beneficiary Bank Name
                  </label>
                  <input id="invoicestudiorightpanel-beneficiary-bank-name"
                    type="text"
                    value={properties.bankName}
                    onChange={(e) => onUpdateProperties({ bankName: e.target.value })}
                    placeholder="e.g. State Bank of India / ICICI Bank"
                    className={`w-full rounded-lg px-2.5 py-1.5 text-xs border focus:outline-none ${inputClasses}`}
                  />
                </div>

                <div>
                  <label htmlFor="invoicestudiorightpanel-account-number" className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                    Account Number
                  </label>
                  <input id="invoicestudiorightpanel-account-number"
                    type="text"
                    value={properties.accountNumber}
                    onChange={(e) => onUpdateProperties({ accountNumber: e.target.value })}
                    placeholder="e.g. 9876543210123"
                    className={`w-full rounded-lg px-2.5 py-1.5 text-xs font-mono border focus:outline-none ${inputClasses}`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="invoicestudiorightpanel-ifsc-swift" className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                      IFSC / Swift
                    </label>
                    <input id="invoicestudiorightpanel-ifsc-swift"
                      type="text"
                      value={properties.ifscCode}
                      onChange={(e) => onUpdateProperties({ ifscCode: e.target.value })}
                      placeholder="SBIN0001234"
                      className={`w-full rounded-lg px-2.5 py-1.5 text-xs uppercase border focus:outline-none ${inputClasses}`}
                    />
                  </div>

                  <div>
                    <label htmlFor="invoicestudiorightpanel-upi-id-vpa" className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                      UPI ID / VPA
                    </label>
                    <input id="invoicestudiorightpanel-upi-id-vpa"
                      type="text"
                      value={properties.upiId}
                      onChange={(e) => onUpdateProperties({ upiId: e.target.value })}
                      placeholder="business@upi"
                      className={`w-full rounded-lg px-2.5 py-1.5 text-xs font-mono border focus:outline-none ${inputClasses}`}
                    />
                  </div>
                </div>
              </section>
            )}

            {/* 1G: TOTALS & TAX BREAKDOWN (data-totals) */}
            {selectedElement.type === 'data-totals' && (
              <section className="space-y-3">
                <span className={` font-medium text-2xs flex items-center gap-1.5 ${labelClasses}`}>
                  <CreditCard size={13} className="text-accent" />
                  <span>Financial Breakdown</span>
                </span>

                <div className={`p-3 rounded-lg border font-mono text-xs space-y-2 ${cardClasses}`}>
                  <div className={`flex justify-between ${labelClasses}`}>
                    <span>Subtotal:</span>
                    <span>{currency} {subtotal.toFixed(2)}</span>
                  </div>
                  <div className={`flex justify-between ${labelClasses}`}>
                    <span>Tax (GST/VAT):</span>
                    <span>{currency} {totalTax.toFixed(2)}</span>
                  </div>
                  <div className={`flex justify-between font-semibold text-sm pt-2 border-t ${subtleBorder}`}>
                    <span>Total Amount:</span>
                    <span className="text-accent">{currency} {totalAmount.toFixed(2)}</span>
                  </div>
                </div>

                <div className="pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={properties.showGstBreakdown}
                      onChange={(e) => onUpdateProperties({ showGstBreakdown: e.target.checked })}
                      className="rounded accent-[rgb(var(--c-accent))]"
                    />
                    <span className="text-xs font-medium">Show Detailed CGST / SGST breakdown</span>
                  </label>
                </div>
              </section>
            )}

            {/* 1H: CUSTOM TEXT ELEMENT (text) */}
            {selectedElement.type === 'text' && (
              <section className="space-y-3">
                <span className={` font-medium text-2xs block ${labelClasses}`}>
                  Text Content & Style
                </span>
                <textarea
                  rows={2}
                  value={selectedElement.content}
                  onChange={(e) => onUpdateSelectedElement({ content: e.target.value })}
                  className={`w-full rounded p-2 text-xs border focus:outline-none resize-none ${inputClasses}`}
                  placeholder="Text contents..."
                />

                <div className="grid grid-cols-2 gap-2 font-mono">
                  <div>
                    <span className={`text-2xs block mb-1 ${labelClasses}`}>Font Size</span>
                    <input
                      type="number"
                      min="8"
                      max="72"
                      value={selectedElement.fontSize}
                      onChange={(e) =>
                        onUpdateSelectedElement({
                          fontSize: parseInt(e.target.value) || 12,
                        })
                      }
                      className={`w-full rounded px-2 py-1 text-xs border focus:outline-none ${inputClasses}`}
                    />
                  </div>
                  <div>
                    <span className={`text-2xs block mb-1 ${labelClasses}`}>Font Style</span>
                    <select
                      aria-label="Font style"
                      value={selectedElement.fontFamily}
                      onChange={(e) =>
                        onUpdateSelectedElement({
                          fontFamily: e.target.value as any,
                        })
                      }
                      className={`w-full rounded px-1.5 py-1 text-xs border focus:outline-none ${inputClasses}`}
                    >
                      <option value="sans">Inter (Sans)</option>
                      <option value="serif">Playfair (Serif)</option>
                      <option value="mono">JetBrains (Mono)</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <span className={`text-2xs font-mono ${labelClasses}`}>Color:</span>
                  <input
                    type="color"
                    value={selectedElement.color || '#FFFFFF'}
                    onChange={(e) => onUpdateSelectedElement({ color: e.target.value })}
                    className="w-7 h-7 rounded border cursor-pointer bg-transparent"
                  />
                  <input
                    type="text"
                    value={selectedElement.color || ''}
                    onChange={(e) => onUpdateSelectedElement({ color: e.target.value })}
                    className={`flex-1 rounded px-2 py-1 text-xs uppercase border focus:outline-none ${inputClasses}`}
                  />
                </div>
              </section>
            )}

            {/* 1I: SHAPE ELEMENT (shape) */}
            {selectedElement.type === 'shape' && (
              <section className="space-y-3">
                <span className={` font-medium text-2xs block ${labelClasses}`}>
                  Shape Styling
                </span>

                <div className="flex items-center gap-2">
                  <span className={`text-2xs font-mono ${labelClasses}`}>Fill:</span>
                  <input
                    type="color"
                    value={selectedElement.fillColor || '#5D866C'}
                    onChange={(e) =>
                      onUpdateSelectedElement({ fillColor: e.target.value })
                    }
                    className="w-7 h-7 rounded border cursor-pointer bg-transparent"
                  />
                  <input
                    type="text"
                    value={selectedElement.fillColor || ''}
                    onChange={(e) =>
                      onUpdateSelectedElement({ fillColor: e.target.value })
                    }
                    className={`flex-1 rounded px-2 py-1 text-xs uppercase border focus:outline-none ${inputClasses}`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 font-mono">
                  <div>
                    <span className={`text-2xs block mb-1 ${labelClasses}`}>Border W</span>
                    <input
                      type="number"
                      min="0"
                      max="20"
                      value={selectedElement.borderWidth}
                      onChange={(e) =>
                        onUpdateSelectedElement({
                          borderWidth: parseInt(e.target.value) || 0,
                        })
                      }
                      className={`w-full rounded px-2 py-1 text-xs border focus:outline-none ${inputClasses}`}
                    />
                  </div>
                  <div>
                    <span className={`text-2xs block mb-1 ${labelClasses}`}>Radius</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={selectedElement.borderRadius}
                      onChange={(e) =>
                        onUpdateSelectedElement({
                          borderRadius: parseInt(e.target.value) || 0,
                        })
                      }
                      className={`w-full rounded px-2 py-1 text-xs border focus:outline-none ${inputClasses}`}
                    />
                  </div>
                </div>
              </section>
            )}

            {/* ── 2. COLLAPSIBLE GEOMETRY & LAYERING CONTROLS ── */}
            <div className={`pt-3 border-t ${subtleBorder}`}>
              <button
                type="button"
                onClick={() => setShowTransform(!showTransform)}
                className={`w-full flex items-center justify-between py-1 text-2xs font-medium transition-colors ${labelClasses} hover:text-accent`}
              >
                <span className="flex items-center gap-1.5">
                  <Sliders size={12} />
                  <span>Transform Coordinates & Layering</span>
                </span>
                {showTransform ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>

              {showTransform && (
                <div className="space-y-3 pt-3">
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    <div className={`border rounded p-1.5 flex items-center justify-between ${cardClasses}`}>
                      <span className={`text-2xs ${labelClasses}`}>X</span>
                      <input
                        type="number"
                        disabled={selectedElement.isLocked}
                        value={selectedElement.x}
                        onChange={(e) =>
                          onUpdateSelectedElement({ x: parseInt(e.target.value) || 0 })
                        }
                        className="w-16 bg-transparent text-right focus:outline-none disabled:opacity-50"
                      />
                    </div>
                    <div className={`border rounded p-1.5 flex items-center justify-between ${cardClasses}`}>
                      <span className={`text-2xs ${labelClasses}`}>Y</span>
                      <input
                        type="number"
                        disabled={selectedElement.isLocked}
                        value={selectedElement.y}
                        onChange={(e) =>
                          onUpdateSelectedElement({ y: parseInt(e.target.value) || 0 })
                        }
                        className="w-16 bg-transparent text-right focus:outline-none disabled:opacity-50"
                      />
                    </div>
                    <div className={`border rounded p-1.5 flex items-center justify-between ${cardClasses}`}>
                      <span className={`text-2xs ${labelClasses}`}>W</span>
                      <input
                        type="number"
                        min="20"
                        disabled={selectedElement.isLocked}
                        value={selectedElement.width}
                        onChange={(e) =>
                          onUpdateSelectedElement({ width: parseInt(e.target.value) || 20 })
                        }
                        className="w-16 bg-transparent text-right focus:outline-none disabled:opacity-50"
                      />
                    </div>
                    <div className={`border rounded p-1.5 flex items-center justify-between ${cardClasses}`}>
                      <span className={`text-2xs ${labelClasses}`}>H</span>
                      <input
                        type="number"
                        min="10"
                        disabled={selectedElement.isLocked}
                        value={selectedElement.height}
                        onChange={(e) =>
                          onUpdateSelectedElement({ height: parseInt(e.target.value) || 10 })
                        }
                        className="w-16 bg-transparent text-right focus:outline-none disabled:opacity-50"
                      />
                    </div>
                  </div>

                  {/* Rotation & Opacity */}
                  <div className="grid grid-cols-2 gap-2 font-mono">
                    <div className={`border rounded p-1.5 flex items-center justify-between ${cardClasses}`}>
                      <span className={`text-2xs ${labelClasses}`}>Rot°</span>
                      <input
                        type="number"
                        disabled={selectedElement.isLocked}
                        value={selectedElement.rotation}
                        onChange={(e) =>
                          onUpdateSelectedElement({ rotation: parseInt(e.target.value) || 0 })
                        }
                        className="w-16 bg-transparent text-right focus:outline-none disabled:opacity-50"
                      />
                    </div>
                    <div className={`border rounded p-1.5 flex items-center justify-between ${cardClasses}`}>
                      <span className={`text-2xs ${labelClasses}`}>Opacity</span>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="1"
                        disabled={selectedElement.isLocked}
                        value={selectedElement.opacity}
                        onChange={(e) =>
                          onUpdateSelectedElement({
                            opacity: parseFloat(e.target.value) || 1,
                          })
                        }
                        className="w-16 bg-transparent text-right focus:outline-none disabled:opacity-50"
                      />
                    </div>
                  </div>

                  {/* Layer Ordering Controls */}
                  <div className="space-y-1.5 pt-1">
                    <span className={` font-medium text-2xs flex items-center gap-1.5 ${labelClasses}`}>
                      <Layers size={11} className="text-accent" />
                      <span>Layer Stacking</span>
                    </span>
                    <div className="grid grid-cols-4 gap-1 text-2xs font-mono">
                      <button
                        type="button"
                        onClick={() => onReorderElementLayer('front')}
                        className={`p-1.5 rounded border text-center transition-colors ${
 isDark ? 'border-line-strong bg-surface hover:bg-ink' : 'border-line bg-surface-2 hover:bg-surface-3'
                        }`}
                        title="Bring to Front"
                      >
                        Front
                      </button>
                      <button
                        type="button"
                        onClick={() => onReorderElementLayer('up')}
                        className={`p-1.5 rounded border flex items-center justify-center transition-colors ${
 isDark ? 'border-line-strong bg-surface hover:bg-ink' : 'border-line bg-surface-2 hover:bg-surface-3'
                        }`}
                        title="Forward"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onReorderElementLayer('down')}
                        className={`p-1.5 rounded border flex items-center justify-center transition-colors ${
 isDark ? 'border-line-strong bg-surface hover:bg-ink' : 'border-line bg-surface-2 hover:bg-surface-3'
                        }`}
                        title="Backward"
                      >
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onReorderElementLayer('back')}
                        className={`p-1.5 rounded border text-center transition-colors ${
 isDark ? 'border-line-strong bg-surface hover:bg-ink' : 'border-line bg-surface-2 hover:bg-surface-3'
                        }`}
                        title="Send to Back"
                      >
                        Back
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ═══════════════════════════════════════════════════════ */
          /* CASE B: NO ELEMENT SELECTED                             */
          /* ═══════════════════════════════════════════════════════ */
          <>
            {/* SUB-TAB 1: LIVE EDITABLE INVOICE CONTENT */}
            {globalTab === 'content' && (
              <div className="space-y-5">
                {/* 1. INVOICE META & DATES */}
                <section className="space-y-3">
                  <span className={` font-medium text-2xs flex items-center gap-1.5 ${labelClasses}`}>
                    <Calendar size={13} className="text-accent" />
                    <span>Invoice Details & Dates</span>
                  </span>

                  <div>
                    <label htmlFor="invoicestudiorightpanel-invoice-serial-number-2" className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                      Invoice Serial Number
                    </label>
                    <input id="invoicestudiorightpanel-invoice-serial-number-2"
                      type="text"
                      value={invoiceNumber}
                      onChange={(e) => onInvoiceNumberChange && onInvoiceNumberChange(e.target.value)}
                      placeholder="INV-0001"
                      className={`w-full rounded-lg px-2.5 py-1.5 text-xs font-mono font-semibold border focus:outline-none ${inputClasses}`}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label htmlFor="invoicestudiorightpanel-issue-date-2" className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                        Issue Date
                      </label>
                      <input id="invoicestudiorightpanel-issue-date-2"
                        type="date"
                        value={issueDate}
                        onChange={(e) => onIssueDateChange && onIssueDateChange(e.target.value)}
                        className={`w-full rounded-lg px-2 py-1.5 text-xs font-mono border focus:outline-none ${inputClasses}`}
                      />
                    </div>

                    <div>
                      <label htmlFor="invoicestudiorightpanel-due-date-2" className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                        Due Date
                      </label>
                      <input id="invoicestudiorightpanel-due-date-2"
                        type="date"
                        value={dueDate}
                        onChange={(e) => onDueDateChange && onDueDateChange(e.target.value)}
                        className={`w-full rounded-lg px-2 py-1.5 text-xs font-mono border focus:outline-none ${inputClasses}`}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="invoicestudiorightpanel-currency" className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                      Currency
                    </label>
                    <select id="invoicestudiorightpanel-currency"
                      value={currency}
                      onChange={(e) => onCurrencyChange && onCurrencyChange(e.target.value)}
                      className={`w-full rounded-lg px-2.5 py-1.5 text-xs border focus:outline-none ${inputClasses}`}
                    >
                      <option value="USD">USD ($)</option>
                      <option value="INR">INR (₹)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                      <option value="CAD">CAD ($)</option>
                      <option value="AUD">AUD ($)</option>
                    </select>
                  </div>
                </section>

                {/* 2. CLIENT ACCOUNT */}
                <section className={`space-y-3 pt-4 border-t ${subtleBorder}`}>
                  <div className="flex items-center justify-between">
                    <span className={` font-medium text-2xs flex items-center gap-1.5 ${labelClasses}`}>
                      <User size={13} className="text-accent" />
                      <span>Client Account</span>
                    </span>
                    {onOpenCreateClientModal && (
                      <button
                        type="button"
                        onClick={onOpenCreateClientModal}
                        className="text-2xs font-semibold text-accent hover:underline flex items-center gap-0.5"
                      >
                        <Plus size={11} /> New Client
                      </button>
                    )}
                  </div>

                  <select
                    aria-label="Client"
                    value={clientId}
                    onChange={(e) => onClientChange && onClientChange(e.target.value)}
                    className={`w-full rounded-lg px-2.5 py-2 text-xs border focus:outline-none ${inputClasses}`}
                  >
                    {clients.length === 0 ? (
                      <option value="">Sample Client (Demo Preview)</option>
                    ) : (
                      <>
                        <option value="">Select client account...</option>
                        {clients.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.company_name || c.name}
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                </section>

                {/* 3. LINE ITEMS (EDITABLE LIST) */}
                <section className={`space-y-3 pt-4 border-t ${subtleBorder}`}>
                  <div className="flex items-center justify-between">
                    <span className={` font-medium text-2xs flex items-center gap-1.5 ${labelClasses}`}>
                      <FileText size={13} className="text-accent" />
                      <span>Line Items ({items.length})</span>
                    </span>
                    {onAddItem && (
                      <button
                        type="button"
                        onClick={onAddItem}
                        className="flex items-center gap-1 text-2xs font-semibold text-accent hover:underline"
                      >
                        <Plus size={12} /> Add Item
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    {items.map((it, idx) => (
                      <div key={it.id} className={`p-2.5 rounded-lg border space-y-2 ${cardClasses}`}>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-2xs font-mono font-semibold text-accent">#{idx + 1}</span>
                          <input aria-label="Item description"
                            type="text"
                            placeholder="Description..."
                            value={it.description}
                            onChange={(e) => onUpdateItem && onUpdateItem(it.id, 'description', e.target.value)}
                            className={`flex-1 px-2 py-1 rounded text-xs border font-medium focus:outline-none ${inputClasses}`}
                          />
                          {onRemoveItem && (
                            <button
                              type="button"
                              onClick={() => onRemoveItem(it.id)}
                              aria-label="Remove line item"
                              disabled={items.length <= 1}
                              className="text-faint hover:text-danger disabled:opacity-20 p-1"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 font-mono text-xs">
                          <div>
                            <span className={`text-2xs block ${labelClasses}`}>Qty</span>
                            <input aria-label="Quantity"
                              type="number"
                              min="1"
                              value={it.quantity}
                              onChange={(e) => onUpdateItem && onUpdateItem(it.id, 'quantity', parseFloat(e.target.value) || 1)}
                              className={`w-full px-1.5 py-1 rounded border text-right focus:outline-none ${inputClasses}`}
                            />
                          </div>
                          <div>
                            <span className={`text-2xs block ${labelClasses}`}>Rate</span>
                            <input aria-label="Rate"
                              type="number"
                              step="0.01"
                              value={it.rate}
                              onChange={(e) => onUpdateItem && onUpdateItem(it.id, 'rate', parseFloat(e.target.value) || 0)}
                              className={`w-full px-1.5 py-1 rounded border text-right focus:outline-none ${inputClasses}`}
                            />
                          </div>
                          <div>
                            <span className={`text-2xs block ${labelClasses}`}>Tax%</span>
                            <input aria-label="Tax rate (%)"
                              type="number"
                              value={it.tax_rate}
                              onChange={(e) => onUpdateItem && onUpdateItem(it.id, 'tax_rate', parseFloat(e.target.value) || 0)}
                              className={`w-full px-1.5 py-1 rounded border text-right focus:outline-none ${inputClasses}`}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Financial Footprint */}
                  <div className={`p-3 rounded-lg border font-mono text-xs space-y-1 ${cardClasses}`}>
                    <div className={`flex justify-between ${labelClasses}`}>
                      <span>Subtotal:</span>
                      <span>{currency} {subtotal.toFixed(2)}</span>
                    </div>
                    <div className={`flex justify-between ${labelClasses}`}>
                      <span>Tax:</span>
                      <span>{currency} {totalTax.toFixed(2)}</span>
                    </div>
                    <div className={`flex justify-between font-semibold pt-1 border-t text-sm ${subtleBorder}`}>
                      <span>Total:</span>
                      <span className="text-accent">{currency} {totalAmount.toFixed(2)}</span>
                    </div>
                  </div>
                </section>

                {/* 4. SETTLEMENT DETAILS */}
                <section className={`space-y-3 pt-4 border-t ${subtleBorder}`}>
                  <span className={` font-medium text-2xs flex items-center gap-1.5 ${labelClasses}`}>
                    <CreditCard size={13} className="text-accent" />
                    <span>Payment Remittance Details</span>
                  </span>

                  <div>
                    <label htmlFor="invoicestudiorightpanel-bank-name" className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                      Bank Name
                    </label>
                    <input id="invoicestudiorightpanel-bank-name"
                      type="text"
                      value={properties.bankName}
                      onChange={(e) => onUpdateProperties({ bankName: e.target.value })}
                      placeholder="Bank name"
                      className={`w-full rounded-lg px-2.5 py-1.5 text-xs border focus:outline-none ${inputClasses}`}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="invoicestudiorightpanel-account-no" className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                        Account No.
                      </label>
                      <input id="invoicestudiorightpanel-account-no"
                        type="text"
                        value={properties.accountNumber}
                        onChange={(e) => onUpdateProperties({ accountNumber: e.target.value })}
                        placeholder="Account number"
                        className={`w-full rounded-lg px-2.5 py-1.5 text-xs font-mono border focus:outline-none ${inputClasses}`}
                      />
                    </div>
                    <div>
                      <label htmlFor="invoicestudiorightpanel-ifsc-code" className={`text-2xs font-medium block mb-1 ${labelClasses}`}>
                        IFSC Code
                      </label>
                      <input id="invoicestudiorightpanel-ifsc-code"
                        type="text"
                        value={properties.ifscCode}
                        onChange={(e) => onUpdateProperties({ ifscCode: e.target.value })}
                        placeholder="IFSC"
                        className={`w-full rounded-lg px-2.5 py-1.5 text-xs uppercase border focus:outline-none ${inputClasses}`}
                      />
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* SUB-TAB 2: CANVAS STYLE & THEME */}
            {globalTab === 'style' && (
              <div className="space-y-5">
                {/* 0. BRAND LOGO IN CANVAS PROPERTIES */}
                <section className="space-y-3">
                  <span className={` font-medium text-2xs flex items-center gap-1.5 ${labelClasses}`}>
                    <ImageIcon size={13} className="text-accent" />
                    <span>BRAND LOGO</span>
                  </span>
                  <BrandLogoUploader
                    logoUrl={properties.logoUrl}
                    logoPosition={properties.logoPosition}
                    logoSize={properties.logoSize}
                    onUpdateLogo={(url) => onUpdateProperties({ logoUrl: url })}
                    onUpdatePosition={(pos) => onUpdateProperties({ logoPosition: pos })}
                    onUpdateSize={(sz) => onUpdateProperties({ logoSize: sz })}
                    onRemoveLogo={() => onUpdateProperties({ logoUrl: '' })}
                    isDark={isDark}
                  />
                </section>

                {/* 1. COLOR & PALETTE SECTION */}
                <section className={`space-y-3 pt-4 border-t ${subtleBorder}`}>
                  <div className="flex items-center justify-between">
                    <span className={` font-medium text-2xs flex items-center gap-1.5 ${labelClasses}`}>
                      <Palette size={13} className="text-accent" />
                      <span>ACCENT COLOR</span>
                    </span>
                    <span className={`text-2xs font-mono px-1.5 py-0.5 rounded font-semibold ${
 isDark ? 'bg-surface-2 text-main' : 'bg-surface-2 text-main'
                    }`}>
                      {properties.accentColor}
                    </span>
                  </div>

                  {/* Color Swatches Grid */}
                  <div className="grid grid-cols-4 gap-2">
                    {ACCENT_PALETTES.map((p) => {
                      const isSelected = properties.accentColor.toLowerCase() === p.color.toLowerCase();
                      return (
                        <button
                          key={p.name}
                          type="button"
                          onClick={() => onUpdateProperties({ accentColor: p.color })}
                          className={`group relative h-9 rounded-lg flex items-center justify-center transition-all ${
 isSelected
                              ? 'ring-2 ring-offset-2 ring-offset-surface-3 ring-white scale-105 shadow-md'
                              : 'hover:scale-102 border border-black/10'
                          }`}
                          style={{ backgroundColor: p.color }}
                          title={p.name}
                        >
                          {isSelected && <Check size={14} className="text-white drop-shadow" />}
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Hex Color Input */}
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="color"
                      value={properties.accentColor}
                      onChange={(e) => onUpdateProperties({ accentColor: e.target.value })}
                      className="w-7 h-7 rounded border cursor-pointer bg-transparent"
                    />
                    <input
                      type="text"
                      value={properties.accentColor}
                      onChange={(e) => onUpdateProperties({ accentColor: e.target.value })}
                      placeholder="#5D866C"
                      className={`flex-1 rounded px-2 py-1 text-xs uppercase border focus:outline-none ${inputClasses}`}
                    />
                  </div>
                </section>

                {/* 2. TYPOGRAPHY SECTION */}
                <section className={`space-y-3 pt-4 border-t ${subtleBorder}`}>
                  <span className={` font-medium text-2xs flex items-center gap-1.5 ${labelClasses}`}>
                    <Type size={13} className="text-accent" />
                    <span>TYPOGRAPHY</span>
                  </span>

                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'sans', label: 'Inter', desc: 'Sans-serif', fontClass: 'font-sans' },
                      { id: 'serif', label: 'Playfair', desc: 'Serif', fontClass: 'font-serif' },
                      { id: 'mono', label: 'JetBrains', desc: 'Monospace', fontClass: 'font-mono' },
                    ].map((f) => {
                      const isSelected = properties.fontFamily === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => onUpdateProperties({ fontFamily: f.id as any })}
                          className={`p-2.5 rounded-lg border text-center transition-all ${
 isSelected
                              ? 'border-accent bg-accent/15 ring-1 ring-accent/40'
                              : isDark
                              ? 'border-line-strong bg-surface hover:border-line-strong'
                              : 'border-line bg-surface-2 hover:border-line-strong'
                          }`}
                        >
                          <span className={`text-base font-semibold block ${f.fontClass} ${
 isSelected ? 'text-accent' : isDark ? 'text-muted' : 'text-main'
                          }`}>
                            Aa
                          </span>
                          <span className={`text-2xs font-mono block mt-0.5 ${
 isSelected ? 'font-semibold text-accent' : labelClasses
                          }`}>
                            {f.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* 3. PRINT & CANVAS THEME */}
                <section className={`space-y-3 pt-4 border-t ${subtleBorder}`}>
                  <span className={` font-medium text-2xs flex items-center gap-1.5 ${labelClasses}`}>
                    <SunMoon size={13} className="text-accent" />
                    <span>PRINT & EXPORT THEME</span>
                  </span>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdateProperties({ printTheme: 'light' })}
                      className={`p-2.5 rounded-lg border text-left transition-all ${
 properties.printTheme === 'light'
                          ? 'border-accent bg-accent/15 ring-1 ring-accent/40'
                          : isDark
                          ? 'border-line-strong bg-surface hover:border-line-strong'
                          : 'border-line bg-surface-2 hover:border-line-strong'
                      }`}
                    >
                      <span className="font-semibold text-xs block">Classic Paper</span>
                      <span className={`text-2xs block mt-0.5 ${labelClasses}`}>High-contrast white</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onUpdateProperties({ printTheme: 'dark' })}
                      className={`p-2.5 rounded-lg border text-left transition-all ${
 properties.printTheme === 'dark'
                          ? 'border-accent bg-accent/15 ring-1 ring-accent/40'
                          : isDark
                          ? 'border-line-strong bg-surface hover:border-line-strong'
                          : 'border-line bg-surface-2 hover:border-line-strong'
                      }`}
                    >
                      <span className="font-semibold text-xs block">Obsidian Dark</span>
                      <span className={`text-2xs block mt-0.5 ${labelClasses}`}>Sleek dark canvas</span>
                    </button>
                  </div>
                </section>

                {/* 4. LAYOUT DENSITY */}
                <section className={`space-y-3 pt-4 border-t ${subtleBorder}`}>
                  <span className={` font-medium text-2xs flex items-center gap-1.5 ${labelClasses}`}>
                    <Sliders size={13} className="text-accent" />
                    <span>LAYOUT SPACING</span>
                  </span>

                  <div className="grid grid-cols-3 gap-1.5">
                    {(['compact', 'comfortable', 'spacious'] as const).map((density) => {
                      const isSelected = properties.density === density;
                      return (
                        <button
                          key={density}
                          type="button"
                          onClick={() => onUpdateProperties({ density })}
                          className={`py-1.5 px-2 rounded-lg border text-center font-mono capitalize transition-all ${
 isSelected
                              ? 'border-accent bg-accent/15 text-accent font-semibold ring-1 ring-accent/40'
                              : isDark
                              ? 'border-line-strong bg-surface text-muted hover:text-main'
                              : 'border-line bg-surface-2 text-muted hover:text-main'
                          }`}
                        >
                          {density}
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* 5. DOCUMENT FEATURE TOGGLES */}
                <section className={`space-y-2.5 pt-4 border-t ${subtleBorder}`}>
                  <span className={` font-medium text-2xs flex items-center gap-1.5 ${labelClasses}`}>
                    <Sparkles size={13} className="text-accent" />
                    <span>Document Sections</span>
                  </span>

                  <div className="space-y-2 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={properties.showBankDetails}
                        onChange={(e) => onUpdateProperties({ showBankDetails: e.target.checked })}
                        className="rounded accent-[rgb(var(--c-accent))]"
                      />
                      <span>Show Bank & Remittance details</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={properties.showNotesTerms}
                        onChange={(e) => onUpdateProperties({ showNotesTerms: e.target.checked })}
                        className="rounded accent-[rgb(var(--c-accent))]"
                      />
                      <span>Show Terms & Notes block</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={properties.showSignatureBlock}
                        onChange={(e) => onUpdateProperties({ showSignatureBlock: e.target.checked })}
                        className="rounded accent-[rgb(var(--c-accent))]"
                      />
                      <span>Show Authorized Signature block</span>
                    </label>
                  </div>
                </section>
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
