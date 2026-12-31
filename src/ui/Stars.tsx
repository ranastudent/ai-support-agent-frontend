/** A rating of a customer, to read. */
export function Stars({ count }: { count: number }) {
  return (
    <span className="stars" role="img" aria-label={`${count} of 5 stars`}>
      {'★'.repeat(count)}
      <i>{'★'.repeat(5 - count)}</i>
    </span>
  );
}
