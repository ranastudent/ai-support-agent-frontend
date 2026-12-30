import { StatusPanel } from './status/StatusPanel';

export function App() {
  return (
    <main className="page">
      <h1>AI Support Agent</h1>
      <p className="lead">
        A support agent for small businesses that answers from their own documents and shows its
        sources.
      </p>
      <p>This project is being built in public. Accounts and document upload are not ready yet.</p>
      <StatusPanel />
    </main>
  );
}
