'use client';

/**
 * Persistent support bar: always surfaces Tele-MANAS (14416) and campus
 * counselling independently of chat/moderation queues.
 */
export function SupportHubBar() {
  return (
    <aside
      aria-label="24/7 Support Hub"
      style={{
        borderBottom: '1px solid #d0d7de',
        padding: '0.75rem 1rem',
        background: '#f6f8fa',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '1rem',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontSize: '0.9rem',
      }}
    >
      <div>
        <strong>24/7 Support Hub:</strong> Tele-MANAS{' '}
        <a href="tel:14416">
          <strong>14416</strong>
        </a>{' '}
        (Free, confidential, multilingual) &middot; Campus Counselling Desk:{' '}
        <span>EXT-2200</span>
      </div>
      <span style={{ color: '#57606a', fontSize: '0.8rem' }}>
        Peer support only — not clinical diagnosis or emergency care.
      </span>
    </aside>
  );
}
