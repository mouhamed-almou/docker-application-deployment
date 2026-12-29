import type { RuntimeStatus } from "../types/api";

interface RuntimeCardProps {
  readonly runtime: RuntimeStatus;
}

function formatUptime(totalSeconds: number): string {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts: string[] = [];

  if (days > 0) {
    parts.push(`${days}d`);
  }

  if (hours > 0 || days > 0) {
    parts.push(`${hours}h`);
  }

  if (minutes > 0 || hours > 0 || days > 0) {
    parts.push(`${minutes}m`);
  }

  parts.push(`${seconds}s`);

  return parts.join(" ");
}

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "long",
  timeZone: "UTC",
});

export default function RuntimeCard({
  runtime,
}: RuntimeCardProps) {
  return (
    <section
      className="card runtime-card"
      aria-labelledby="runtime-title"
    >
      <h2 id="runtime-title">Runtime status</h2>

      <dl className="details-list">
        <div className="detail-row">
          <dt>Hostname</dt>
          <dd>
            <code>{runtime.hostname}</code>
          </dd>
        </div>

        <div className="detail-row">
          <dt>Process uptime</dt>
          <dd>{formatUptime(runtime.uptime)}</dd>
        </div>

        <div className="detail-row">
          <dt>Server timestamp</dt>
          <dd>
            <time dateTime={runtime.timestamp}>
              {dateFormatter.format(
                new Date(runtime.timestamp)
              )}
            </time>
          </dd>
        </div>
      </dl>
    </section>
  );
}
