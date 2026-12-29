interface ErrorMessageProps {
  readonly message: string;
  readonly onRetry: () => void;
  readonly isRetrying: boolean;
}

export default function ErrorMessage({
  message,
  onRetry,
  isRetrying,
}: ErrorMessageProps) {
  return (
    <section
      className="error-panel"
      aria-labelledby="error-title"
    >
      <h2 id="error-title">
        Unable to load deployment status
      </h2>

      <p role="alert">{message}</p>

      <button
        type="button"
        className="button retry-button"
        onClick={onRetry}
        disabled={isRetrying}
      >
        {isRetrying ? "Retrying..." : "Try again"}
      </button>
    </section>
  );
}
