import type { HealthResponse } from "../types/api";

interface HealthCardProps {
  readonly health: HealthResponse;
}

export default function HealthCard({
  health,
}: HealthCardProps) {
  return (
    <section
      className="card health-card"
      aria-labelledby="health-title"
    >
      <h2 id="health-title">Service health</h2>

      <div className="health-indicator">
        <span
          className="status-dot"
          aria-hidden="true"
        />

        <span className="health-value">
          {health.status}
        </span>
      </div>

      <p className="card-description">
        The backend is responding to health checks.
      </p>
    </section>
  );
}
