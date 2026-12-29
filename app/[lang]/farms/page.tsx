import type { Metadata } from 'next';
import { getDictionary } from '@/dictionaries';
import { href, type Locale } from '@/lib/i18n';
import { demoVideo } from '@/lib/media';
import { crumbs, pageMetadata } from '@/lib/seo';
import Ar from '@/components/site/Ar';
import Json from '@/components/site/Json';
import FarmForm, { FillLink } from '@/components/farm/FarmForm';
import Film, { FilmLink } from '@/components/farm/Film';
import Machine from '@/components/farm/Machine';

type P = { params: Promise<{ lang: Locale }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  return pageMetadata((await params).lang, 'farms', 'farms');
}
const STILL = [['row-weeding', 5], ['mist-spray', 3], ['cutting', 7]] as const;

export default async function Farms({ params }: P) {
  const { lang } = await params;
  const d = getDictionary(lang);
  const f = d.farms;
  const film = demoVideo();
  const here = href(lang, 'farms');
  return (
    <div className="farm on-moss" data-rover>
      <section className="farm-top">
        <div className="wrap grid">
          <h1 className="h1">{f.title}<Ar t={f.title} lang={lang} /></h1>
          <figure className="farm-pic">
            <img src="/media/stills/platform.jpg" width={1024} height={492} alt={d.film.caption} fetchPriority="high" />
            <figcaption className="note-r">{d.film.credit}</figcaption>
          </figure>
          <div className="farm-lead">
            <p className="lead">{f.sub}</p>
            <div className="acts">
              <FillLink to={`${here}#request`} set={{ ask: 'consultation' }} className="btn">{f.cta}</FillLink>
              <FillLink to={`${here}#request`} set={{ ask: 'quotation' }}>{f.quote}</FillLink>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2 className="h2">{f.jobsTitle}<Ar t={f.jobsTitle} lang={lang} /></h2>
          <ul className="jobs">
            {f.jobs.map((j, i) => (
              <li key={j.k} className="grid">
                <h3 className="h3">{j.k}</h3>
                <div className="jobs-v">
                  <p>{j.v}</p>
                  {film.available && <FilmLink at={STILL[i][1]}>{f.filmTitle}</FilmLink>}
                </div>
                <img src={`/media/stills/${STILL[i][0]}.jpg`} width={1024} height={i === 1 ? 430 : 492} alt="" loading="lazy" />
              </li>
            ))}
          </ul>
          <p className="note-r">{d.film.credit}</p>
        </div>
      </section>

      <section className="film-sec">
        <div className="wrap">
          <div className="grid two-head">
            <h2 className="h2">{f.filmTitle}<Ar t={f.filmTitle} lang={lang} /></h2>
            <p className="lead">{f.filmBody}</p>
          </div>
          <Film d={d.film} available={film.available} poster={film.poster} />
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2 className="h2">{f.pathTitle}<Ar t={f.pathTitle} lang={lang} /></h2>
          <ul className="fields-paths">
            {(['small', 'large', 'unsure'] as const).map((k) => (
              <li key={k}>
                <FillLink to={`${here}#request`} set={{ farmSize: k }} className="">
                  <span className="h3">{f.paths[k].k}</span>
                  <span>{f.paths[k].v}</span>
                </FillLink>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mach-sec">
        <div className="wrap grid">
          <div className="mach-text">
            <h2 className="h2">{f.machineTitle}<Ar t={f.machineTitle} lang={lang} /></h2>
            <p className="lead">{f.machineBody}</p>
          </div>
          <Machine d={f} render={d.ui.render} />
        </div>
      </section>

      <section className="section" id="request">
        <div className="wrap grid">
          <div className="form-l">
            <h2 className="h2">{f.formTitle}<Ar t={f.formTitle} lang={lang} /></h2>
            <p className="lead">{f.formBody}</p>
            <h3 className="h4 gap">{f.openTitle}</h3>
            <ul className="lines opens">{f.open.map((x) => <li key={x}><span className="st">{x}</span></li>)}</ul>
          </div>
          <div className="form-r">
            <FarmForm lang={lang} d={d.form} words={{ optional: d.ui.optional, regions: d.cat.regions, systems: d.cat.systems }} />
          </div>
        </div>
      </section>
      <Json data={crumbs(lang, [{ name: f.title, route: 'farms' }])} />
    </div>
  );
}
