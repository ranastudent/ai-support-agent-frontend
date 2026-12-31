import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { CONTACT, POLICY, type PolicyLanguage } from './policy';
import './privacy.css';

const LANGUAGES = [
  ['en', 'English'],
  ['bn', 'বাংলা'],
] as const;

const preferred = (): PolicyLanguage => (navigator.language.startsWith('bn') ? 'bn' : 'en');

/** Public, also because Facebook asks for the address of a policy and of deletion instructions. */
export function PrivacyPage() {
  const [language, setLanguage] = useState<PolicyLanguage>(preferred);
  const { hash } = useLocation();
  const { title, intro, updated, sections } = POLICY[language];

  // The sections do not exist yet when the browser looks for the part after the #.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView?.();
  }, [hash]);

  return (
    <main className="page policy" lang={language}>
      <title>{`${title} · AI Support Agent`}</title>
      <p>
        <Link to="/" lang="en">
          AI Support Agent
        </Link>
      </p>
      <h1>{title}</h1>
      <div className="filters" role="group" aria-label="Language">
        {LANGUAGES.map(([code, name]) => (
          <button
            key={code}
            type="button"
            lang={code}
            aria-pressed={language === code}
            onClick={() => setLanguage(code)}
          >
            {name}
          </button>
        ))}
      </div>
      <p className="lead">{intro}</p>
      {sections.map(({ id, title: heading, text, list }) => (
        <section key={id} id={id} aria-labelledby={`${id}-heading`}>
          <h2 id={`${id}-heading`}>{heading}</h2>
          {text.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {list && (
            <ul>
              {list.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <p className="hint">
        {updated} <a href={CONTACT}>GitHub</a>
      </p>
    </main>
  );
}
