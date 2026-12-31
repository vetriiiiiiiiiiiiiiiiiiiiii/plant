import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getDictionary } from '@/dictionaries';
import { SAMPLE_PRICES, deviceCode } from '@/lib/catalogue';
import { fill, money } from '@/lib/format';
import { locales, localeMeta, type Locale } from '@/lib/i18n';
import { SITE } from '@/lib/site';
import Directions, { Measured, Palette, Speeds, type Direction, type FrameCopy, type Pair } from '@/components/site/Directions';
import Pic from '@/components/site/Pic';
import '@/styles/design.css';

/** For the owner and the team. Hidden from search, and switched off on a normal live site. */
export const metadata: Metadata = { title: 'Design directions | MazraRobo', robots: { index: false, follow: false } };

const LIST: Direction[] = [
  {
    key: 'a',
    name: 'A desk through the day',
    pick: 'Recommended, and built',
    text: [
      { k: 'What it tells a buyer in Oman', v: 'This could stand in my office. Three seedlings in the morning light grow up while you watch. The notebook and the cup give away the size at once.' },
      { k: 'What it needs', v: 'A true 3D model of the product, so that light, plants and lamp can change without a cut. It was modelled from the product pictures.' },
      { k: 'On a phone', v: 'The room is framed upright, not cropped. The words stand on the wall and the C03 on the desk below them.' },
      { k: 'Right to left', v: 'The C03 changes sides and the words start at the right edge. The picture is never mirrored.' },
    ],
  },
  {
    key: 'b',
    name: 'Close to the lid',
    text: [
      { k: 'What it tells a buyer in Oman', v: 'This is well made. Only the lid, the three baskets and the red mark are left. It says least about what will grow there.' },
      { k: 'What it needs', v: 'Photographs of a real C03 at this distance. Every edge shows.' },
      { k: 'On a phone', v: 'The crop tightens to the lid. The words move to plain ground underneath.' },
      { k: 'Right to left', v: 'The two halves of the headline change sides. The product stays in the middle.' },
    ],
  },
  {
    key: 'c',
    name: 'Three small steps',
    text: [
      { k: 'What it tells a buyer in Oman', v: 'Starting is easy: water, seeds, light. It calms someone who worries about killing plants, but a person choosing a gift meets a chore first.' },
      { k: 'What it needs', v: 'One locked camera for all three pictures.' },
      { k: 'On a phone', v: 'The first step is large, the other two sit side by side below it.' },
      { k: 'Right to left', v: 'The steps run from the right. Each picture stays exactly as it was taken.' },
    ],
  },
];

const GROUPS = [
  { title: 'Plaster, the ground', items: [{ token: 'paper', name: 'Paper', use: 'Pages' }, { token: 'paper-2', name: 'Paper 2', use: 'Bands, hover' }, { token: 'paper-3', name: 'Paper 3', use: 'Picture beds' }, { token: 'line', name: 'Line', use: 'Dividers' }, { token: 'edge', name: 'Edge', use: 'Field and button borders' }] },
  { title: 'Ink, the words', items: [{ token: 'ink', name: 'Ink', use: 'Text' }, { token: 'ink-2', name: 'Ink 2', use: 'Second text' }] },
  { title: 'Moss, the farm and the growing story', items: [{ token: 'moss', name: 'Moss', use: 'Dark sections' }, { token: 'moss-2', name: 'Moss 2', use: 'Bands on moss' }, { token: 'moss-line', name: 'Moss line', use: 'Dividers on moss' }, { token: 'on-moss', name: 'On moss', use: 'Text on moss' }, { token: 'on-moss-2', name: 'On moss 2', use: 'Second text on moss' }] },
  { title: 'Water, only ever a level', items: [{ token: 'water', name: 'Water', use: 'Level line, focus' }, { token: 'water-hi', name: 'Water light', use: 'Level line on moss' }] },
  { title: 'Brand colours', items: [{ token: 'go', name: 'Growing green', use: 'The main button' }, { token: 'go-2', name: 'Growing green 2', use: 'Button hover' }, { token: 'act', name: 'Sand', use: 'What is chosen; focus ring on dark ground' }] },
  { title: 'Something needs a look', items: [{ token: 'warn', name: 'Clay', use: 'Errors, with words' }, { token: 'warn-hi', name: 'Clay light', use: 'Errors on moss' }] },
];
const PAIRS: Pair[] = [
  { on: 'paper', fg: 'ink', what: 'Text on paper', need: 4.5 },
  { on: 'paper', fg: 'ink-2', what: 'Second text on paper', need: 4.5 },
  { on: 'paper-2', fg: 'ink-2', what: 'Second text on a band', need: 4.5 },
  { on: 'paper', fg: 'warn', what: 'Error text on paper', need: 4.5 },
  { on: 'paper-2', fg: 'warn', what: 'Error text on a band', need: 4.5 },
  { on: 'go', fg: 'on-go', what: 'Main button', need: 4.5 },
  { on: 'go-2', fg: 'on-go', what: 'Main button, hover', need: 4.5 },
  { on: 'act', fg: 'ink', what: 'Chosen, on sand', need: 4.5 },
  { on: 'moss', fg: 'act', what: 'Focus ring on moss', need: 3 },
  { on: 'ink', fg: 'paper', what: 'Chosen option', need: 4.5 },
  { on: 'moss', fg: 'on-moss', what: 'Text on moss', need: 4.5 },
  { on: 'moss', fg: 'on-moss-2', what: 'Second text on moss', need: 4.5 },
  { on: 'moss-2', fg: 'on-moss-2', what: 'Second text on a moss band', need: 4.5 },
  { on: 'moss', fg: 'warn-hi', what: 'Error text on moss', need: 4.5 },
  { on: 'paper', fg: 'edge', what: 'Field border on paper', need: 3 },
  { on: 'paper-2', fg: 'edge', what: 'Field border on a band', need: 3 },
  { on: 'moss', fg: 'on-moss-2', what: 'Field border on moss', need: 3 },
  { on: 'paper', fg: 'water', what: 'Water line and focus ring on paper', need: 3 },
  { on: 'moss', fg: 'water-hi', what: 'Water line on moss', need: 3 },
];

/** Every kind of picture on the site, with how it was taken. */
const SHOTS: { pic: string; name: string; how: string }[] = [
  { pic: 'photo/c03-stone', name: 'Product pictures', how: 'Supplied by the owner. Shown whole, never cut through the lamp. Pictures on white are laid on the ground of the page.' },
  { pic: 'guide/c03-5', name: 'The C03 in the room', how: 'Height of a seated eye, 24 degrees of view. The sun comes through a window on the left, past a tree.' },
  { pic: 'guide/c03-3', name: 'Close to the lid', how: '50 cm away, looking down. The red mark stands free beside the pole.' },
  { pic: 'guide/c03-4', name: 'In the evening', how: 'Only the product’s own lamp and what is left of the daylight.' },
  { pic: 'guide/c08-5', name: 'The C08 at home', how: 'Same room and same window, on oak instead of walnut.' },
  { pic: 'item/pods', name: 'Supplies', how: 'Square, on oak, same light. Bottle and packet are plain stand-ins until the real ones exist.' },
];
const WORLD = (n: string, k: 'wide' | 'tall') => <img src={`${SITE.world}/${n}-${k}-${k === 'wide' ? 1300 : 600}.webp`} alt="" width={k === 'wide' ? 2600 : 1000} height={k === 'wide' ? 1000 : 2000} loading="lazy" />;

export default async function Design({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  if (!SITE.reviewTools) notFound();
  if (lang !== 'en') redirect('/en/design');
  const dict = Object.fromEntries(locales.map((l) => [l, getDictionary(l)])) as Record<Locale, ReturnType<typeof getDictionary>>;
  const copy = Object.fromEntries(
    locales.map((l) => {
      const d = dict[l];
      const f: FrameCopy = { brand: d.meta.siteName, nav: [d.nav.c03, d.nav.c08, d.nav.farms, d.nav.supplies, d.nav.support], l1: d.home.hero.l1, l2: d.home.hero.l2, sub: d.home.hero.sub, cta: d.home.hero.cta, second: d.home.hero.second, dir: localeMeta[l].dir };
      return [l, f];
    }),
  ) as Record<Locale, FrameCopy>;

  return (
    <div className="design">
      <header className="wrap grid des-head">
        <h1 className="h1">Three ways to open the site</h1>
        <div className="des-intro">
          <p className="lead">The same product, the same words and the same button, composed three ways. Change the language to see each one read from the right.</p>
          <p className="muted">This page is for the team. It is hidden from search engines and does not exist on the live site.</p>
        </div>
      </header>

      <div className="wrap">
        <Directions
          copy={copy}
          list={LIST}
          pics={{
            a: WORLD('home-end', 'wide'),
            aTall: WORLD('home-end', 'tall'),
            b: <Pic name="guide/c03-2" alt="" sizes="110vw" />,
            bTall: <Pic name="guide/c03-2" alt="" sizes="(min-width: 1024px) 60vw, 180vw" />,
            c: [<Pic key="1" name="guide/c03-2" alt="" sizes="28vw" />, <Pic key="2" name="guide/c03-3" alt="" sizes="28vw" />, <Pic key="3" name="guide/c03-4" alt="" sizes="28vw" />],
          }}
        />
      </div>

      <section className="section wrap grid">
        <h2 className="h2 des-t">Why the desk leads</h2>
        <div className="des-b">
          <p className="lead">The first question is “would I want this on my desk?”, and only this direction answers it. The other two are not lost. Scroll on and the camera moves in to the lid and the red mark. The three steps open the gift page and the guides.</p>
          <p>Change your mind if visitors keep asking how hard it is to look after. In that case, open the gift page with the three steps.</p>
        </div>
      </section>

      <section className="section band">
        <div className="wrap grid">
          <h2 className="h2 des-t">Type in three scripts</h2>
          <p className="des-b">Real words at real size, set by the same styles as the site. The sizes on the side are read from the page as you look at it. Urdu is set in Nastaliq, which hangs from the line and needs about twice the height.</p>
        </div>
        {locales.map((l) => {
          const d = dict[l];
          return (
            <div key={l} className="as wrap grid spec" lang={l} dir={localeMeta[l].dir}>
              <div className="spec-a">
                <Measured role="Display"><p className="h1">{d.home.hero.l1} {d.home.hero.l2}</p></Measured>
                <Measured role="Section title"><p className="h2">{d.home.evening.title}</p></Measured>
                <Measured role="Lead"><p className="lead">{d.home.grow.body}</p></Measured>
              </div>
              <div className="spec-b">
                <Measured role="Product title"><p className="h3">{d.product.c03.title}</p></Measured>
                <Measured role="Body"><p>{d.product.c03.sub}</p></Measured>
                <Measured role="Price"><p className="h4 num">{money(SAMPLE_PRICES.c03, l)}</p></Measured>
                <Measured role="Caption"><p className="small muted">{d.ui.sample}</p></Measured>
                <Measured role="Product code"><p className="small muted"><span className="code">{deviceCode('c03', 'white')}</span></p></Measured>
                <Measured role="Count"><p>{fill(d.chooser.plant, { n: 2 })}</p></Measured>
                <Measured role="Label and number"><p>{d.form.contact.whatsapp}: <span className="code">+968 9000 0000</span></p></Measured>
                <Measured role="Error"><p className="flag">{d.form.errors.phone}</p></Measured>
                <Measured role="Button"><span className="btn">{d.ui.add}</span></Measured>
              </div>
            </div>
          );
        })}
      </section>

      <section className="section wrap">
        <div className="grid">
          <h2 className="h2 des-t">Colour with one job each</h2>
          <p className="des-b">The neutrals lean slightly green, so the leaves stay the greenest thing on the screen. Steps are even in lightness. Green marks the one thing to press, sand what is chosen.</p>
        </div>
        <Palette groups={GROUPS} pairs={PAIRS} />
      </section>

      <section className="section wrap grid">
        <h2 className="h2 des-t">Space, edges and movement</h2>
        <div className="des-b des-tok">
          <div>
            <h3 className="h4">Space</h3>
            <p className="muted">Steps of 8, with 4 for fine adjustment.</p>
            <ul className="steps8">{[4, 8, 12, 16, 24, 32, 48, 64, 96, 128].map((n) => <li key={n}><i style={{ width: n }} /><span className="num small">{n}</span></li>)}</ul>
          </div>
          <div>
            <h3 className="h4">Edges and focus</h3>
            <p className="muted">One corner radius, 4 px. No shadows on controls: a hairline or a change of ground separates things, and depth stays in the pictures.</p>
            <p className="edges"><span className="btn">Button</span><span className="btn btn-2">Second</span><span className="btn btn-2 is-focus">In focus</span></p>
          </div>
          <div>
            <h3 className="h4">Movement</h3>
            <p className="muted">Things move once, for a reason, and stop. With reduced motion they do not move at all.</p>
            <Speeds list={[{ token: 't-1', name: '160 ms', use: 'Presses, colour changes' }, { token: 't-2', name: '320 ms', use: 'Panels, small moves' }, { token: 't-3', name: '720 ms', use: 'The level beside a chosen step' }]} />
          </div>
        </div>
      </section>

      <section className="section wrap">
        <div className="grid">
          <h2 className="h2 des-t">Pictures</h2>
          <p className="des-b">The moving scenes and their stills come from the same 3D models. These notes are what a photographer needs to replace a still without changing a layout. One picture is still missing: a hand pouring in water.</p>
        </div>
        <ul className="shots">
          {SHOTS.map((s) => (
            <li key={s.pic}>
              <span className="shots-p"><Pic name={s.pic} alt="" sizes="(min-width: 1024px) 24vw, 46vw" /></span>
              <h3 className="h4">{s.name}</h3>
              <p className="small muted">{s.how}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
