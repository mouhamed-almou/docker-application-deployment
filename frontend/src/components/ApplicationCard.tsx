import type { ApplicationInfo } from "../types/api";

interface ApplicationCardProps {
  readonly info: ApplicationInfo;
}

export default function ApplicationCard({
  info,
}: ApplicationCardProps) {
  return (
    <section
      className="card application-card"
      aria-labelledby="application-title"
    >
      <h2 id="application-title">
        Application information
      </h2>

      <dl className="details-list">
        <div className="detail-row">
          <dt>Application</dt>
          <dd>{info.name}</dd>
        </div>

        <div className="detail-row">
          <dt>Version</dt>
          <dd>{info.version}</dd>
        </div>

        <div className="detail-row">
          <dt>Environment</dt>
          <dd>
            <span className="environment-badge">
              {info.environment}
            </span>
          </dd>
        </div>

        <div className="detail-row">
          <dt>Node.js</dt>
          <dd>{info.nodeVersion}</dd>
        </div>
      </dl>
    </section>
  );
}
