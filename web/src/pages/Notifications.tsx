import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bell,
  Calendar,
  CheckSquare,
  FileText,
  MessageSquare,
  Info,
  Check,
  Trash2,
  Search,
  ExternalLink,
  RefreshCw,
  Clock,
  Briefcase,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { toast } from '../components/ui/Toast';
import { fmtDate } from '../lib/dates';

export interface NotificationRecord {
  id: string;
  user_id: string;
  title: string;
  message?: string;
  body?: string;
  type?: string;
  is_read: boolean;
  created_at: string;
  action_url?: string;
  entity_type?: string;
  entity_id?: string;
  delivery_status?: string;
}

type FilterCategory = 'all' | 'unread' | 'task' | 'meeting' | 'invoice' | 'chat';

const PAGE_SIZE = 12;

export default function Notifications() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<FilterCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Fetch notifications from Supabase
  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNotifications(data || []);
    } catch (err: any) {
      console.error('[Notifications] Fetch error:', err);
      toast.error('Failed to load notifications: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchNotifications();

    if (!user) return;
    // Realtime subscription
    const channel = supabase
      .channel(`notifications-center-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
        () => {
          fetchNotifications();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchNotifications]);

  // Derived counts
  const unreadCount = useMemo(() => {
    return notifications.filter((n) => !n.is_read).length;
  }, [notifications]);

  // Filter & Search
  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      const type = (item.type || '').toLowerCase();
      const entity = (item.entity_type || '').toLowerCase();

      // Category filter
      if (activeCategory === 'unread' && item.is_read) return false;
      if (activeCategory === 'task' && !type.includes('task') && !entity.includes('task') && !type.includes('project')) return false;
      if (activeCategory === 'meeting' && !type.includes('meeting') && !entity.includes('meeting')) return false;
      if (activeCategory === 'invoice' && !type.includes('invoice') && !type.includes('finance') && !type.includes('payment') && !entity.includes('invoice')) return false;
      if (activeCategory === 'chat' && !type.includes('chat') && !entity.includes('chat')) return false;

      // Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const titleMatch = (item.title || '').toLowerCase().includes(q);
        const bodyMatch = (item.message || item.body || '').toLowerCase().includes(q);
        if (!titleMatch && !bodyMatch) return false;
      }

      return true;
    });
  }, [notifications, activeCategory, searchQuery]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredNotifications.length / PAGE_SIZE));
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredNotifications.slice(start, start + PAGE_SIZE);
  }, [filteredNotifications, currentPage]);

  // Reset page when filter changes
  useEffect(() => {
    setCurrentPage(1);
    setSelectedIds(new Set());
  }, [activeCategory, searchQuery]);

  // Action: Mark single as read/unread
  const toggleReadStatus = async (item: NotificationRecord, e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      const nextStatus = !item.is_read;
      await supabase
        .from('notifications')
        .update({ is_read: nextStatus })
        .eq('id', item.id);

      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, is_read: nextStatus } : n))
      );
    } catch (err: any) {
      toast.error('Could not update notification: ' + err.message);
    }
  };

  // Action: Mark all as read
  const markAllAsRead = async () => {
    if (!user || unreadCount === 0) return;
    try {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('is_read', false);

      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      toast.success('All notifications marked as read.');
    } catch (err: any) {
      toast.error('Failed to mark all as read: ' + err.message);
    }
  };

  // Action: Delete single
  const deleteNotification = async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      await supabase.from('notifications').delete().eq('id', id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      toast.success('Notification removed.');
    } catch (err: any) {
      toast.error('Failed to delete notification: ' + err.message);
    }
  };

  // Action: Batch Delete Selected
  const deleteSelected = async () => {
    if (selectedIds.size === 0) return;
    try {
      const ids = Array.from(selectedIds);
      await supabase.from('notifications').delete().in('id', ids);
      setNotifications((prev) => prev.filter((n) => !selectedIds.has(n.id)));
      setSelectedIds(new Set());
      toast.success(`Removed ${ids.length} notification(s).`);
    } catch (err: any) {
      toast.error('Failed to delete notifications: ' + err.message);
    }
  };

  // Action: Select All on page
  const toggleSelectAll = () => {
    if (selectedIds.size === paginatedItems.length && paginatedItems.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(paginatedItems.map((n) => n.id)));
    }
  };

  // Click & Navigate
  const handleItemClick = (item: NotificationRecord) => {
    if (!item.is_read) {
      toggleReadStatus(item);
    }

    if (item.action_url && item.action_url.startsWith('/')) {
      navigate(item.action_url);
      return;
    }

    const type = (item.type || '').toLowerCase();
    if (type.includes('meeting')) {
      navigate('/meetings');
    } else if (type.includes('task')) {
      navigate('/tasks');
    } else if (type.includes('invoice') || type.includes('payment')) {
      navigate('/invoices');
    } else if (type.includes('chat')) {
      navigate('/chat');
    } else if (type.includes('project')) {
      navigate('/projects');
    } else {
      navigate('/dashboard');
    }
  };

  // Formatting helper
  const formatRelativeTime = (timestamp: string) => {
    const diffMs = Date.now() - new Date(timestamp).getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHrs = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHrs / 24);

    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHrs < 24) return `${diffHrs}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return fmtDate(timestamp, [], { month: 'short', day: 'numeric' });
  };

  // Icon mapping
  const getCategoryIcon = (item: NotificationRecord) => {
    const type = (item.type || '').toLowerCase();
    const entity = (item.entity_type || '').toLowerCase();

    if (type.includes('meeting') || entity.includes('meeting')) {
      return { icon: <Calendar size={16} className="text-accent" />, bg: 'bg-accent/10 border-accent/20' };
    }
    if (type.includes('task') || entity.includes('task')) {
      return { icon: <CheckSquare size={16} className="text-info" />, bg: 'bg-info/10 border-info/20' };
    }
    if (type.includes('invoice') || type.includes('payment') || entity.includes('invoice')) {
      return { icon: <FileText size={16} className="text-success" />, bg: 'bg-success/10 border-success/20' };
    }
    if (type.includes('chat') || entity.includes('chat')) {
      return { icon: <MessageSquare size={16} className="text-ledger" />, bg: 'bg-ledger/10 border-ledger/20' };
    }
    if (type.includes('project') || entity.includes('project')) {
      return { icon: <Briefcase size={16} className="text-info" />, bg: 'bg-info/10 border-info/20' };
    }
    return { icon: <Info size={16} className="text-muted" />, bg: 'bg-ink/40 border-line-strong/30' };
  };

  return (
    <div className="min-h-full max-w-5xl">
      {/* ── HEADER ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-semibold text-main tracking-tight">Notifications</h1>
            {unreadCount > 0 && (
              <span className="text-sm text-muted tabular-nums">
                {unreadCount} unread
              </span>
            )}
          </div>
          <p className="text-xs text-muted mt-1">
            Assignments, meeting invitations, invoices and messages, newest first.
          </p>
        </div>

        {/* Global Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={fetchNotifications}
            disabled={loading}
            className="px-3 py-1.5 rounded-lg bg-ink/[0.03] hover:bg-ink/[0.06] border border-divider text-xs font-medium text-muted hover:text-main transition-colors flex items-center gap-1.5"
            title="Refresh feed"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>

          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="px-3 py-1.5 rounded-lg bg-accent/10 hover:bg-accent/20 border border-accent/30 text-xs font-semibold text-accent transition-colors flex items-center gap-1.5"
            >
              <Check size={13} />
              <span>Mark all as read</span>
            </button>
          )}
        </div>
      </div>

      {/* ── CONTROLS & FILTER TABS ── */}
      <div className="bg-surface border border-line rounded-lg p-2.5 mb-4 flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Category Pills */}
        <div className="flex items-center gap-1 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
          {[
            { id: 'all', label: 'All', count: notifications.length },
            { id: 'unread', label: 'Unread', count: unreadCount },
            { id: 'task', label: 'Tasks & Projects' },
            { id: 'meeting', label: 'Meetings' },
            { id: 'invoice', label: 'Invoices & Billing' },
            { id: 'chat', label: 'Chat' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveCategory(tab.id as FilterCategory)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
 activeCategory === tab.id
                  ? 'bg-accent text-accent-fg shadow-md shadow-accent/20 font-semibold'
                  : 'text-muted hover:text-main hover:bg-ink/[0.04]'
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span
                  className={`text-2xs px-1.5 py-0.2 rounded-full font-mono ${
 activeCategory === tab.id ? 'bg-accent-fg/20 text-accent-fg' : 'bg-ink/[0.06] text-muted'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input aria-label="Search notifications"
            type="text"
            placeholder="Search notifications..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-ink/[0.03] border border-divider rounded-xl pl-9 pr-3 py-1.5 text-xs text-main placeholder-muted focus:outline-none focus:border-accent/50 transition-colors"
          />
        </div>
      </div>

      {/* ── BATCH SELECTION BAR (When items selected) ── */}
      {selectedIds.size > 0 && (
        <div className="bg-accent/10 border border-accent/25 rounded-xl px-4 py-2 mb-4 flex items-center justify-between text-xs animate- duration-150">
          <span className="font-semibold text-main">
            {selectedIds.size} notification{selectedIds.size > 1 ? 's' : ''} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleSelectAll}
              className="px-2.5 py-1 rounded bg-ink/[0.06] hover:bg-ink/[0.1] text-main border border-divider font-semibold transition-colors"
            >
              {selectedIds.size === paginatedItems.length && paginatedItems.length > 0 ? 'Deselect All' : 'Select All'}
            </button>
            <button
              onClick={deleteSelected}
              className="px-2.5 py-1 rounded bg-danger/20 text-danger border border-danger/30 hover:bg-danger/30 font-semibold flex items-center gap-1 transition-colors"
            >
              <Trash2 size={12} />
              <span>Delete Selected</span>
            </button>
          </div>
        </div>
      )}

      {/* ── NOTIFICATIONS LIST ── */}
      <div className="space-y-2">
        {loading && notifications.length === 0 ? (
          <div className="p-16 text-center text-muted">
            <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <span className="text-sm">Loading notifications…</span>
          </div>
        ) : paginatedItems.length === 0 ? (
          <div className="bg-surface border border-line rounded-lg p-12 text-center">
            <Bell size={36} className="mx-auto mb-3 text-muted opacity-40" />
            <h3 className="text-sm font-semibold text-main mb-1">No notifications found</h3>
            <p className="text-xs text-muted max-w-sm mx-auto">
              {searchQuery
                ? 'No notifications matched your search query. Try clearing the filter.'
                : activeCategory === 'unread'
                ? "You're all caught up! No unread notifications pending."
                : 'Activity and alerts will show up here as your team works.'}
            </p>
          </div>
        ) : (
          <ul role="list" className="bg-surface border border-line rounded-lg divide-y divide-line overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            {paginatedItems.map((item) => {
              const { icon, bg } = getCategoryIcon(item);
              const isSelected = selectedIds.has(item.id);

            return (
              <motion.li
                key={item.id}
                layout
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                onClick={() => handleItemClick(item)}
                className={`group relative px-4 py-3 transition-colors cursor-pointer flex items-start gap-3 ${
                  !item.is_read ? 'bg-brand-soft/45 hover:bg-brand-soft/70' : 'hover:bg-surface-2'
                } ${isSelected ? 'shadow-[inset_3px_0_0_rgb(var(--c-accent))]' : ''}`}
              >
                {/* Category Icon */}
                <div className={`p-1.5 rounded-md border shrink-0 mt-0.5 ${bg}`} aria-hidden>
                  {icon}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 pr-24">
                  <div className="flex items-center gap-2 mb-0.5">
                    <h4 className={`text-sm truncate ${!item.is_read ? 'font-semibold text-main' : 'font-medium text-main'}`}>
                      {item.title}
                    </h4>
                    {!item.is_read && (
                      <span className="w-2 h-2 rounded-full bg-accent shrink-0" aria-label="Unread" role="img" />
                    )}
                  </div>

                  {(item.message || item.body) && (
                    <p className="text-sm text-muted leading-snug line-clamp-2">
                      {item.message || item.body}
                    </p>
                  )}

                  <div className="flex items-center gap-2.5 mt-1.5 text-xs text-muted tabular-nums">
                    <span className="flex items-center gap-1">
                      <Clock size={11} />
                      {formatRelativeTime(item.created_at)}
                    </span>
                    {item.entity_type && (
                      <span className="badge-neutral capitalize">
                        {String(item.entity_type).replace(/_/g, ' ')}
                      </span>
                    )}
                    {item.action_url && (
                      <span className="text-accent flex items-center gap-0.5 opacity-80 group-hover:opacity-100">
                        <span>Open</span>
                        <ExternalLink size={10} />
                      </span>
                    )}
                  </div>
                </div>

                {/* Hover Actions */}
                <div className="absolute right-2 top-2.5 flex items-center gap-0.5">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedIds((prev) => {
                        const next = new Set(prev);
                        if (next.has(item.id)) next.delete(item.id);
                        else next.add(item.id);
                        return next;
                      });
                    }}
                    className="p-1.5 rounded-lg text-muted hover:text-main hover:bg-ink/[0.06] transition-colors"
                    title={isSelected ? 'Deselect' : 'Select'}
                    aria-label={isSelected ? 'Deselect notification' : 'Select notification'}
                    aria-pressed={isSelected}
                  >
                    <span className={`w-3.5 h-3.5 rounded border flex items-center justify-center transition-colors ${isSelected ? 'bg-accent border-accent text-accent-fg' : 'border-divider'}`}>
                      {isSelected && <Check size={10} />}
                    </span>
                  </button>

                  <button
                    onClick={(e) => toggleReadStatus(item, e)}
                    className="p-1.5 rounded-lg text-muted hover:text-main hover:bg-ink/[0.06] transition-colors"
                    title={item.is_read ? 'Mark as unread' : 'Mark as read'}
                    aria-label={item.is_read ? 'Mark as unread' : 'Mark as read'}
                  >
                    <Check size={14} className={item.is_read ? 'text-muted' : 'text-accent'} />
                  </button>

                  <button
                    onClick={(e) => deleteNotification(item.id, e)}
                    className="p-1.5 rounded-lg text-muted hover:text-danger hover:bg-danger/10 transition-colors"
                    title="Delete"
                    aria-label="Delete notification"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </motion.li>
            );
          })}
          </AnimatePresence>
          </ul>
        )}
      </div>

      {/* ── PAGINATION CONTROLS ── */}
      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-between border-t border-divider pt-4 text-xs text-muted">
          <span>
            Showing {(currentPage - 1) * PAGE_SIZE + 1} &ndash;{' '}
            {Math.min(currentPage * PAGE_SIZE, filteredNotifications.length)} of {filteredNotifications.length}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 rounded-lg bg-card-bg border border-divider hover:bg-ink/[0.04] disabled:opacity-40 disabled:pointer-events-none text-main transition-colors"
            >
              Previous
            </button>
            <span className="px-2 tabular-nums text-xs">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 rounded-lg bg-card-bg border border-divider hover:bg-ink/[0.04] disabled:opacity-40 disabled:pointer-events-none text-main transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
