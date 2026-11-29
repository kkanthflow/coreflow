import { useEffect, useState, useMemo } from 'react';
import { Participant, TrackPublication, Track, TrackEvent } from 'livekit-client';
import { VideoTrack, useLocalParticipant } from '@livekit/components-react';

interface ScreenShareViewProps {
  presenter: Participant;
  publication: TrackPublication;
}

export function ScreenShareView({ presenter, publication }: ScreenShareViewProps) {
  const { localParticipant } = useLocalParticipant();
  const isLocalPresenter = presenter.isLocal;

  // Track whether the remote track is subscribed and available
  const [isTrackReady, setIsTrackReady] = useState(() => !!publication.track);

  // Ensure remote subscribers explicitly request high priority for maximum sharpness
  // and listen for subscription events so we re-render when track becomes available
  useEffect(() => {
    if (!isLocalPresenter && publication) {
      const pubAny = publication as any;
      if (typeof pubAny.setPriority === 'function') {
        pubAny.setPriority('high');
      }
      if (typeof pubAny.setSubscribed === 'function') {
        pubAny.setSubscribed(true);
      }

      // Re-check track readiness when subscription events fire
      const handleSubscribed = () => setIsTrackReady(true);
      const handleUnsubscribed = () => setIsTrackReady(false);
      publication.on(TrackEvent.Subscribed, handleSubscribed);
      publication.on(TrackEvent.Unsubscribed, handleUnsubscribed);

      // Also check immediately in case it was already subscribed
      if (publication.track) setIsTrackReady(true);

      return () => {
        publication.off(TrackEvent.Subscribed, handleSubscribed);
        publication.off(TrackEvent.Unsubscribed, handleUnsubscribed);
      };
    }
  }, [isLocalPresenter, publication]);

  // ── Remote Presenter trackRef ─────────────────────────────────────────────────
  const trackRef = useMemo(
    () => ({
      participant: presenter,
      publication: publication,
      source: Track.Source.ScreenShare,
      track: publication.track ?? undefined,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [presenter, publication, isTrackReady]
  );

  // Presenter Elapsed Timer
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!isLocalPresenter) return;

    setElapsedSeconds(0);
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [isLocalPresenter]);

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60)
      .toString()
      .padStart(2, '0');
    const secs = (totalSeconds % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  const handleStopSharing = async () => {
    try {
      await localParticipant.setScreenShareEnabled(false);
    } catch (err) {
      console.error('Failed to stop screen sharing:', err);
    }
  };

  // ── 1. Local Presenter View (Google Meet style — No Infinite Mirror) ────────
  if (isLocalPresenter) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-card-bg border border-divider rounded-2xl p-8 relative overflow-hidden shadow-2xl">
        {/* Subtle background blur effect */}
        <div className="absolute inset-0 bg-gradient-to-b from-primary/10 via-transparent to-transparent pointer-events-none" />

        {/* Icon & Details */}
        <div className="relative z-10 flex flex-col items-center text-center max-w-md">
          <div className="w-20 h-20 rounded-3xl bg-primary/20 border border-primary/30 flex items-center justify-center mb-6 shadow-lg shadow-accent/10">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-accent" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="3" width="20" height="14" rx="2" />
              <line x1="8" y1="21" x2="16" y2="21" />
              <line x1="12" y1="17" x2="12" y2="21" />
            </svg>
          </div>

          <h2 className="text-2xl font-semibold text-main mb-2">You are presenting to everyone</h2>
          <p className="text-muted text-sm mb-6">
            Your screen is currently visible to all participants in 1080p @ 30 FPS.
          </p>

          {/* Details & Timer Pill */}
          <div className="flex items-center gap-3 bg-hover border border-divider rounded-full px-4 py-2 mb-8 shadow-inner">
            <span className="flex items-center gap-1.5 text-xs text-faint font-medium">
              <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
              1080p 30 FPS
            </span>
            <span className="text-main/20">•</span>
            <span className="text-xs tabular-nums font-semibold text-primary">
              {formatTimer(elapsedSeconds)}
            </span>
          </div>

          {/* Stop Presenting Button */}
          <button
            onClick={handleStopSharing}
            className="flex items-center gap-2.5 bg-danger hover:bg-danger/90 active:scale-95 text-surface font-semibold px-6 py-3 rounded-full transition-all shadow-lg shadow-danger/30 text-sm"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" />
            </svg>
            Stop Presenting
          </button>
        </div>
      </div>
    );
  }

  // ── 2. Remote Presenter View ─────────────────────────────────────────────────
  return (
    <div className="w-full h-full relative rounded-2xl overflow-hidden bg-black border border-divider shadow-2xl flex items-center justify-center">
      {isTrackReady ? (
        <VideoTrack
          trackRef={trackRef}
          className="w-full h-full object-contain"
        />
      ) : (
        /* Track not yet subscribed — show a loading state instead of black screen */
        <div className="flex flex-col items-center gap-4 text-main/50">
          <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-medium">Connecting to screen share…</span>
        </div>
      )}

      {/* Presenter Name Badge */}
      <div className="absolute top-4 left-4 bg-black/70 backdrop-blur-md text-main text-xs font-semibold px-4 py-2 rounded-full flex items-center gap-2 border border-divider shadow-lg z-10">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" className="text-accent" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="3" width="20" height="14" rx="2" />
          <line x1="8" y1="21" x2="16" y2="21" />
          <line x1="12" y1="17" x2="12" y2="21" />
        </svg>
        <span>{presenter.name || presenter.identity} is presenting</span>
      </div>
    </div>
  );
}
