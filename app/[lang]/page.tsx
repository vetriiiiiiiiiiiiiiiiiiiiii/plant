import type { Metadata } from 'next';
import Link from 'next/link';
import { getDictionary } from '@/dictionaries';
import { arabicFor } from '@/lib/arabic';
import { CATEGORIES, tabletop, visible } from '@/lib/catalogue';
import { comma, stop } from '@/lib/format';
import { href, type Locale } from '@/lib/i18n';
import { faqData, pageMetadata } from '@/lib/seo';
import Ar from '@/components/site/Ar';
import Faq from '@/components/site/Faq';
import Json from '@/components/site/Json';
import Pic from '@/components/site/Pic';
import Stage from '@/components/home/Stage';
import Care from '@/components/home/Care';
import StartTray from '@/components/home/StartTray';
import Selector from '@/components/shop/Selector';

type P = { params: Promise<{ lang: Locale }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return pageMetadata((await params).lang, 'home');
}
/** Frames from the film, each with its place in `farms.jobs`. The first is shown large. */
const FIELD = [['boom-spray', 452, 1], ['blade-weeder', 492, 0], ['cutting', 492, 2]] as const;
const CAT_PIC = { pods: 'supplies/pods', 'plant-food': 'supplies/food', seeds: 'supplies/seeds', cartridges: 'supplies/cartridge' } as const;

export default async function Home({ params }: P) {
  const { lang } = await params;
  const d = getDictionary(lang);
  const h = d.home;
  const ar = (t: string) => (lang === 'en' ? arabicFor(t) : undefined);
  const roomAlt = `${d.cat.plants.zz.name}${comma(lang)}${d.cat.finishes.lime.name}`;
  const wide = '(max-aspect-ratio: 1/1) 160vh, max(100vw, 240vh)';
  const tall = '(min-width: 600px) 137vh, 90vh';
  const faqs = d.faqs.slice(0, 5);

  return (
    <>
      <Stage
        d={{
          l1: h.hero.l1, l2: h.hero.l2, sub: h.hero.sub, cta: h.hero.cta, ctaHref: href(lang, 'tabletop'), second: h.hero.second,
          ar: lang === 'en' ? `${arabicFor(h.hero.l1)} ${arabicFor(h.hero.l2)}` : undefined,
          roomsTitle: h.rooms.title, roomsBody: h.rooms.body, roomsGroup: h.rooms.group, office: h.rooms.office, home: h.rooms.home, roomsAr: ar(h.rooms.title),
          closeTitle: h.close.title, closeBody: h.close.body, lift: h.close.lift, dock: h.close.dock, closeAr: ar(h.close.title), render: d.ui.render,
        }}
        shots={{
          office: <Pic name="hero/office" tall="hero/office-port" alt={`${roomAlt}${stop(lang)}${h.rooms.office}`} sizes={wide} tallSizes={tall} priority />,
          home: <Pic name="hero/home" tall="hero/home-port" alt={`${roomAlt}${stop(lang)}${h.rooms.home}`} sizes={wide} tallSizes={tall} />,
          close: <Pic name="hero/close" tall="hero/close-port" alt={h.close.title} sizes={wide} tallSizes="110vw" />,
          lifted: <Pic name="hero/lifted" tall="hero/lifted-port" alt="" sizes={wide} tallSizes="110vw" />,
        }}
      />

      <Care d={{ ...h.care, alt: [h.care.labels.cartridge, h.care.labels.valve, h.care.labels.soil, h.care.labels.probe].join(comma(lang)), ar: ar(h.care.title), render: d.ui.render }} />

      <Selector lang={lang} d={{ selector: d.selector, plants: d.cat.plants, casings: d.cat.casings, finishes: d.cat.finishes, ui: d.ui, title: h.choose.title, body: h.choose.body, ar: ar(h.choose.title), pets: d.cat.pets }} />

      <section className="section buy" id="arrives">
        <div className="wrap grid">
          <div className="buy-box">
            <h2 className="h2">{h.buy.title}<Ar t={h.buy.title} lang={lang} /></h2>
            <ul className="things">
              {visible(tabletop.contents) && tabletop.contents.value!.map((k) => <li key={k} className="h3">{d.cat.contents[k]}</li>)}
            </ul>
            <p className="muted">{h.buy.note}</p>
          </div>
          <div className="buy-before">
            <h3 className="h4">{h.buy.beforeTitle}</h3>
            <ul className="lines">{h.buy.before.map((x) => <li key={x}>{x}</li>)}</ul>
            <p className="link-row">
              <Link className="link" href={href(lang, 'delivery')}>{d.nav.delivery}</Link>
              <Link className="link" href={href(lang, 'warranty')}>{d.nav.warranty}</Link>
              <Link className="link" href={href(lang, 'support/tabletop')}>{d.nav.guideTabletop}</Link>
            </p>
          </div>
        </div>
        <div className="gift grid">
          <figure className="gift-pic"><Pic name="gift/row" alt={d.nav.gifting} sizes="(min-width: 1024px) 66vw, 100vw" /></figure>
          <div className="gift-text">
            <div>
              <h3 className="h3">{h.buy.giftTitle}<Ar t={h.buy.giftTitle} lang={lang} /></h3>
              <p>{h.buy.giftBody}</p>
              <Link className="link" href={href(lang, 'gifting')}>{h.buy.giftCta}</Link>
            </div>
            <div>
              <h3 className="h3">{h.buy.bulkTitle}<Ar t={h.buy.bulkTitle} lang={lang} /></h3>
              <p>{h.buy.bulkBody}</p>
              <Link className="link" href={`${href(lang, 'gifting')}#company`}>{h.buy.bulkCta}</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="gard" id="gardens">
        <div className="wrap grid gard-head">
          <h2 className="h2">{h.gardens.title}<Ar t={h.gardens.title} lang={lang} /></h2>
          <p className="lead">{h.gardens.body}</p>
        </div>
        <figure className="gard-pic"><Pic name="gardens/pair" alt={`${d.cat.systems.g12}${comma(lang)}${d.cat.systems.g30}`} sizes="(max-width: 700px) 200vw, 100vw" /></figure>
        <div className="wrap">
          <div className="gard-two" dir="ltr">
            {(['g12', 'g30'] as const).map((g) => (
              <Link key={g} href={href(lang, `gardens/${g.slice(1)}`)} dir={lang === 'en' ? 'ltr' : 'rtl'}>
                <b className="big num">{g.slice(1)}</b>
                <span>
                  <span className="h4">{d.gardens.values[g === 'g12' ? 'counter' : 'floor']}</span>
                  <span className="link">{g === 'g12' ? h.gardens.cta12 : h.gardens.cta30}</span>
                </span>
              </Link>
            ))}
          </div>
          <p className="gard-end"><span className="small muted">{h.gardens.scale} {d.ui.render}.</span> <Link className="link" href={`${href(lang, 'gardens')}#finder`}>{h.gardens.help}</Link></p>
        </div>
      </section>

      <section className="section begin">
        <div className="wrap grid">
          <div className="begin-text">
            <h2 className="h2">{h.start.title}<Ar t={h.start.title} lang={lang} /></h2>
            <p className="lead">{h.start.body}</p>
          </div>
          <StartTray lang={lang} d={d.garden} systems={d.cat.systems} crops={d.cat.crops} cropsTitle={d.gardens.rows.crops} />
        </div>
        <div className="wrap firsts">
          <div className="grid keep-head">
            <h3 className="h3">{h.start.stepsTitle}<Ar t={h.start.stepsTitle} lang={lang} /></h3>
            <p>{d.support.gardensSub} <span className="next"><Link className="link" href={href(lang, 'support/gardens')}>{h.start.setup}</Link></span></p>
          </div>
          <ol className="firsts-row" tabIndex={0} aria-label={h.start.stepsTitle}>
            {d.support.gardens.map((x, i) => (
              <li key={x.k}>
                <Pic name={`guide/gardens-${i + 1}`} alt="" sizes="(min-width: 1024px) 19vw, 272px" />
                <span className="h4"><span className="num">{i + 1}</span> {x.k}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="wrap keep">
          <div className="grid keep-head">
            <h3 className="h3">{h.start.suppliesTitle}<Ar t={h.start.suppliesTitle} lang={lang} /></h3>
            <p>{h.start.suppliesBody}</p>
          </div>
          <ul className="keep-cats">
            {CATEGORIES.map((c) => (
              <li key={c}>
                <Link href={href(lang, `supplies/${c}`)}>
                  <Pic name={CAT_PIC[c]} alt="" sizes="(min-width: 1024px) 24vw, 45vw" />
                  <span className="h4">{d.cat.categories[c].name}</span>
                  <span className="muted">{d.cat.categories[c].line}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="acts">
            <Link className="btn" href={href(lang, 'supplies')}>{d.nav.chooseSystem}</Link>
            <Link className="link" href={href(lang, 'supplies')}>{d.nav.browseAll}</Link>
          </p>
        </div>
      </section>

      <section className="fields on-moss" id="farms" data-rover>
        <div className="wrap grid">
          <h2 className="h2">{h.farms.title}<Ar t={h.farms.title} lang={lang} /></h2>
          <div className="fields-text">
            <p className="lead">{h.farms.body}</p>
            <div className="acts">
              <Link className="btn" href={`${href(lang, 'farms')}#request`}>{h.farms.cta}</Link>
              <Link className="link" href={`${href(lang, 'farms')}#film`}>{d.farms.filmTitle}</Link>
            </div>
          </div>
          {FIELD.map(([pic, ht, job]) => (
            <figure key={pic}>
              <img src={`/media/stills/${pic}.jpg`} width={1024} height={ht} alt="" loading="lazy" />
              <figcaption>{d.farms.jobs[job].k}</figcaption>
            </figure>
          ))}
          <p className="note-r">{d.film.credit}</p>
          <ul className="fields-paths">
            {([['small', h.farms.small, h.farms.smallBody], ['large', h.farms.large, h.farms.largeBody], ['unsure', h.farms.unsure, h.farms.unsureBody]] as const).map(([k, t, b]) => (
              <li key={k}>
                <Link href={`${href(lang, 'farms')}?size=${k}#request`}>
                  <span className="h3">{t}</span>
                  <span>{b}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section ask-s">
        <div className="wrap grid">
          <div className="ask-q">
            <h2 className="h2">{h.ask.title}<Ar t={h.ask.title} lang={lang} /></h2>
            <Faq items={faqs} />
            <Link className="link" href={href(lang, 'support')}>{h.ask.more}</Link>
          </div>
          <div className="ask-c">
            <h3 className="h3">{h.ask.contactTitle}<Ar t={h.ask.contactTitle} lang={lang} /></h3>
            <ul className="lines">
              {([['gifting', d.contact.topics.company], ['gardens', d.contact.topics.garden], ['farms#request', d.contact.topics.farm], ['support#ask', d.contact.topics.support], ['contact', d.contact.topics.other]] as const).map(([r, t]) => (
                <li key={r}><Link href={href(lang, r)}>{t}</Link></li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <Json data={faqData(faqs)} />
    </>
  );
}
