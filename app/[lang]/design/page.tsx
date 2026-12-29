import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getDictionary } from '@/dictionaries';
import { FINISHES, SAMPLE_PRICES, configCode, DEFAULT_CONFIG } from '@/lib/catalogue';
import { comma, fill, money, stop } from '@/lib/format';
import { locales, localeMeta, type Locale } from '@/lib/i18n';
import { SITE } from '@/lib/site';
import Directions, { Measured, Palette, Speeds, type Direction, type FrameCopy, type Pair } from '@/components/site/Directions';
import Pic from '@/components/site/Pic';
import '@/styles/design.css';

/** For the owner and the team. Hidden from search, and switched off on a normal live site. */
export const metadata: Metadata = { title: 'Design directions | Project MT', robots: { index: false, follow: false } };

const LIST: Direction[] = [
  {
    key: 'a',
    name: 'Executive interior',
    pick: 'Recommended, and built',
    text: [
      { k: 'What it tells a buyer in Oman', v: 'This belongs in my office. One plant on a stone desk, low sun, and bare mountains through a small window. The coffee cup gives away its size at once.' },
      { k: 'What it needs', v: 'Two rooms shot from one camera, so the office can become a home without the pot moving. Photographs of the finished pot should replace these renders.' },
      { k: 'On a phone', v: 'The room is rebuilt upright, not cropped. The words stand on the wall and the pot on the desk below them.' },
      { k: 'Right to left', v: 'The pot moves from 65% to 35% of the width and the words start at the right edge. The picture is never mirrored.' },
    ],
  },
  {
    key: 'b',
    name: 'Studio surface study',
    text: [
      { k: 'What it tells a buyer in Oman', v: 'This is carefully made. Only the casing, the seam and the water line are left, and the headline sits on that line. It says least about where the plant would live.' },
      { k: 'What it needs', v: 'The final casing in hand. At this size every tool mark shows, so a prototype will not do.' },
      { k: 'On a phone', v: 'The crop tightens to the rim and the water line. The words move to plain ground underneath.' },
      { k: 'Right to left', v: 'The two halves of the headline change sides. The pot stays in the middle.' },
    ],
  },
  {
    key: 'c',
    name: 'A small act of care',
    text: [
      { k: 'What it tells a buyer in Oman', v: 'Looking after it is three small steps: lift, fill, return. It calms someone who worries about killing plants, but a person choosing a gift meets a chore first.' },
      { k: 'What it needs', v: 'A working cartridge, and one locked camera for all three pictures.' },
      { k: 'On a phone', v: 'The first step is large, the other two sit side by side below it.' },
      { k: 'Right to left', v: 'The steps run from the right. Each picture stays exactly as it was taken.' },
    ],
  },
];

const GROUPS = [
  { title: 'Plaster, the ground', items: [{ token: 'paper', name: 'Paper', use: 'Pages' }, { token: 'paper-2', name: 'Paper 2', use: 'Bands, hover' }, { token: 'paper-3', name: 'Paper 3', use: 'Picture beds' }, { token: 'line', name: 'Line', use: 'Dividers' }, { token: 'edge', name: 'Edge', use: 'Field and button borders' }] },
  { title: 'Ink, the words', items: [{ token: 'ink', name: 'Ink', use: 'Text' }, { token: 'ink-2', name: 'Ink 2', use: 'Second text' }] },
  { title: 'Moss, the farm and the soil', items: [{ token: 'moss', name: 'Moss', use: 'Dark sections' }, { token: 'moss-2', name: 'Moss 2', use: 'Bands on moss' }, { token: 'moss-line', name: 'Moss line', use: 'Dividers on moss' }, { token: 'on-moss', name: 'On moss', use: 'Text on moss' }, { token: 'on-moss-2', name: 'On moss 2', use: 'Second text on moss' }] },
  { title: 'Water, only ever a level', items: [{ token: 'water', name: 'Water', use: 'Level line, focus' }, { token: 'water-hi', name: 'Water light', use: 'Level line on moss' }] },
  { title: 'One action colour', items: [{ token: 'act', name: 'Lemon', use: 'The main button' }, { token: 'act-2', name: 'Lemon 2', use: 'Button hover' }] },
  { title: 'Something needs a look', items: [{ token: 'warn', name: 'Clay', use: 'Errors, with words' }, { token: 'warn-hi', name: 'Clay light', use: 'Errors on moss' }] },
];
const PAIRS: Pair[] = [
  { on: 'paper', fg: 'ink', what: 'Text on paper', need: 4.5 },
  { on: 'paper', fg: 'ink-2', what: 'Second text on paper', need: 4.5 },
  { on: 'paper-2', fg: 'ink-2', what: 'Second text on a band', need: 4.5 },
  { on: 'paper', fg: 'warn', what: 'Error text on paper', need: 4.5 },
  { on: 'paper-2', fg: 'warn', what: 'Error text on a band', need: 4.5 },
  { on: 'act', fg: 'ink', what: 'Main button', need: 4.5 },
  { on: 'act-2', fg: 'ink', what: 'Main button, hover', need: 4.5 },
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

/** Every picture on the site, with how it was taken. The same settings brief the photographer later. */
const SHOTS: { pic: string; name: string; how: string }[] = [
  { pic: 'hero/office', name: 'Desk, office', how: '54 mm, f/2.7. Low sun from behind on the left. Wall kept empty for words on both sides. Wide and upright.' },
  { pic: 'hero/home', name: 'Desk, home', how: 'Same camera, same pot, same place in the frame. Soft light through a curtain. Wide and upright.' },
  { pic: 'hero/close', name: 'The water line', how: '54 mm, moved in to about 60 cm, f/6.3. Pot on one side, plain ground on the other for a label.' },
  { pic: 'hero/lifted', name: 'Cartridge out', how: 'The same shot, camera raised as the cartridge leaves the rim. 72 frames, wide and upright.' },
  { pic: 'care/2', name: 'Lift, fill, return', how: '62 mm, f/3.4, locked for three pictures. 4:5.' },
  { pic: 'selector/zz-round-stone', name: 'Every pot', how: '80 mm, sharp throughout, no background. One softbox and two dark cards. 21 pots, same light, on light and dark ground.' },
  { pic: 'guide/tabletop-1', name: 'The box opened', how: '50 mm, f/2.6. Warm room light. 4:5.' },
  { pic: 'gift/row', name: 'One for each desk', how: '46 mm, f/2.4. A row of pots running out of focus.' },
  { pic: 'gardens/pair', name: 'Both gardens', how: '50 mm, f/9, straight on, both to the same scale.' },
  { pic: 'supplies/pods', name: 'Supplies', how: '92 mm, f/16. One light from the left, plain ground. Square.' },
  { pic: 'guide/gardens-3', name: 'Guides', how: '47 to 66 mm, f/4 to f/9. Each step from where your own eyes would be.' },
  { pic: 'surface/wide', name: 'Surface study', how: '62 mm, f/4. Grey studio, light raking across the casing. Wide and upright.' },
];

export default async function Design({ params }: { params: Promise<{ lang: Locale }> }) {
  const { lang } = await params;
  if (!SITE.reviewTools) notFound();
  if (lang !== 'en') redirect('/en/design');
  const dict = Object.fromEntries(locales.map((l) => [l, getDictionary(l)])) as Record<Locale, ReturnType<typeof getDictionary>>;
  const copy = Object.fromEntries(
    locales.map((l) => {
      const d = dict[l];
      const f: FrameCopy = { brand: d.meta.siteName, nav: [d.nav.tabletop, d.nav.gardens, d.nav.farms, d.nav.supplies, d.nav.support], l1: d.home.hero.l1, l2: d.home.hero.l2, sub: d.home.hero.sub, cta: d.home.hero.cta, second: d.home.hero.second, dir: localeMeta[l].dir };
      return [l, f];
    }),
  ) as Record<Locale, FrameCopy>;
  const en = dict.en;

  return (
    <div className="design">
      <header className="wrap grid des-head">
        <h1 className="h1">Three ways to open the site</h1>
        <div className="des-intro">
          <p className="lead">The same plant, the same words and the same button, composed three ways. Change the language to see each one read from the right.</p>
          <p className="muted">This page is for the team. It is hidden from search engines and does not exist on the live site.</p>
        </div>
      </header>

      <div className="wrap">
        <Directions
          copy={copy}
          list={LIST}
          pics={{
            a: <Pic name="hero/office" alt="" sizes="110vw" />,
            aTall: <Pic name="hero/office-port" alt="" sizes="(min-width: 1024px) 50vw, 200vw" />,
            b: <Pic name="surface/wide" alt="" sizes="110vw" />,
            bTall: <Pic name="surface/tall" alt="" sizes="(min-width: 1024px) 30vw, 90vw" />,
            c: [<Pic key="1" name="care/1" alt="" sizes="28vw" />, <Pic key="2" name="care/2" alt="" sizes="28vw" />, <Pic key="3" name="care/3" alt="" sizes="28vw" />],
          }}
        />
      </div>

      <section className="section wrap grid">
        <h2 className="h2 des-t">Why the office leads</h2>
        <div className="des-b">
          <p className="lead">The first question is “would I want this on my desk?”, and only this direction answers it. The other two are not lost. Scroll on and the camera moves in to the water line, which is the surface study. Then you lift the cartridge out, which is the act of care.</p>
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
          const c = DEFAULT_CONFIG;
          return (
            <div key={l} className="as wrap grid spec" lang={l} dir={localeMeta[l].dir}>
              <div className="spec-a">
                <Measured role="Display"><p className="h1">{d.home.hero.l1} {d.home.hero.l2}</p></Measured>
                <Measured role="Section title"><p className="h2">{d.home.close.title}</p></Measured>
                <Measured role="Lead"><p className="lead">{d.home.care.body}</p></Measured>
              </div>
              <div className="spec-b">
                <Measured role="Product title"><p className="h3">{d.cat.plants[c.plant].name}</p></Measured>
                <Measured role="Body"><p>{d.cat.casings[c.casing]}{comma(l)}{d.cat.finishes[c.finish].name}{stop(l)}{d.cat.finishes[c.finish].note}</p></Measured>
                <Measured role="Price"><p className="h4 num">{money(SAMPLE_PRICES.tabletop, l)}</p></Measured>
                <Measured role="Caption"><p className="small muted">{d.ui.sample}</p></Measured>
                <Measured role="Product code"><p className="small muted"><span className="code">{configCode(c)}</span></p></Measured>
                <Measured role="Count"><p>{fill(d.garden.count, { n: 4, max: 6 })}</p></Measured>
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
          <p className="des-b">The neutrals lean slightly green, so the leaves stay the greenest thing on the screen. Steps are even in lightness. Lemon marks the one thing to press.</p>
        </div>
        <Palette groups={GROUPS} pairs={PAIRS} />
      </section>

      <section className="section band">
        <div className="wrap">
          <div className="grid">
            <h2 className="h2 des-t">Four finishes, one light</h2>
            <p className="des-b">Each finish stands on light and on dark ground. Camera, light and white balance are locked, so the only difference is the material.</p>
          </div>
          <ul className="fins">
            {FINISHES.map((f) => (
              <li key={f}>
                <span className="fin-pair">
                  {(['light', 'dark'] as const).map((s) => (
                    <span key={s} className="fin" data-s={s}>
                      <Pic name={`selector/plate-${s}`} alt="" sizes="60vw" className="fin-plate" />
                      <Pic name={`selector/zz-round-${f}`} alt={`${en.cat.finishes[f].name}, ${s} ground`} sizes="(min-width: 1024px) 34vw, 80vw" className="fin-pot" />
                    </span>
                  ))}
                </span>
                <h3 className="h4">{en.cat.finishes[f].name}</h3>
              </li>
            ))}
          </ul>
        </div>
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
            <Speeds list={[{ token: 't-1', name: '160 ms', use: 'Presses, colour changes' }, { token: 't-2', name: '320 ms', use: 'Panels, small moves' }, { token: 't-3', name: '720 ms', use: 'A new finish rising up the pot' }]} />
          </div>
        </div>
      </section>

      <section className="section wrap">
        <div className="grid">
          <h2 className="h2 des-t">Shot list</h2>
          <p className="des-b">Every picture is a render today. These settings are what a photographer needs to replace each one without changing a layout. One picture is still missing: a hand lifting the cartridge. It needs the finished sample.</p>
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
