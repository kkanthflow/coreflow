import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { hasPermission } from '../lib/permissions';
import {
  Video, Key, Play,
  Plus, RefreshCw, ChevronRight
} from 'lucide-react';
import {
  PageHeader, MetricStrip, EmptyState, SkeletonRow, type MetricItem
} from '../components/ui/ObsidianPrimitives';
import { fmtDate, fmtTime } from '../lib/dates';

function formatTime(dateStr: string) {
  return fmtTime(dateStr, [], { hour: '2-digit', minute: '2-digit' });
}
function formatDate(dateStr: string) {
  return fmtDate(dateStr, undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

function getDurationMinutes(m: any) {
  if (m.duration_minutes) return m.duration_minutes;
  if (m.start_time && m.end_time) {
    const diff = Math.round((new Date(m.end_time).getTime() - new Date(m.start_time).getTime()) / 60000);
    return diff > 0 ? diff : 30;
  }
  return 30;
}

export default function Meetings() {
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const canSchedule = hasPermission(role, 'schedule_meetings');

  const [meetings, setMeetings] = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const [meetingCode, setMeetingCode] = useState('');
  const [filter, setFilter] = useState<'upcoming' | 'past'>('upcoming');

  const fetchMeetings = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('meetings')
        .select(`
          id, title, description, start_time, end_time, status,
          host:host_id (full_name, email),
          participants:meeting_participants(user_id)
        `)
        .order('start_time', { ascending: false });

      if (error) throw error;
      setMeetings(data || []);
    } catch (e) {
      console.error('Meetings fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchMeetings(); }, [fetchMeetings]);

  // Realtime subscription for meetings and schedule changes
  useEffect(() => {
    if (!user) return;
    const sub = supabase
      .channel(`meetings:sync:${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'meetings' }, fetchMeetings)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'meeting_participants' }, fetchMeetings)
      .subscribe();

    return () => { supabase.removeChannel(sub); };
  }, [user, fetchMeetings]);

  const now = new Date();
  const upcomingMeetings = meetings.filter(m =>
    m.status === 'active' ||
    (m.status === 'scheduled' && new Date(m.start_time).getTime() + getDurationMinutes(m) * 60000 > now.getTime())
  ).sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());

  const pastMeetings = meetings.filter(m =>
    m.status === 'completed' || m.status === 'cancelled' ||
    (m.status === 'scheduled' && new Date(m.start_time).getTime() + getDurationMinutes(m) * 60000 <= now.getTime())
  );

  const displayed = filter === 'upcoming' ? upcomingMeetings : pastMeetings;
  const nextMeeting = upcomingMeetings[0];

  const handleJoinWithCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!meetingCode.trim()) return;
    const cleanId = meetingCode.trim().replace(/^https?:\/\/.*?\/meetings\//, '');
    navigate(`/meetings/${cleanId}`);
  };

  const metrics: MetricItem[] = useMemo(() => [
    { label: 'Upcoming', value: upcomingMeetings.length, isOrange: upcomingMeetings.length > 0 },
    { label: 'Past', value: pastMeetings.length },
    { label: 'Today', value: upcomingMeetings.filter((m: any) => m.start_time && new Date(m.start_time).toDateString() === new Date().toDateString()).length },
  ], [upcomingMeetings, pastMeetings]);

  return (
    <div className="flex-1 space-y-6 pb-12 font-sans select-none text-muted">
      
      {/* ── Page Header Standard ── */}
      <PageHeader
        title="Meetings"
        description="Schedule video meetings, start one instantly, and join from here."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <form onSubmit={handleJoinWithCode} className="flex items-center gap-1.5">
              <div className="relative">
                <Key size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                <input aria-label="Enter meeting room code"
                  type="text"
                  placeholder="Enter meeting room code..."
                  value={meetingCode}
                  onChange={e => setMeetingCode(e.target.value)}
                  className="w-48 pl-7 pr-3 py-1.5 bg-card-bg border border-divider focus:border-accent/50 rounded text-xs text-main placeholder-muted focus:outline-none tabular-nums transition-colors"
                />
              </div>
              <button
                type="submit"
                disabled={!meetingCode.trim()}
                className="px-2.5 py-1.5 bg-hover hover:bg-hover disabled:opacity-40 text-main text-xs font-semibold rounded border border-divider transition-colors"
              >
                Join
              </button>
            </form>

            <button
              onClick={fetchMeetings}
              className="p-2 rounded bg-hover hover:bg-hover text-muted hover:text-main border border-divider transition-colors"
              title="Sync schedule"
            >
              <RefreshCw size={13} />
            </button>

            {canSchedule && (
              <button
                onClick={() => navigate('/meetings/new')}
                className="btn btn-primary btn-sm"
              >
                <Plus size={14} />
                <span>Schedule meeting</span>
              </button>
            )}
          </div>
        }
      />

      {/* ── Continuous Telemetry Strip ── */}
      <MetricStrip metrics={metrics} />

      {/* ── 2-Column Content Grid ── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* Left Column: Chronological Meeting Stream (8 cols) */}
        <div className="xl:col-span-8 space-y-5">
          
          {/* Active / Next Prominent Meeting Banner */}
          {filter === 'upcoming' && nextMeeting && (
            <div className="bg-card-bg border border-accent/30 rounded-lg p-4 relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <span className="text-2xs font-medium text-accent flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                  Next meeting
                </span>
                <span className="text-xs tabular-nums text-muted">
                  {formatDate(nextMeeting.start_time)} · {formatTime(nextMeeting.start_time)}
                </span>
              </div>

              <h2 className="text-base font-semibold text-main mb-1">{nextMeeting.title || 'Team Conference'}</h2>
              {nextMeeting.description && (
                <p className="text-xs text-muted mb-3 line-clamp-1">{nextMeeting.description}</p>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-divider mt-2">
                <div className="flex items-center gap-3 text-2xs text-muted tabular-nums">
                  <span>Duration: {getDurationMinutes(nextMeeting)} mins</span>
                  <span>Host: {nextMeeting.host?.full_name?.split(' ')[0] || 'Team'}</span>
                </div>

                <Link
                  to={`/meetings/${nextMeeting.id}`}
                  className="btn btn-primary btn-sm"
                >
                  <Play size={12} fill="currentColor" />
                  <span>Join</span>
                </Link>
              </div>
            </div>
          )}

          {/* Schedule Navigation Tabs */}
          <div className="flex items-center justify-between">
            <div className="flex bg-card-bg border border-divider rounded p-0.5">
              <button
                onClick={() => setFilter('upcoming')}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
 filter === 'upcoming' ? 'bg-hover text-main font-semibold' : 'text-muted hover:text-main'
                }`}
              >
                Upcoming ({upcomingMeetings.length})
              </button>
              <button
                onClick={() => setFilter('past')}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
 filter === 'past' ? 'bg-hover text-main font-semibold' : 'text-muted hover:text-main'
                }`}
              >
                Past ({pastMeetings.length})
              </button>
            </div>
          </div>

          {/* Meeting List */}
          {loading ? (
            <SkeletonRow count={4} />
          ) : displayed.length === 0 ? (
            <EmptyState
              icon={Video}
              title={`No ${filter} conferences`}
              description="Schedule a team sync or client meeting to initialize WebRTC rooms."
              action={canSchedule && filter === 'upcoming' ? { label: "Schedule First Meeting", onClick: () => navigate('/meetings/new') } : undefined}
            />
          ) : (
            <div className="bg-card-bg border border-divider rounded-lg divide-y divide-ink/[0.03] overflow-hidden">
              {displayed.map((meeting, idx) => {
                const isLive = meeting.status === 'active';
                return (
                  <motion.div
                    key={meeting.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                    className="p-4 hover:bg-ink/[0.02] transition-colors flex items-center justify-between gap-4 group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-8 h-8 rounded border flex items-center justify-center shrink-0 ${
 isLive ? 'bg-success/10 border-success/20 text-success' : 'bg-accent/10 border-accent/20 text-accent'
                      }`}>
                        <Video size={15} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-xs font-semibold text-main group-hover:text-accent transition-colors truncate">
                            {meeting.title}
                          </span>
                          {isLive && (
                            <span className="text-2xs font-medium uppercase px-1.5 py-0.2 rounded bg-success/20 text-success border border-success/30">
                              Live
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-2xs tabular-nums text-muted">
                          <span>{formatDate(meeting.start_time)}</span>
                          <span>{formatTime(meeting.start_time)} ({getDurationMinutes(meeting)}m)</span>
                          {meeting.host && <span>Host: {meeting.host.full_name?.split(' ')[0]}</span>}
                        </div>
                      </div>
                    </div>

                    <Link
                      to={`/meetings/${meeting.id}`}
                      className={`btn btn-sm shrink-0 ${isLive ? 'btn-primary' : 'btn-secondary'}`}
                    >
                      <span>{isLive ? 'Join now' : 'Open'}</span>
                      <ChevronRight size={12} />
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Infrastructure & Ad-hoc Room (4 cols) */}
        <div className="xl:col-span-4 space-y-6">
          <div className="bg-card-bg border border-divider rounded-lg p-4">
            <span className="text-xs font-medium text-muted block mb-1">Instant meeting</span>
            <p className="text-xs text-muted mb-3">Launch an ad-hoc room immediately without calendar registration.</p>
            {canSchedule && (
              <button
                onClick={() => navigate('/meetings/new')}
                className="w-full py-2 bg-hover hover:bg-hover text-main text-xs font-semibold rounded border border-divider transition-colors flex items-center justify-center gap-2"
              >
                <Video size={13} className="text-accent" />
                <span>Start an instant meeting</span>
              </button>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
