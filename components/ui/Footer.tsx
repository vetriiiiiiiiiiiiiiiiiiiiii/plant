import ArPair from './ArPair';
import { href, locales, localeMeta, type Locale } from '@/lib/i18n';
import type { Dictionary } from '@/dictionaries';
import { Mark, Wordmark, Arrow } from '../graphics/Mark';
import { TLink } from './Transition';

export default function Footer({ lang, d }: { lang: Locale; d: Dictionary }) {
  const year = new Date().getFullYear();
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-top">
          <div>
            <Mark className="" />
            <p className="h3" style={{ marginTop: 28, maxWidth: '16ch' }}>{d.footer.tagline}</p>
            <ArPair en={d.footer.tagline} lang={lang} className="footer-ar" />
            <TLink href={href(lang, 'contact')} className="btn" style={{ marginTop: 32 }} label={d.nav.contact} data-magnetic>
              {d.ui.enquire}
              <Arrow />
            </TLink>
          </div>
          <div>
            <h2 className="mono">{d.footer.explore}</h2>
            <ul>
              <li><TLink href={href(lang)} label={d.nav.home}>{d.nav.home}</TLink></li>
              <li><TLink href={href(lang, 'applications')} label={d.nav.applications}>{d.nav.applications}</TLink></li>
              <li><TLink href={href(lang, 'about')} label={d.nav.about}>{d.nav.about}</TLink></li>
              <li><TLink href={href(lang, 'contact')} label={d.nav.contact}>{d.nav.contact}</TLink></li>
            </ul>
          </div>
          <div>
            <h2 className="mono">{d.footer.systems}</h2>
            <ul>
              <li><TLink href={href(lang, 'growing')} label={d.nav.growing}>{d.nav.growing}</TLink></li>
              <li><TLink href={href(lang, 'robotics')} label={d.nav.robotics}>{d.nav.robotics}</TLink></li>
            </ul>
          </div>
          <div>
            <h2 className="mono">{d.footer.languages}</h2>
            <ul>
              {locales.map((l) => (
                <li key={l}>
                  <a href={`/${l}`} lang={l} hrefLang={l} aria-current={l === lang ? 'true' : undefined}>{localeMeta[l].label}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <Wordmark className="footer-word" />
        <div className="footer-bottom">
          <span>© {year} Project MT. {d.footer.rights}</span>
          <span>{d.footer.note}</span>
          <a href="#top" className="link">{d.ui.backToTop} ↑</a>
        </div>
      </div>
    </footer>
  );
}
