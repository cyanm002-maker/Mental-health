export default function ModeratorQueuePage() {
  return (
    <section className="subpage-card">
      <div className="card-label">Safety &amp; Review</div>
      <h1 className="auth-heading" style={{ fontSize: 'clamp(2rem, 4vw, 2.8rem)' }}>
        Moderator Queue
      </h1>
      <p className="auth-sub" style={{ maxWidth: 640 }}>
        Role-protected human-in-the-loop review queue backed by{' '}
        <code>GET /api/moderation/queue</code> and{' '}
        <code>POST /api/moderation/stories/:id/review</code>.
      </p>
    </section>
  );
}
