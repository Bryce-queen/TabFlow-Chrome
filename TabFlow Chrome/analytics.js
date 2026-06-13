// analytics.js — Lightweight usage analytics (local only, no external tracking)

const ANALYTICS_KEY = 'tabflow_analytics';
const ANALYTICS_EVENTS_KEY = 'analytics_events';
const MAX_EVENTS = 100;

/**
 * Track an event locally
 * @param {string} eventName - Event name
 * @param {Object} [data] - Optional event data
 */
function trackEvent(eventName, data) {
  try {
    const timestamp = new Date().toISOString();
    const event = {
      event: eventName,
      timestamp: timestamp,
      data: data || {}
    };

    // Store event locally (fire-and-forget)
    ext.storage.local.get(ANALYTICS_EVENTS_KEY).then(function(result) {
      const events = result[ANALYTICS_EVENTS_KEY] || [];
      events.unshift(event);
      if (events.length > MAX_EVENTS) {
        events.length = MAX_EVENTS;
      }
      ext.storage.local.set({ [ANALYTICS_EVENTS_KEY]: events });
    }).catch(function(e) {
      console.warn('Analytics track failed:', e.message);
    });
  } catch (e) {
    // Analytics should never break the extension
    console.warn('Analytics track failed:', e.message);
  }
}


