import type { AnalyticsType } from '@/lib/constants'

/** Sends a count to our own server. No visitor ID is created. */
export function track(type: AnalyticsType, subject?: string, source?: 'file' | 'youtube') {
  if (navigator.doNotTrack === '1') return
  const body = JSON.stringify({ type, path: location.pathname, subject, source })
  void fetch('/api/site/track', { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {})
}
