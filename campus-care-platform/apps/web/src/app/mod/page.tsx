export default function ModeratorQueuePage() {
  return (
    <section>
      <h1>Moderator Queue</h1>
      <p>
        Role-protected human-in-the-loop review queue backed by{' '}
        <code>GET /api/moderation/queue</code> and{' '}
        <code>POST /api/moderation/stories/:id/review</code>.
      </p>
    </section>
  );
}
