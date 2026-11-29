import { useState, useRef, useEffect } from 'react';
import {
  LayoutTemplate,
  FileText,
  Shapes,
  Image as ImageIcon,
  Boxes,
  Plus,
  Trash2,
  Check,
  Building2,
  Heading,
  AlignLeft,
  Square,
  Circle,
  Minus
} from 'lucide-react';
import { INVOICE_TEMPLATES } from './templateGalleryData';
import { TemplateThumbnailPreview } from './TemplateThumbnailPreview';
import { BrandLogoUploader } from './BrandLogoUploader';
import { INDIAN_GST_STATES } from './gstStateCodes';
import type {
  CanvasElement,
  InvoiceTemplateId,
  StudioDesignProperties,
  StudioLineItem,
} from '../../types/invoiceStudio';
import { generateStableId } from './studioDocumentMigration';

export type LeftPanelTab = 'templates' | 'text' | 'shapes' | 'images' | 'elements';

interface InvoiceStudioLeftPanelProps {
  activeTab: LeftPanelTab;
  onTabChange: (tab: LeftPanelTab) => void;
  selectedTemplateId: InvoiceTemplateId;
  onSelectTemplate: (templateId: InvoiceTemplateId) => void;
  properties: StudioDesignProperties;
  onUpdateProperties: (partial: Partial<StudioDesignProperties>) => void;
  clients: { id: string; name: string; company_name: string; gst_number?: string }[];
  clientId: string;
  onClientChange: (clientId: string) => void;
  onOpenCreateClientModal?: () => void;
  issueDate: string;
  onIssueDateChange: (val: string) => void;
  dueDate: string;
  onDueDateChange: (val: string) => void;
  currency: string;
  onCurrencyChange: (val: string) => void;
  items: StudioLineItem[];
  onAddItem: () => void;
  onRemoveItem: (id: string) => void;
  onUpdateItem: (id: string, field: keyof StudioLineItem, val: any) => void;
  subtotal: number;
  totalTax: number;
  totalAmount: number;
  onAddCanvasElement?: (element: CanvasElement) => void;
  isDark?: boolean;
}

export function InvoiceStudioLeftPanel({
  activeTab,
  onTabChange,
  selectedTemplateId,
  onSelectTemplate,
  properties,
  onUpdateProperties,
  clients,
  clientId,
  onClientChange,
  onOpenCreateClientModal,
  issueDate,
  onIssueDateChange,
  dueDate,
  onDueDateChange,
  currency,
  onCurrencyChange,
  items,
  onAddItem,
  onRemoveItem,
  onUpdateItem,
  subtotal: _subtotal,
  totalTax: _totalTax,
  totalAmount: _totalAmount,
  onAddCanvasElement,
  isDark = true,
}: InvoiceStudioLeftPanelProps) {
  const [templateCategoryFilter, setTemplateCategoryFilter] = useState<string>('All');
  const tabButtonRefs = useRef<{ [key in LeftPanelTab]?: HTMLButtonElement | null }>({});

  // Auto-scroll active tab into view when changed
  useEffect(() => {
    const activeBtn = tabButtonRefs.current[activeTab];
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    }
  }, [activeTab]);

  const filteredTemplates = INVOICE_TEMPLATES.filter(
    (t) => templateCategoryFilter === 'All' || t.category === templateCategoryFilter
  );

  // Dynamic theme tokens
  const textPrimary = isDark ? 'text-main' : 'text-main';
  const textSecondary = isDark ? 'text-muted' : 'text-muted';
  const textMuted = isDark ? 'text-muted' : 'text-muted';
  const cardBg = isDark
    ? 'border-line-strong/80 hover:border-line-strong bg-surface'
    : 'border-line hover:border-line-strong bg-white shadow-2xs hover:shadow-xs';
  const cardSelectedBg = isDark
    ? 'border-accent bg-accent/10 ring-1 ring-accent/40 shadow-md'
    : 'border-accent bg-accent/10 ring-1 ring-accent/40 shadow-xs';
  const innerCardBg = isDark
    ? 'border-line-strong bg-surface'
    : 'border-line bg-surface-2/90';
  const inputBg = isDark
    ? 'bg-bg border-line-strong text-main placeholder-muted/70 focus:border-accent'
    : 'bg-elevated border-line text-main placeholder-faint/70 focus:border-accent shadow-2xs';
  const subtleBorder = isDark ? 'border-line-strong/80' : 'border-line';

  // Helper to add custom text to canvas
  const handleAddTextElement = (type: 'heading' | 'subheading' | 'body') => {
    if (!onAddCanvasElement) return;
    const newEl: CanvasElement = {
      id: generateStableId('text'),
      type: 'text',
      name: type === 'heading' ? 'Heading Text' : 'Body Text',
      x: 100,
      y: 200,
      width: type === 'heading' ? 320 : 260,
      height: type === 'heading' ? 44 : 32,
      rotation: 0,
      zIndex: 10,
      opacity: 1,
      isLocked: false,
      isVisible: true,
      content:
        type === 'heading'
          ? 'Add Title Here'
          : type === 'subheading'
          ? 'Add Subtitle Description'
          : 'Custom invoice body note or terms.',
      fontFamily: properties.fontFamily,
      fontSize: type === 'heading' ? 24 : type === 'subheading' ? 16 : 12,
      fontWeight: type === 'heading' ? 'bold' : type === 'subheading' ? '600' : 'normal',
      fontStyle: 'normal',
      textAlign: 'left',
      color: properties.printTheme === 'dark' ? '#FFFFFF' : '#111827',
      lineHeight: 1.2,
    };
    onAddCanvasElement(newEl);
  };

  // Helper to add shape element to canvas
  const handleAddShapeElement = (shapeType: 'rectangle' | 'rounded-rect' | 'circle' | 'line' | 'pill') => {
    if (!onAddCanvasElement) return;
    const isLine = shapeType === 'line';
    const newEl: CanvasElement = {
      id: generateStableId('shape'),
      type: 'shape',
      name: `${shapeType.toUpperCase()} Shape`,
      x: 120,
      y: 240,
      width: isLine ? 300 : shapeType === 'circle' ? 80 : 200,
      height: isLine ? 4 : shapeType === 'circle' ? 80 : 60,
      rotation: 0,
      zIndex: 5,
      opacity: 1,
      isLocked: false,
      isVisible: true,
      shapeType,
      fillColor: isLine ? properties.accentColor : `${properties.accentColor}25`,
      borderColor: properties.accentColor,
      borderWidth: isLine ? 0 : 2,
      borderRadius: shapeType === 'rounded-rect' ? 8 : shapeType === 'pill' ? 9999 : 0,
      borderStyle: 'solid',
    };
    onAddCanvasElement(newEl);
  };

  return (
    <aside className={`w-80 md:w-96 flex flex-col border-r h-full shrink-0 select-none transition-colors ${
 isDark
        ? 'border-line-strong bg-bg text-main'
        : 'border-line bg-white text-main shadow-xs'
    }`}>
      {/* ── UNCLIPPED HORIZONTALLY SCROLLABLE NAVIGATION RAIL WITH EDGE FADE ── */}
      <div className="relative border-b shrink-0">
        <div
          className={`flex items-center gap-1 p-1.5 text-xs font-mono overflow-x-auto no-scrollbar scroll-smooth ${
 isDark ? 'border-line-strong bg-bg' : 'border-line bg-surface-2'
          }`}
          style={{
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          }}
        >
          {/* Tab 1: Templates */}
          <button
            ref={(el) => { tabButtonRefs.current['templates'] = el; }}
            type="button"
            onClick={() => onTabChange('templates')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold transition-all shrink-0 ${
 activeTab === 'templates'
                ? 'bg-accent text-accent-fg shadow-xs'
                : isDark
                ? 'text-muted hover:text-main hover:bg-ink/40'
                : 'text-muted hover:text-main hover:bg-surface-3/50'
            }`}
            title="Browse Templates"
          >
            <LayoutTemplate size={13} />
            <span>Templates</span>
          </button>

          {/* Tab 2: Text / Content */}
          <button
            ref={(el) => { tabButtonRefs.current['text'] = el; }}
            type="button"
            onClick={() => onTabChange('text')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold transition-all shrink-0 ${
 activeTab === 'text'
                ? 'bg-accent text-accent-fg shadow-xs'
                : isDark
                ? 'text-muted hover:text-main hover:bg-ink/40'
                : 'text-muted hover:text-main hover:bg-surface-3/50'
            }`}
            title="Edit Text & Content"
          >
            <FileText size={13} />
            <span>Text</span>
            <span className={`text-2xs px-1 py-0.2 rounded-full font-semibold ml-0.5 ${
 activeTab === 'text' ? 'bg-accent-fg/20 text-accent-fg' : 'bg-accent/20 text-accent'
            }`}>
              {items.length}
            </span>
          </button>

          {/* Tab 3: Shapes */}
          <button
            ref={(el) => { tabButtonRefs.current['shapes'] = el; }}
            type="button"
            onClick={() => onTabChange('shapes')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold transition-all shrink-0 ${
 activeTab === 'shapes'
                ? 'bg-accent text-accent-fg shadow-xs'
                : isDark
                ? 'text-muted hover:text-main hover:bg-ink/40'
                : 'text-muted hover:text-main hover:bg-surface-3/50'
            }`}
            title="Shapes & Layout Accents"
          >
            <Shapes size={13} />
            <span>Shapes</span>
          </button>

          {/* Tab 4: Images */}
          <button
            ref={(el) => { tabButtonRefs.current['images'] = el; }}
            type="button"
            onClick={() => onTabChange('images')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold transition-all shrink-0 ${
 activeTab === 'images'
                ? 'bg-accent text-accent-fg shadow-xs'
                : isDark
                ? 'text-muted hover:text-main hover:bg-ink/40'
                : 'text-muted hover:text-main hover:bg-surface-3/50'
            }`}
            title="Brand Logo & Images"
          >
            <ImageIcon size={13} />
            <span>Images</span>
          </button>

          {/* Tab 5: Elements */}
          <button
            ref={(el) => { tabButtonRefs.current['elements'] = el; }}
            type="button"
            onClick={() => onTabChange('elements')}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold transition-all shrink-0 ${
 activeTab === 'elements'
                ? 'bg-accent text-accent-fg shadow-xs'
                : isDark
                ? 'text-muted hover:text-main hover:bg-ink/40'
                : 'text-muted hover:text-main hover:bg-surface-3/50'
            }`}
            title="Invoice Elements & Blocks"
          >
            <Boxes size={13} />
            <span>Elements</span>
          </button>
        </div>
      </div>

      {/* Tab Panel Content Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* ── TAB 1: TEMPLATE GALLERY (12+ DESIGNS WITH FILTER CATEGORIES) ── */}
        {activeTab === 'templates' && (
          <div className="space-y-4">
            <div>
              <h2 className={`text-sm font-semibold ${textPrimary}`}>Template Gallery</h2>
              <p className={`text-xs leading-relaxed ${textSecondary}`}>
                Choose from 12+ industry designs engineered for high-growth operations.
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              {['All', 'Modern', 'Corporate', 'Compliance', 'Creative', 'Tech'].map((cat) => {
                const isCatSelected = templateCategoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setTemplateCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded-md text-2xs font-mono font-semibold transition-all ${
 isCatSelected
                        ? 'bg-accent text-accent-fg shadow-xs'
                        : isDark
                        ? 'bg-surface text-muted hover:text-main border border-line-strong'
                        : 'bg-surface-2 text-muted hover:text-main hover:bg-surface-3/80 border border-line'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {/* Template Cards Grid with Real Thumbnail Previews */}
            <div className="grid grid-cols-1 gap-3 pt-1">
              {filteredTemplates.map((tmpl) => {
                const isSelected = selectedTemplateId === tmpl.id;

                return (
                  <div
                    key={tmpl.id}
                    onClick={() => onSelectTemplate(tmpl.id)}
                    className={`group relative rounded-xl p-3.5 border transition-all cursor-pointer ${
 isSelected
                        ? cardSelectedBg
                        : cardBg
                    }`}
                  >
                    {/* Visual Vector Thumbnail Preview */}
                    <div className="mb-3">
                      <TemplateThumbnailPreview
                        templateId={tmpl.id}
                        accentColor={tmpl.defaultAccent}
                        isDark={isDark}
                      />
                    </div>

                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs"
                          style={{ backgroundColor: tmpl.thumbnailColor }}
                        />
                        <h3 className={`font-semibold text-xs ${textPrimary}`}>{tmpl.name}</h3>
                      </div>
                      {tmpl.badge && (
                        <span className={`text-2xs font-mono font-semibold px-1.5 py-0.5 rounded uppercase border ${
 isDark
                            ? 'bg-black/40 text-accent border-accent/40'
                            : 'bg-accent/15 text-accent border-accent/30'
                        }`}>
                          {tmpl.badge}
                        </span>
                      )}
                    </div>

                    <p className={`text-2xs line-clamp-2 leading-relaxed ${textSecondary}`}>
                      {tmpl.description}
                    </p>

                    <div className={`mt-3 flex items-center justify-between text-2xs font-mono pt-2 border-t ${
 subtleBorder
                    } ${textMuted}`}>
                      <span>Category: {tmpl.category}</span>
                      <span className="text-accent font-semibold flex items-center gap-1">
                        {isSelected ? (
                          <>
                            <Check size={12} /> Active Canvas
                          </>
                        ) : (
                          'Apply Template →'
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── TAB 2: TEXT & INVOICE CONTENT ── */}
        {activeTab === 'text' && (
          <div className="space-y-4 text-xs">
            <div>
              <h2 className={`text-sm font-semibold ${textPrimary}`}>Text & Data Content</h2>
              <p className={`text-xs leading-relaxed ${textSecondary}`}>
                Add custom text blocks or edit structured billing details.
              </p>
            </div>

            {/* Quick Add Text Elements to Canvas */}
            <div className={`space-y-1.5 p-3 rounded-lg border ${innerCardBg}`}>
              <span className={`text-xs font-medium block mb-1 ${textMuted}`}>
                Insert Text to Canvas
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAddTextElement('heading')}
                  className={`p-2 rounded border hover:border-accent text-center text-xs transition-colors ${
 isDark ? 'border-line-strong bg-bg' : 'border-line bg-white shadow-2xs'
                  }`}
                >
                  <Heading size={14} className="mx-auto mb-1 text-accent" />
                  <span className={`font-semibold block text-2xs ${textPrimary}`}>Heading</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddTextElement('subheading')}
                  className={`p-2 rounded border hover:border-accent text-center text-xs transition-colors ${
 isDark ? 'border-line-strong bg-bg' : 'border-line bg-white shadow-2xs'
                  }`}
                >
                  <AlignLeft size={14} className="mx-auto mb-1 text-accent" />
                  <span className={`font-semibold block text-2xs ${textSecondary}`}>Subtitle</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddTextElement('body')}
                  className={`p-2 rounded border hover:border-accent text-center text-xs transition-colors ${
 isDark ? 'border-line-strong bg-bg' : 'border-line bg-white shadow-2xs'
                  }`}
                >
                  <FileText size={14} className="mx-auto mb-1 text-accent" />
                  <span className={`block text-2xs ${textMuted}`}>Body Text</span>
                </button>
              </div>
            </div>

            {/* Client Account Picker */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="invoicestudioleftpanel-client-account" className={`text-xs font-medium flex items-center gap-1 ${textMuted}`}>
                  <Building2 size={12} />
                  <span>Client Account</span>
                </label>
                {onOpenCreateClientModal && (
                  <button
                    type="button"
                    onClick={onOpenCreateClientModal}
                    className="text-xs font-semibold text-accent hover:underline flex items-center gap-0.5"
                  >
                    <Plus size={10} /> New Client
                  </button>
                )}
              </div>
              <select id="invoicestudioleftpanel-client-account"
                value={clientId}
                onChange={(e) => onClientChange(e.target.value)}
                className={`w-full rounded-lg px-2.5 py-2 text-xs border focus:outline-none ${inputBg}`}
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

            {/* Dates & Currency Grid */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label htmlFor="invoicestudioleftpanel-issue-date" className={`text-xs font-medium block mb-1 ${textMuted}`}>
                  Issue Date
                </label>
                <input id="invoicestudioleftpanel-issue-date"
                  type="date"
                  value={issueDate}
                  onChange={(e) => onIssueDateChange(e.target.value)}
                  className={`w-full rounded-lg px-2 py-1.5 text-xs tabular-nums border focus:outline-none ${inputBg}`}
                />
              </div>

              <div>
                <label className={`text-xs font-medium block mb-1 ${textMuted}`}>
                  {properties.templateId === 'quotation_estimate' ? 'Valid Until' : 'Due Date'}
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => onDueDateChange(e.target.value)}
                  className={`w-full rounded-lg px-2 py-1.5 text-xs tabular-nums border focus:outline-none ${inputBg}`}
                />
              </div>
            </div>

            {/* Currency & Indian State Place of Supply */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label htmlFor="invoicestudioleftpanel-currency" className={`text-xs font-medium block mb-1 ${textMuted}`}>
                  Currency
                </label>
                <select id="invoicestudioleftpanel-currency"
                  value={currency}
                  onChange={(e) => onCurrencyChange(e.target.value)}
                  className={`w-full rounded-lg px-2 py-1.5 text-xs tabular-nums border focus:outline-none ${inputBg}`}
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="AED">AED (د.إ)</option>
                  <option value="SGD">SGD (S$)</option>
                </select>
              </div>

              <div>
                <label htmlFor="invoicestudioleftpanel-place-of-supply" className={`text-xs font-medium block mb-1 ${textMuted}`}>
                  Place of Supply
                </label>
                <select id="invoicestudioleftpanel-place-of-supply"
                  value={properties.placeOfSupply || '34'}
                  onChange={(e) => onUpdateProperties({ placeOfSupply: e.target.value })}
                  className={`w-full rounded-lg px-2 py-1.5 text-xs tabular-nums border focus:outline-none ${inputBg}`}
                >
                  {INDIAN_GST_STATES.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.code} - {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Structured Line Items Table Editor */}
            <div className="space-y-2 pt-2 border-t border-line-strong/40">
              <div className="flex items-center justify-between">
                <span className={`text-xs font-medium block ${textPrimary}`}>
                  Line Items ({items.length})
                </span>
                <button
                  type="button"
                  onClick={onAddItem}
                  className="px-2 py-1 rounded bg-accent/15 text-accent hover:bg-accent/25 text-2xs font-semibold flex items-center gap-1 transition-colors"
                >
                  <Plus size={12} /> Add Item
                </button>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {items.map((item, index) => (
                  <div
                    key={item.id}
                    className={`p-2.5 rounded-lg border space-y-2 text-xs ${innerCardBg}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-2xs tabular-nums font-semibold ${textMuted}`}>
                        #{index + 1}
                      </span>
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => onUpdateItem(item.id, 'description', e.target.value)}
                        placeholder="Description of service / product"
                        className={`flex-1 rounded px-2 py-1 text-xs border focus:outline-none ${inputBg}`}
                      />
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          className="p-1 rounded text-danger hover:text-danger hover:bg-danger/10 transition-colors"
                          title="Remove Line Item"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className={`text-2xs block mb-0.5 ${textMuted}`}>
                          {properties.templateId === 'professional_services' ? 'Hours' : 'Quantity'}
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) =>
                            onUpdateItem(item.id, 'quantity', parseFloat(e.target.value) || 1)
                          }
                          className={`w-full rounded px-2 py-1 text-xs tabular-nums border focus:outline-none ${inputBg}`}
                        />
                      </div>
                      <div>
                        <label htmlFor="invoicestudioleftpanel-rate" className={`text-2xs block mb-0.5 ${textMuted}`}>
                          Rate ({currency})
                        </label>
                        <input id="invoicestudioleftpanel-rate"
                          type="number"
                          min="0"
                          value={item.rate}
                          onChange={(e) =>
                            onUpdateItem(item.id, 'rate', parseFloat(e.target.value) || 0)
                          }
                          className={`w-full rounded px-2 py-1 text-xs tabular-nums border focus:outline-none ${inputBg}`}
                        />
                      </div>
                      <div>
                        <label htmlFor="invoicestudioleftpanel-hsn-sac" className={`text-2xs block mb-0.5 ${textMuted}`}>
                          HSN/SAC
                        </label>
                        <input id="invoicestudioleftpanel-hsn-sac"
                          type="text"
                          value={item.hsn_code || ''}
                          onChange={(e) => onUpdateItem(item.id, 'hsn_code', e.target.value)}
                          placeholder="998314"
                          className={`w-full rounded px-2 py-1 text-xs tabular-nums border focus:outline-none ${inputBg}`}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 3: SHAPES & CANVAS DECORATIONS ── */}
        {activeTab === 'shapes' && (
          <div className="space-y-4 text-xs">
            <div>
              <h2 className={`text-sm font-semibold ${textPrimary}`}>Geometric Shapes & Accents</h2>
              <p className={`text-xs leading-relaxed ${textSecondary}`}>
                Add custom cards, lines, badges, or divider accents to the canvas.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleAddShapeElement('rounded-rect')}
                className={`p-3 rounded-lg border flex flex-col items-center justify-center gap-1.5 transition-colors ${
 isDark ? 'border-line-strong bg-surface hover:bg-ink' : 'border-line bg-white hover:bg-surface-2 shadow-2xs'
                }`}
              >
                <Square size={22} className="text-accent" />
                <span className={`font-semibold text-xs ${textPrimary}`}>Card Block</span>
              </button>

              <button
                type="button"
                onClick={() => handleAddShapeElement('circle')}
                className={`p-3 rounded-lg border flex flex-col items-center justify-center gap-1.5 transition-colors ${
 isDark ? 'border-line-strong bg-surface hover:bg-ink' : 'border-line bg-white hover:bg-surface-2 shadow-2xs'
                }`}
              >
                <Circle size={22} className="text-accent" />
                <span className={`font-semibold text-xs ${textPrimary}`}>Badge / Seal</span>
              </button>

              <button
                type="button"
                onClick={() => handleAddShapeElement('line')}
                className={`col-span-2 p-3 rounded-lg border flex items-center justify-center gap-2 transition-colors ${
 isDark ? 'border-line-strong bg-surface hover:bg-ink' : 'border-line bg-white hover:bg-surface-2 shadow-2xs'
                }`}
              >
                <Minus size={22} className="text-accent" />
                <span className={`font-semibold text-xs ${textPrimary}`}>Divider Line</span>
              </button>
            </div>
          </div>
        )}

        {/* ── TAB 4: IMAGES & BRAND LOGOS ── */}
        {activeTab === 'images' && (
          <div className="space-y-4 text-xs">
            <div>
              <h2 className={`text-sm font-semibold ${textPrimary}`}>Brand Imagery & Logo</h2>
              <p className={`text-xs leading-relaxed ${textSecondary}`}>
                Upload official company logo or insert graphic asset overlays.
              </p>
            </div>

            {/* FEATURE 1: Brand Logo Uploader in Images tab */}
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

            {/* Insert Custom Image Layer to Canvas */}
            <button
              type="button"
              onClick={() => {
                if (!onAddCanvasElement) return;
                onAddCanvasElement({
                  id: generateStableId('image'),
                  type: 'image',
                  name: 'Custom Image Layer',
                  x: 100,
                  y: 180,
                  width: 140,
                  height: 140,
                  rotation: 0,
                  zIndex: 8,
                  opacity: 1,
                  isLocked: false,
                  isVisible: true,
                  imageUrl: properties.logoUrl || '',
                  objectFit: 'contain',
                  borderRadius: 8,
                });
              }}
              className={`w-full py-2 px-3 rounded-lg border text-xs font-semibold transition-colors flex items-center justify-center gap-2 ${
 isDark ? 'bg-surface hover:bg-ink border-line-strong text-main' : 'bg-surface-2 hover:bg-surface-3 border-line text-main'
              }`}
            >
              <ImageIcon size={14} className="text-accent" />
              <span>Insert Image Layer to Canvas</span>
            </button>
          </div>
        )}

        {/* ── TAB 5: ELEMENTS & FUNCTIONAL BLOCKS ── */}
        {activeTab === 'elements' && (
          <div className="space-y-4 text-xs">
            <div>
              <h2 className={`text-sm font-semibold ${textPrimary}`}>Modular Invoice Elements</h2>
              <p className={`text-xs leading-relaxed ${textSecondary}`}>
                Configure brand logo, structured data components, and bank remittance.
              </p>
            </div>

            {/* FEATURE 1: Brand Logo in Elements Panel */}
            <div className="space-y-2">
              <span className={`text-xs font-medium block ${textPrimary}`}>
                Brand Logo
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
            </div>

            <div className="space-y-2 pt-2 border-t border-line-strong/40">
              <span className={`text-xs font-medium block ${textPrimary}`}>
                Display Controls
              </span>

              <label className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${innerCardBg} hover:border-accent`}>
                <div>
                  <span className={`font-semibold block ${textPrimary}`}>GST Tax Breakdown</span>
                  <span className={`text-2xs block ${textMuted}`}>Display CGST and SGST line item split</span>
                </div>
                <input
                  type="checkbox"
                  checked={properties.showGstBreakdown}
                  onChange={(e) => onUpdateProperties({ showGstBreakdown: e.target.checked })}
                  className="rounded text-accent focus:ring-0"
                />
              </label>

              <label className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${innerCardBg} hover:border-accent`}>
                <div>
                  <span className={`font-semibold block ${textPrimary}`}>Bank Remittance Details</span>
                  <span className={`text-2xs block ${textMuted}`}>Include bank account, IFSC, and UPI ID</span>
                </div>
                <input
                  type="checkbox"
                  checked={properties.showBankDetails}
                  onChange={(e) => onUpdateProperties({ showBankDetails: e.target.checked })}
                  className="rounded text-accent focus:ring-0"
                />
              </label>

              <label className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${innerCardBg} hover:border-accent`}>
                <div>
                  <span className={`font-semibold block ${textPrimary}`}>Authorized Signature Line</span>
                  <span className={`text-2xs block ${textMuted}`}>Printable signing rule on document base</span>
                </div>
                <input
                  type="checkbox"
                  checked={properties.showSignatureBlock}
                  onChange={(e) => onUpdateProperties({ showSignatureBlock: e.target.checked })}
                  className="rounded text-accent focus:ring-0"
                />
              </label>

              <label className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${innerCardBg} hover:border-accent`}>
                <div>
                  <span className={`font-semibold block ${textPrimary}`}>Notes & Payment Terms</span>
                  <span className={`text-2xs block ${textMuted}`}>Payment policies and client gratitude notice</span>
                </div>
                <input
                  type="checkbox"
                  checked={properties.showNotesTerms}
                  onChange={(e) => onUpdateProperties({ showNotesTerms: e.target.checked })}
                  className="rounded text-accent focus:ring-0"
                />
              </label>
            </div>

            {/* Bank Credentials Sub-Form if Bank Block is enabled */}
            {properties.showBankDetails && (
              <div className={`space-y-3 pt-3 border-t ${subtleBorder}`}>
                <span className={`text-xs font-medium block ${textPrimary}`}>
                  Remittance Settings
                </span>

                <div className="space-y-1">
                  <label htmlFor="invoicestudioleftpanel-bank-name" className={`text-xs font-medium block ${textMuted}`}>
                    Bank Name
                  </label>
                  <input id="invoicestudioleftpanel-bank-name"
                    type="text"
                    value={properties.bankName}
                    onChange={(e) => onUpdateProperties({ bankName: e.target.value })}
                    placeholder="e.g. State Bank of India, ICICI Bank"
                    className={`w-full rounded-lg px-2.5 py-1.5 text-xs border focus:outline-none ${inputBg}`}
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="invoicestudioleftpanel-account-number" className={`text-xs font-medium block ${textMuted}`}>
                    Account Number
                  </label>
                  <input id="invoicestudioleftpanel-account-number"
                    type="text"
                    value={properties.accountNumber}
                    onChange={(e) => onUpdateProperties({ accountNumber: e.target.value })}
                    placeholder="e.g. 98120019283100"
                    className={`w-full rounded-lg px-2.5 py-1.5 text-xs tabular-nums border focus:outline-none ${inputBg}`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label htmlFor="invoicestudioleftpanel-ifsc-code" className={`text-xs font-medium block ${textMuted}`}>
                      IFSC Code
                    </label>
                    <input id="invoicestudioleftpanel-ifsc-code"
                      type="text"
                      value={properties.ifscCode}
                      onChange={(e) => onUpdateProperties({ ifscCode: e.target.value })}
                      placeholder="SBIN0001234"
                      className={`w-full rounded-lg px-2 py-1.5 text-xs uppercase border focus:outline-none ${inputBg}`}
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="invoicestudioleftpanel-upi-id" className={`text-xs font-medium block ${textMuted}`}>
                      UPI ID
                    </label>
                    <input id="invoicestudioleftpanel-upi-id"
                      type="text"
                      value={properties.upiId}
                      onChange={(e) => onUpdateProperties({ upiId: e.target.value })}
                      placeholder="business@upi"
                      className={`w-full rounded-lg px-2.5 py-1.5 text-xs tabular-nums border focus:outline-none ${inputBg}`}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
