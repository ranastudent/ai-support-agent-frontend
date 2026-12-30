import { Link } from 'react-router';
import type { ChannelInfo } from '../api/client';
import { useLoad } from '../auth/useLoad';
import { LoadState } from '../ui/LoadState';
import { ConnectedChannel } from './ConnectedChannel';
import { ConnectForm } from './ConnectForm';

export function ChannelsPage() {
  const { data, problem, loading, reload } = useLoad<{ channels: ChannelInfo[] }>('/channels');
  const channels = data?.channels;
  const has = (channel: ChannelInfo['channel']) =>
    channels?.some((info) => info.channel === channel);

  return (
    <>
      <title>Channels · AI Support Agent</title>
      <h1>Channels</h1>
      <p className="lead">
        The same agent also answers in Telegram and Messenger, from the same documents. The chat on
        your website has its own page, <Link to="/dashboard/widget">Chat widget</Link>.
      </p>
      <LoadState loading={loading} problem={problem} onRetry={reload} />
      {!!channels?.length && (
        <ul className="stubs">
          {channels.map((info) => (
            <ConnectedChannel key={info.id} info={info} onChanged={reload} />
          ))}
        </ul>
      )}
      {channels && (
        <div className="channel-forms">
          {!has('telegram') && (
            <ConnectForm
              channel="telegram"
              title="Connect Telegram"
              keys={[{ name: 'token', label: 'Bot token' }]}
              onConnected={reload}
            >
              <ol>
                <li>
                  Open{' '}
                  <a href="https://t.me/BotFather" target="_blank" rel="noreferrer">
                    @BotFather
                  </a>{' '}
                  in Telegram and send <code>/newbot</code>.
                </li>
                <li>Choose a name, and a username that ends in “bot”.</li>
                <li>Copy the token from the answer and paste it here.</li>
              </ol>
            </ConnectForm>
          )}
          {!has('messenger') && (
            <ConnectForm
              channel="messenger"
              title="Connect Messenger"
              keys={[
                { name: 'token', label: 'Page access token' },
                { name: 'appSecret', label: 'App secret' },
              ]}
              onConnected={reload}
            >
              <ol>
                <li>
                  Create an app at{' '}
                  <a href="https://developers.facebook.com/apps" target="_blank" rel="noreferrer">
                    Meta for Developers
                  </a>{' '}
                  and add Messenger to it.
                </li>
                <li>In the Messenger settings, connect your Page and create its access token.</li>
                <li>Copy the app secret from App settings, Basic.</li>
              </ol>
              <p className="hint">
                Until Meta has reviewed the app, only people with a role in it get an answer.
              </p>
            </ConnectForm>
          )}
        </div>
      )}
    </>
  );
}
