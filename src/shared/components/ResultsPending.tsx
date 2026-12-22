// Reserve the results area. Fast requests finish before the skeleton fades in.
export function ResultsPending() {
  return (
    <div role="status" className="results-pending">
      <span className="sr-only">Загрузка данных…</span>
      {[62, 80, 52, 72].map(width => (
        <div key={width} aria-hidden="true">
          <span />
          <span style={{ width: width + '%' }} />
          <span />
        </div>
      ))}
    </div>
  );
}
