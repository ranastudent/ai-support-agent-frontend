import { useRef } from 'react';
import { useIsSlow } from '../ui/useIsSlow';
import { DocumentRow } from './DocumentRow';
import { UploadForm } from './UploadForm';
import { useDocuments } from './useDocuments';

export function DocumentsPage() {
  const { documents, problem, news, reload, upload, retry, remove } = useDocuments();
  const heading = useRef<HTMLHeadingElement>(null);
  const loading = documents === null && !problem;
  const slow = useIsSlow(loading);

  return (
    <>
      <title>Documents · AI Support Agent</title>
      <h1>Documents</h1>
      <p className="lead">The support agent will answer only from the files you add here.</p>
      <UploadForm onUpload={upload} />
      <section className="panel" aria-labelledby="documents-heading">
        <h2 id="documents-heading" ref={heading} tabIndex={-1}>
          Your documents
        </h2>
        {loading && (
          <p role="status">
            {slow ? 'The server is waking up. This can take about a minute.' : 'Loading…'}
          </p>
        )}
        {problem && (
          <>
            <p role="alert" className="problem">
              {problem}
            </p>
            <button type="button" onClick={reload}>
              Try again
            </button>
          </>
        )}
        {documents?.length === 0 && <p>You have no documents yet.</p>}
        {documents !== null && documents.length > 0 && (
          <ul className="documents">
            {documents.map((document) => (
              <DocumentRow
                key={document.id}
                document={document}
                onRetry={() => retry(document.id)}
                onDelete={async () => {
                  await remove(document);
                  heading.current?.focus();
                }}
              />
            ))}
          </ul>
        )}
      </section>
      <p role="status" aria-label="News" className="visually-hidden">
        {news}
      </p>
    </>
  );
}
