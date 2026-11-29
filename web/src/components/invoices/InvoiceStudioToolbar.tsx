import {
  Download,
  Image as ImageIcon,
  CheckCircle2,
  ZoomIn,
  ZoomOut,
  Undo2,
  Redo2,
  Eye,
  Edit3,
  Save,
  ArrowLeft,
  Maximize2,
  Sun,
  Moon
} from 'lucide-react';

interface InvoiceStudioToolbarProps {
  invoiceNumber: string;
  onInvoiceNumberChange: (val: string) => void;
  saveStatus: 'saved' | 'saving' | 'dirty' | 'conflict';
  zoom: number;
  onZoomChange: (newZoom: number) => void;
  onFitToPage: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  previewMode: boolean;
  onTogglePreviewMode: () => void;
  onDownloadPDF: () => void;
  onDownloadPNG: () => void;
  onSaveInvoice: () => void;
  onCancel: () => void;
  isSaving: boolean;
  isExistingInvoice?: boolean;
  isDark?: boolean;
  onToggleTheme?: () => void;
}

export function InvoiceStudioToolbar({
  invoiceNumber,
  onInvoiceNumberChange,
  saveStatus,
  zoom,
  onZoomChange,
  onFitToPage,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  previewMode,
  onTogglePreviewMode,
  onDownloadPDF,
  onDownloadPNG,
  onSaveInvoice,
  onCancel,
  isSaving,
  isExistingInvoice = false,
  isDark = true,
  onToggleTheme,
}: InvoiceStudioToolbarProps) {
  return (
    <header className={`h-14 border-b px-4 flex items-center justify-between gap-3 select-none z-20 transition-colors overflow-x-auto [&>*]:shrink-0 ${
 isDark
        ? 'border-line-strong bg-bg text-main'
        : 'border-line bg-white text-main shadow-xs'
    }`}>
      {/* Left: Back & Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onCancel}
          className={`p-1.5 rounded-lg transition-colors ${
 isDark
              ? 'hover:bg-ink text-muted hover:text-main'
              : 'hover:bg-surface-2 text-muted hover:text-main'
          }`}
          title="Return to Invoices List"
        >
          <ArrowLeft size={16} />
        </button>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={invoiceNumber}
            onChange={(e) => onInvoiceNumberChange(e.target.value)}
            className={`border rounded px-2 py-0.5 text-xs font-mono font-semibold focus:outline-none transition-all w-36 sm:w-44 ${
 isDark
                ? 'bg-surface border-line-strong text-main focus:border-accent'
                : 'bg-surface-2 border-line-strong text-main focus:border-accent'
            }`}
            title="Click to customize invoice number"
          />
          <div className={`hidden sm:flex items-center gap-1.5 text-2xs font-mono pl-2 border-l ${
 isDark ? 'border-line-strong text-muted' : 'border-line text-muted'
          }`}>
            {saveStatus === 'saved' ? (
              <span className="flex items-center gap-1 text-success font-medium">
                <CheckCircle2 size={12} /> Synced
              </span>
            ) : saveStatus === 'saving' ? (
              <span className="text-warning animate-pulse font-medium">Saving...</span>
            ) : saveStatus === 'conflict' ? (
              <span className="text-danger font-semibold">Conflict</span>
            ) : (
              <span className={isDark ? 'text-faint' : 'text-muted'}>Unsaved edits</span>
            )}
          </div>
        </div>
      </div>

      {/* Middle: Undo, Redo, Zoom, Preview & Theme Toggle */}
      <div className="flex items-center gap-2">
        <div className={`flex items-center gap-1 px-1.5 py-1 rounded-lg border text-xs ${
 isDark ? 'bg-surface border-line-strong text-muted' : 'bg-surface-2 border-line text-muted'
        }`}>
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className={`p-1 disabled:opacity-25 transition-colors ${
 isDark ? 'hover:text-main' : 'hover:text-main'
            }`}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 size={13} />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            className={`p-1 disabled:opacity-25 transition-colors ${
 isDark ? 'hover:text-main' : 'hover:text-main'
            }`}
            title="Redo (Ctrl+Y)"
          >
            <Redo2 size={13} />
          </button>
        </div>

        {/* Zoom Controls + Fit to Page */}
        <div className={`flex items-center gap-1 border rounded-lg px-2 py-1 text-xs font-mono ${
 isDark ? 'bg-surface border-line-strong' : 'bg-surface-2 border-line'
        }`}>
          <button
            onClick={() => onZoomChange(Math.max(40, zoom - 15))}
            className={`p-0.5 ${isDark ? 'text-muted hover:text-main' : 'text-muted hover:text-main'}`}
            title="Zoom out"
          >
            <ZoomOut size={13} />
          </button>
          <span className={`text-2xs w-9 text-center font-semibold ${
 isDark ? 'text-main' : 'text-main'
          }`}>{zoom}%</span>
          <button
            onClick={() => onZoomChange(Math.min(160, zoom + 15))}
            className={`p-0.5 ${isDark ? 'text-muted hover:text-main' : 'text-muted hover:text-main'}`}
            title="Zoom in"
          >
            <ZoomIn size={13} />
          </button>
          <button
            onClick={onFitToPage}
            className={`p-0.5 border-l pl-1.5 ml-0.5 hover:text-accent ${
 isDark ? 'text-muted border-line-strong' : 'text-muted border-line'
            }`}
            title="Fit to Page Width"
          >
            <Maximize2 size={12} />
          </button>
        </div>

        {/* Dynamic Light/Dark Theme Switcher */}
        {onToggleTheme && (
          <button
            type="button"
            onClick={onToggleTheme}
            className={`p-1.5 rounded-lg border transition-colors flex items-center justify-center ${
 isDark
                ? 'bg-surface border-line-strong text-muted hover:text-main'
                : 'bg-surface-2 border-line text-muted hover:text-main'
            }`}
            title={isDark ? 'Switch to Dynamic Light Workspace' : 'Switch to Dynamic Dark Workspace'}
          >
            {isDark ? <Sun size={14} className="text-warning" /> : <Moon size={14} className="text-main" />}
          </button>
        )}

        {/* Preview Mode Switcher */}
        <button
          onClick={onTogglePreviewMode}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
 previewMode
              ? 'bg-accent/15 border-accent/50 text-accent'
              : isDark
              ? 'bg-surface border-line-strong text-muted hover:text-main'
              : 'bg-surface-2 border-line text-muted hover:text-main'
          }`}
          title={previewMode ? 'Return to Editor Layout' : 'Inspect Canvas Full Preview'}
        >
          {previewMode ? <Edit3 size={13} /> : <Eye size={13} />}
          <span className="hidden sm:inline">{previewMode ? 'Editor View' : 'Preview'}</span>
        </button>
      </div>

      {/* Right: Export & Save Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={onDownloadPNG}
          className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
 isDark
              ? 'bg-surface hover:bg-ink border-line-strong text-main'
              : 'bg-surface-2 hover:bg-surface-3 border-line text-main'
          }`}
          title="Download PNG Snapshot"
        >
          <ImageIcon size={13} />
          <span>PNG</span>
        </button>

        <button
          onClick={onDownloadPDF}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
 isDark
              ? 'bg-surface hover:bg-ink border-line-strong text-main'
              : 'bg-surface-2 hover:bg-surface-3 border-line text-main'
          }`}
          title="Export high-resolution PDF"
        >
          <Download size={13} />
          <span className="hidden sm:inline">Export PDF</span>
        </button>

        <button
          onClick={onSaveInvoice}
          disabled={isSaving}
          className="btn btn-primary btn-sm"
        >
          <Save size={13} />
          <span>
            {isSaving
              ? 'Saving...'
              : isExistingInvoice
              ? 'Save Changes'
              : 'Issue Invoice'}
          </span>
        </button>
      </div>
    </header>
  );
}
