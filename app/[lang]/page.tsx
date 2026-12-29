import type { Metadata } from 'next';
import Link from 'next/link';
import { getDictionary } from '@/dictionaries';
import { arabicFor } from '@/lib/arabic';
import { CATEGORIES, SYSTEMS, firstPlan, models } from '@/lib/catalogue';
import { comma } from '@/lib/format';
import { href, type Locale } from '@/lib/i18n';
import { faqData, pageMetadata } from '@/lib/seo';
import { SITE } from '@/lib/site';
import Ar from '@/components/site/Ar';
import Faq from '@/components/site/Faq';
import Json from '@/components/site/Json';
import Pic from '@/components/site/Pic';
import { CAT_PIC } from '@/lib/pics';
import Opening from '@/components/home/Opening';
import Grow from '@/components/home/Grow';
import Mixes from '@/components/home/Mixes';
import Chooser from '@/components/shop/Chooser';
import Plan from '@/components/shop/Plan';
import { Contents } from '@/components/shop/ProductPage';

type P = { params: Promise<{ lang: Locale }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return pageMetadata((await params).lang, 'home');
}
/** Frames from the film, each with its place in `farms.jobs`. The first is shown large. */
const FIELD = [['boom-spray', 452, 1], ['blade-weeder', 492, 0], ['cutting', 492, 2]] as const;

export default async function Home({ params }: P) {
  const { lang } = await params;
  const d = getDictionary(lang);
  const h = d.home;
  const ar = (t: string) => (lang === 'en' ? arabicFor(t) : undefined);
  const faqs = d.faqs.slice(0, 5);

  return (
    <>
      <Opening
        d={{
          l1: h.hero.l1, l2: h.hero.l2, sub: h.hero.sub, cta: h.hero.cta, ctaHref: href(lang, 'c03'), second: h.hero.second, alt: d.photos['c03-peppers'],
          ar: lang === 'en' ? `${arabicFor(h.hero.l1)} ${arabicFor(h.hero.l2)}` : undefined,
          eveTitle: h.evening.title, eveBody: h.evening.body, eveAr: ar(h.evening.title),
          waterTitle: h.water.title, waterBody: h.water.body, waterAr: ar(h.water.title), fill: h.water.fill, empty: h.water.empty,
          render: d.ui.render, motionStop: d.ui.motionStop, motionGo: d.ui.motionGo,
        }}
      />

      <Grow d={{ ...h.grow, ar: ar(h.grow.title), render: d.ui.render, motionStop: d.ui.motionStop, motionGo: d.ui.motionGo }} />

      <section className="real" id="real">
        <div className="wrap grid real-head">
          <h2 className="h2">{h.real.title}<Ar t={h.real.title} lang={lang} /></h2>
          <p className="lead">{h.real.body}</p>
        </div>
        <div className="real-row">
          <figure className="real-tall"><Pic name="photo/c03-stone" alt={d.photos['c03-stone']} sizes="(min-width: 64em) 42vw, 100vw" /></figure>
          <figure className="real-wide"><Pic name="photo/c03-three" alt={d.photos['c03-three']} sizes="(min-width: 64em) 56vw, 100vw" /></figure>
        </div>
        <p className="wrap note-r">{d.ui.photo}</p>
      </section>

      <Chooser lang={lang} model="c03" title={h.choose.title} body={h.choose.body} ar={ar(h.choose.title)} more={{ href: href(lang, 'c03'), text: h.hero.cta }}
        d={{ chooser: d.chooser, product: d.product, crops: d.cat.crops, colours: d.cat.colours, systems: d.cat.systems, ui: d.ui }} />

      <section className="section buy" id="arrives">
        <div className="wrap grid">
          <div className="buy-box">
            <h2 className="h2">{h.buy.title}<Ar t={h.buy.title} lang={lang} /></h2>
            <Contents lang={lang} model="c03" note={h.buy.note} />
          </div>
          <div className="buy-before">
            <h3 className="h4">{h.buy.beforeTitle}</h3>
            <ul className="lines">{h.buy.before.map((x) => <li key={x}>{x}</li>)}</ul>
            <p className="link-row">
              <Link className="link" href={href(lang, 'delivery')}>{d.nav.delivery}</Link>
              <Link className="link" href={href(lang, 'warranty')}>{d.nav.warranty}</Link>
              <Link className="link" href={href(lang, 'support/c03')}>{d.nav.guideC03}</Link>
            </p>
          </div>
        </div>
        <div className="gift grid">
          <figure className="gift-pic"><img src={`${SITE.world}/gifting-end-wide-1300.webp`} srcSet={`${SITE.world}/gifting-end-wide-1300.webp 1300w, ${SITE.world}/gifting-end-wide-2600.webp 2600w`} sizes="(min-width: 64em) 100vw, 170vw" width={2600} height={1000} alt={d.nav.gifting} loading="lazy" /></figure>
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

      <section className="gard" id="c08">
        <div className="wrap grid gard-in">
          <figure className="gard-pic"><Pic name="photo/c08-black" alt={d.photos['c08-black']} sizes="(min-width: 64em) 62vw, 100vw" /><figcaption className="note-r">{d.ui.photo}</figcaption></figure>
          <div className="gard-text">
            <h2 className="h2">{h.c08.title}<Ar t={h.c08.title} lang={lang} /></h2>
            <p className="lead">{h.c08.body}</p>
            <div className="acts">
              <Link className="btn" href={href(lang, 'c08')}>{h.c08.cta}</Link>
              <Link className="link" href={`${href(lang, 'compare')}#finder`}>{h.c08.help}</Link>
            </div>
          </div>
        </div>
        <div className="wrap gard-mix">
          <div className="grid two-head">
            <h3 className="h3">{h.c08.mixTitle}<Ar t={h.c08.mixTitle} lang={lang} /></h3>
            <p className="lead">{h.c08.mixBody}</p>
          </div>
          <Mixes lang={lang} d={{ names: d.chooser.presets, crops: d.cat.crops, c08: d.cat.systems.c08 }} />
          <p className="note-r">{d.ui.render}</p>
        </div>
        <div className="wrap grid gard-rise">
          <div className="gard-rise-text">
            <h3 className="h3">{h.c08.riseTitle}<Ar t={h.c08.riseTitle} lang={lang} /></h3>
            <p className="lead">{h.c08.riseBody}</p>
          </div>
          <figure><Pic name="photo/c08-heights" alt={d.photos['c08-heights']} sizes="(min-width: 64em) 62vw, 100vw" /><figcaption className="note-r">{d.ui.photo}</figcaption></figure>
        </div>
      </section>

      <section className="section begin">
        <div className="wrap grid">
          <div className="begin-text">
            <h2 className="h2">{h.start.title}<Ar t={h.start.title} lang={lang} /></h2>
            <p className="lead">{h.start.body}</p>
          </div>
          <ul className="begin-two">
            {SYSTEMS.map((m) => (
              <li key={m}>
                <Link href={href(lang, m)}>
                  <Plan model={m} plan={firstPlan[m]} label={`${d.cat.systems[m]}${comma(lang)}${d.compare.rows.positions}: ${models[m].positions.value}`} />
                  <span><b className="big num">{models[m].positions.value}</b> <span><span className="h4">{d.nav[m]}</span><span className="muted">{d.compare.values[models[m].place.value!]}</span></span></span>
                </Link>
              </li>
            ))}
          </ul>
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
        <figure className="fields-view">
          <picture>
            <source media="(max-width: 43.7499em)" type="image/avif" srcSet={`${SITE.world}/farms-end-wide-1300.avif`} />
            <source type="image/avif" srcSet={`${SITE.world}/farms-end-wide-1300.avif 1300w, ${SITE.world}/farms-end-wide-2600.avif 2600w`} sizes="100vw" />
            <img src={`${SITE.world}/farms-end-wide-1300.webp`} srcSet={`${SITE.world}/farms-end-wide-1300.webp 1300w, ${SITE.world}/farms-end-wide-2600.webp 2600w`} sizes="100vw" width={2600} height={1000} alt={d.farms.viewAlt} loading="lazy" />
          </picture>
          <figcaption className="wrap"><span className="note-r">{d.ui.render}</span></figcaption>
        </figure>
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
              {([['gifting#company', d.contact.topics.company], ['contact?about=c08', d.contact.topics.c08], ['farms#request', d.contact.topics.farm], ['support#ask', d.contact.topics.support], ['contact', d.contact.topics.other]] as const).map(([r, t]) => (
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
