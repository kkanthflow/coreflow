import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useAnimate, useReducedMotion } from 'motion/react';
import FoxAvatar from './fox/FoxAvatar';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import {
  Bell, Calendar,
  CheckSquare, FileText, MessageSquare, Info
} from 'lucide-react';
import { fmtDate } from '../lib/dates';

/** "just now", "5 min ago", "3 h ago", "yesterday", then a date. */
function timeAgo(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`;
  if (diff < 172800) return 'yesterday';
  return fmtDate(iso, [], { month: 'short', day: 'numeric' });
}

interface NotificationItem {
  id: string;
  title: string;
  message?: string;
  body?: string;
  type?: string;
  is_read: boolean;
  created_at: string;
  action_url?: string;
  entity_type?: string;
  entity_id?: string;
  data?: any;
}

export default function NotificationDropdown() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const reduce = useReducedMotion();
  const [bellScope, animateBell] = useAnimate();
  const prevUnread = useRef(0);
  const fetchedOnce = useRef(false);
  const loaded = useRef(false);
  // A short ring of the bell when a new unread notification arrives (not on first load).
  useEffect(() => {
    if (fetchedOnce.current && !loaded.current) {
      loaded.current = true;
    } else if (loaded.current && unreadCount > prevUnread.current && !reduce && bellScope.current) {
      animateBell(bellScope.current, { rotate: [0, -14, 11, -7, 4, 0] }, { duration: 0.6, ease: 'easeOut' });
    }
    prevUnread.current = unreadCount;
  }, [unreadCount, notifications, reduce, animateBell, bellScope]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      const list = data || [];
      setNotifications(list);
      setUnreadCount(list.filter((n: any) => !n.is_read).length);
      fetchedOnce.current = true;
    } catch (e) {
      console.error('Failed to fetch notifications:', e);
    }
  };

  useEffect(() => {
    fetchNotifications();

    if (!user) return;
    const channel = supabase
      .channel(`user-notifications-${user.id}`)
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
  }, [user]);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const markAsRead = async (id: string) => {
    try {
      await supabase.from('notifications').update({ is_read: true }).eq('id', id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (e) {
      console.error('Failed to mark read:', e);
    }
  };

  const markAllAsRead = async () => {
    if (!user) return;
    try {
      await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false);
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (e) {
      console.error('Failed to mark all read:', e);
    }
  };

  const handleNotificationClick = (n: NotificationItem) => {
    markAsRead(n.id);
    setIsOpen(false);

    if (n.action_url && n.action_url.startsWith('/')) {
      navigate(n.action_url);
      return;
    }

    if (n.type?.includes('meeting') || n.data?.meeting_id) {
      navigate(`/meetings/${n.data?.meeting_id || ''}`);
    } else if (n.type?.includes('task') || n.data?.task_id) {
      navigate('/tasks');
    } else if (n.type?.includes('invoice') || n.data?.invoice_id) {
      navigate(`/invoices/${n.data?.invoice_id || ''}`);
    } else if (n.type?.includes('chat') || n.data?.channel_id) {
      navigate(`/chat/${n.data?.channel_id || ''}`);
    } else {
      navigate('/dashboard');
    }
  };

  const getIcon = (type?: string) => {
    const cls = 'text-muted';
    if (type?.includes('meeting')) return <Calendar size={14} className={cls} />;
    if (type?.includes('task')) return <CheckSquare size={14} className={cls} />;
    if (type?.includes('invoice')) return <FileText size={14} className={cls} />;
    if (type?.includes('chat')) return <MessageSquare size={14} className={cls} />;
    return <Info size={14} className={cls} />;
  };

  return (
    <div
      className="relative"
      ref={dropdownRef}
      onKeyDown={(e) => { if (e.key === 'Escape' && isOpen) { e.stopPropagation(); setIsOpen(false); } }}
    >
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) fetchNotifications();
        }}
        className="btn btn-ghost btn-icon relative"
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <span ref={bellScope} className="inline-flex" style={{ transformOrigin: '50% 10%' }}>
          <Bell size={16} strokeWidth={1.75} />
        </span>
        {unreadCount > 0 && (
          <motion.span
            key={unreadCount}
            initial={reduce ? false : { scale: 0.4 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 18 }}
            aria-hidden
            className="absolute top-1 right-1 min-w-[16px] h-4 px-1 bg-accent text-accent-fg text-[10px] font-semibold tabular-nums leading-none rounded-full flex items-center justify-center ring-2 ring-surface pointer-events-none"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </motion.span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12, ease: 'easeOut' }}
            className="absolute right-0 mt-2 w-[min(24rem,calc(100vw-1.5rem))] bg-elevated border border-line rounded-xl shadow-lg overflow-hidden z-50 flex flex-col"
            role="region"
            aria-label="Recent notifications"
          >
            <div className="flex items-center justify-between px-4 h-11 border-b border-line">
              <span className="text-sm font-semibold text-main">
                Notifications
                {unreadCount > 0 && <span className="ml-1.5 text-muted font-normal">{unreadCount} unread</span>}
              </span>
              {unreadCount > 0 && (
                <button type="button" onClick={markAllAsRead} className="text-xs font-medium text-muted hover:text-main">
                  Mark all as read
                </button>
              )}
            </div>

            <div className="max-h-[min(60vh,360px)] overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="px-6 py-10 text-center">
                  <FoxAvatar size={44} className="mx-auto mb-3" />
                  <p className="text-sm font-medium text-main">You’re all caught up</p>
                  <p className="text-xs text-muted mt-0.5">New activity on your projects, tasks and invoices shows up here.</p>
                </div>
              ) : (
                <div>
                  {([['New', notifications.filter((n) => !n.is_read)], ['Earlier', notifications.filter((n) => n.is_read)]] as const).map(([label, group]) =>
                    group.length === 0 ? null : (
                      <section key={label} aria-label={label}>
                        <h3 className="sticky top-0 z-[1] px-4 py-1.5 text-2xs font-medium text-faint bg-surface/95 border-b border-line">{label}</h3>
                        <ul className="divide-y divide-line">
                          {group.map((item, i) => (
                            <motion.li
                              key={item.id}
                              layout={!reduce}
                              initial={reduce ? false : { opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.22, delay: Math.min(i, 6) * 0.035 }}
                            >
                              <button
                                type="button"
                                onClick={() => handleNotificationClick(item)}
                                className="group w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-surface-2 transition-colors"
                              >
                                <span className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 transition-colors ${!item.is_read ? 'bg-accent/10' : 'bg-surface-2'}`}>
                                  {getIcon(item.type)}
                                </span>
                                <span className="flex-1 min-w-0">
                                  <span className="flex items-baseline justify-between gap-2">
                                    <span className={`text-sm truncate ${!item.is_read ? 'font-semibold text-main' : 'text-muted'}`}>{item.title}</span>
                                    <span className="text-2xs text-muted shrink-0 tabular-nums">{timeAgo(item.created_at)}</span>
                                  </span>
                                  {(item.message || item.body) && (
                                    <span className="block text-xs text-muted line-clamp-2 mt-0.5">{item.message || item.body}</span>
                                  )}
                                </span>
                                {!item.is_read && <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0 mt-2" aria-label="Unread" />}
                              </button>
                            </motion.li>
                          ))}
                        </ul>
                      </section>
                    )
                  )}
                </div>
              )}
            </div>

            <div className="border-t border-line">
              <button
                type="button"
                onClick={() => { setIsOpen(false); navigate('/notifications'); }}
                className="w-full h-10 text-sm font-medium text-main hover:bg-surface-2 transition-colors"
              >
                View all notifications
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
