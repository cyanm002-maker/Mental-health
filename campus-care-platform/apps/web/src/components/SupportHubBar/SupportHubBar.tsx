'use client';

/**
 * Persistent 24/7 support strip: always surfaces Tele-MANAS (14416) and campus
 * counselling independently of chat/moderation queues.
 */
export function SupportHubBar() {
  return (
    <aside aria-label="24/7 Support Hub" className="support-bar">
      <div className="support-bar-inner">
        <div className="support-bar-links">
          <span className="support-dot" aria-hidden="true" />
          <strong>24/7 Support Hub</strong>
          <a href="tel:14416" className="support-pill-link">
            Tele-MANAS: 14416
          </a>
          <span className="support-extra" style={{ color: '#768390' }}>&middot;</span>
          <span className="support-extra">Free, confidential, multilingual</span>
          <span className="support-extra" style={{ color: '#768390' }}>&middot;</span>
          <span className="support-extra">Campus Counselling: EXT-2200</span>
        </div>
        <span className="support-disclaimer">
          Peer support &amp; routine balance only &mdash; not clinical diagnosis or emergency care.
        </span>
      </div>
    </aside>
  );
}
