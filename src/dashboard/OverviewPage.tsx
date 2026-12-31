import { Link } from 'react-router';
import type { ConversationList, DocumentInfo, OrderInfo, TicketList } from '../api/client';
import { useMay } from '../auth/rights';
import { useLoad } from '../auth/useLoad';
import { InstallApp } from '../pwa/InstallApp';
import { Notifications } from '../pwa/Notifications';
import { ConnectGoogle } from './ConnectGoogle';

const count = (number: number, one: string, many: string) =>
  `${number} ${number === 1 ? one : many}`;

export function OverviewPage() {
  const may = useMay();
  const manager = may('manager');
  const documents = useLoad<{ documents: DocumentInfo[] }>(manager ? '/documents' : null).data
    ?.documents;
  const inbox = useLoad<ConversationList>('/conversations').data;
  const tickets = useLoad<TicketList>('/tickets').data;
  const orders = useLoad<{ orders: OrderInfo[] }>('/orders').data?.orders;
  const ready = documents?.filter(({ status }) => status === 'ready').length;

  return (
    <>
      <title>Overview · AI Support Agent</title>
      <h1>Overview</h1>
      <InstallApp />
      <Notifications />
      <ConnectGoogle />
      <ol className="steps">
        {manager && (
          <>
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
          </>
        )}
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
        <li>
          <h2>Tickets</h2>
          <p>
            {tickets?.open
              ? `${count(tickets.open, 'request waits', 'requests wait')} for you.`
              : 'Customers can leave a request with their email or phone number.'}
          </p>
          <Link className="button" to="/dashboard/tickets">
            See tickets
          </Link>
        </li>
        {manager && (
          <li>
            <h2>Teach the agent</h2>
            <p>Answer the questions that it did not know, and it tells the next customer.</p>
            <Link className="button" to="/dashboard/teach">
              See open questions
            </Link>
          </li>
        )}
        <li>
          <h2>Orders</h2>
          <p>
            {orders?.length
              ? `Customers can check ${count(orders.length, 'order', 'orders')} in the chat.`
              : !manager
                ? 'Orders from the chat arrive here.'
                : 'Add demo orders, and ask the chat "Where is my order?".'}
          </p>
          <Link className="button" to="/dashboard/orders">
            See orders
          </Link>
        </li>
        {may('owner') && (
          <li>
            <h2>Team</h2>
            <p>Give others their own login, so that they can answer customers too.</p>
            <Link className="button" to="/dashboard/team">
              Invite a person
            </Link>
          </li>
        )}
      </ol>
    </>
  );
}
