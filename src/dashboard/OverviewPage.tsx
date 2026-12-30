import { Link } from 'react-router';
import type { ConversationList, DocumentInfo } from '../api/client';
import { useLoad } from '../auth/useLoad';
import { ConnectGoogle } from './ConnectGoogle';

const count = (number: number, one: string, many: string) =>
  `${number} ${number === 1 ? one : many}`;

export function OverviewPage() {
  const documents = useLoad<{ documents: DocumentInfo[] }>('/documents').data?.documents;
  const inbox = useLoad<ConversationList>('/conversations').data;
  const ready = documents?.filter(({ status }) => status === 'ready').length;

  return (
    <>
      <title>Overview · AI Support Agent</title>
      <h1>Overview</h1>
      <ConnectGoogle />
      <ol className="steps">
        <li>
          <h2>Documents</h2>
          <p>
            {ready
              ? `The agent answers from ${count(ready, 'document', 'documents')}.`
              : 'Add the files that the agent will answer from.'}
          </p>
          <Link className={ready ? 'button' : 'button primary'} to="/dashboard/documents">
            {ready ? 'Manage documents' : 'Add documents'}
          </Link>
        </li>
        <li>
          <h2>Chat widget</h2>
          <p>Choose how the chat looks, try it, and copy it to your website.</p>
          <Link className={ready ? 'button primary' : 'button'} to="/dashboard/widget">
            Set up the chat
          </Link>
        </li>
        <li>
          <h2>Conversations</h2>
          <p>
            {inbox?.needsHuman
              ? `${count(inbox.needsHuman, 'conversation needs', 'conversations need')} a person.`
              : 'Read what customers ask, and what the agent answers.'}
          </p>
          <Link className="button" to="/dashboard/conversations">
            Read conversations
          </Link>
        </li>
      </ol>
    </>
  );
}
