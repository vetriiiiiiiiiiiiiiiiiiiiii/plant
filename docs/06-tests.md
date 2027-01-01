# 6. Tests

Run on 29 December 2026 on finished production builds, on one Mac, in Chrome 159. The layout check and the order and farm forms were repeated in WebKit, the engine inside Safari. All names and numbers sent were made up.

**Every test that could be run passed. What could not be run is listed in [6.7](#67-could-not-be-run).**


**Latest run, 1 January 2027, with the falaj and the star gate on the front page:** 48 of 48 journeys pass, normally and with reduced motion, and 3 of 3 without an inbox. The layout check found nothing on 390 page views in Chrome, nor on the front page with doubled text or reduced motion. Contrast was measured at 15 places of the ride on five screens, 597 texts, and never fell below the limit. Both worlds together ran at 59 to 60 pictures a second, also with the processor slowed six times; the longest single gap was 50 ms. A weak graphics chip was not imitated in this run. WebKit was last checked on 31 December, before this page. Not tested: real phones, Firefox, screen readers.

## 6.1 The acceptance tests from the brief

The brief was written before the two real products were known. Its tests were carried over to them: the C03 is the desk product, the C08 the home product, and "12 or 30" became "C03 or C08".

| The brief asks | How it was tested | Result |
| --- | --- | --- |
| A first-time visitor sees the desk product first and makes a valid choice without entering the home product | From the main button on the homepage to a filled list. The test fails if a C08 page opens. In Arabic and Urdu: choose, add, send, confirmation. A plant that is not confirmed for the C03 stays visible, says so and cannot be chosen | Passed |
| A gift buyer sees exactly what arrives. A company can ask for a bulk quotation | The contents are listed, the gift choice and note survive a reload. The company form refuses empty answers, shows a failure, keeps the answers and goes through on the second try | Passed. The contents are still a plan the client has to confirm |
| A household compares both products, tells included from paid, and changes product without keeping invalid choices | Two questions lead to the C03, the C08 or "neither", each with a reason. Moving from the C08 to the C03 keeps what fits and names what does not | Passed |
| A returning owner finds pods, plant food or seeds from the navigation | From the About page, on desktop and phone: open the panel, pick the product, search, add. An unconfirmed fit stays visible, says so and cannot be added | Passed |
| A farm operator sends a full enquiry in each language, without a checkout. Success, failure and retry | English, Arabic and Urdu: empty form refused in that language, Arabic digits accepted, failure shown with every answer kept, sent on the second try. No cart on the page | Passed |
| Changing language keeps the choices. Arabic and Urdu stay readable on small screens. Keyboard, reduced motion and slow lines work | From English to Arabic the plants, the list and the place on the page stay. Small screens in [6.3](#63-layout-and-accessibility). Keyboard from the skip link to closing a panel. Reduced motion in [6.2](#62-customer-journeys). Slow lines in [6.4](#64-speed) | Passed |
| Checkout, stock, delivery rules, notifications, analytics, administration | Requests and measuring in [6.5](#65-requests) and [6.6](#66-measuring). The rest is not enabled | Partly, see [6.7](#67-could-not-be-run) |

## 6.2 Customer journeys

`npm run test:journeys` walks through the site like a visitor, each time with a clean browser.

| Run | Passed |
| --- | --- |
| Normal | 31 of 31 |
| With reduced motion | 31 of 31 |
| Live mode with no address for requests, in three languages | 3 of 3 |

Besides the tests above, they cover: the change from page to page on desktop and phone, the moving scenes (they follow every choice, tell the growing story, can be stopped, and take over from the still picture without a blink), ordering the same things again, addresses from earlier versions, addresses that do not exist, a browser without scripts, a choice tapped before the page is ready, data saver, search data, and the request service itself (broken data, robots, too many messages).

With reduced motion the same journeys check the opposite: nothing moves, no 3D files are loaded, the pictures still follow the choice, and buttons for moving views are gone.

## 6.3 Layout and accessibility

`npm run test:layout` opens 25 addresses in three languages. It looks for sideways scrolling, cut-off or overlapping words, missing pictures, weak contrast, small targets, controls without a name, skipped headings, wrong reading direction and script errors.

| Run | Widths | Page views | Problems |
| --- | --- | --- | --- |
| Normal | 360, 390, 768, 1024, 1440 | 375 | 0 |
| Reduced motion | 390, 1440 | 150 | 0 |
| Browser text size at 200% | 390, 1024 | 150 | 0 |
| All text doubled | 390, 1024 | 150 | 0 |
| Live mode, English and Arabic | 390, 1440 | 100 | 0 |
| WebKit | 360, 390, 768, 1024, 1440 | 375 | 0 |

Words that stand on pictures are measured separately, see [5.3](05-visual-review.md#53-reading).

## 6.4 Speed

**Drawing.** Weak phones were imitated by making every picture take as long as its number of points asks for.

| Device | Pictures a second | Sharpness |
| --- | --- | --- |
| This Mac, 1440 px at double sharpness, every opening | 60, one picture takes 2 to 4 ms | Full |
| Processor slowed four times, phone size | 60 | Full |
| Imitated old phone (28 ms per million points) | 60 after one second | Lowered, then raised again |
| Imitated poor phone (70 ms per million points) | About 40 after one second | Lowered |
| No graphics chip | Still picture | Full |

A real weak phone has not been tried, see [6.7](#67-could-not-be-run).

**The homepage ride**, scrolled through in 12 seconds: 60 pictures a second in every chapter on this Mac and with the processor slowed four times. On the imitated old and poor phones 55 to 60, at lowered sharpness.

**From page to page**, phone size, with the processor at full speed, slowed four and six times: the screen stands still for 0.04, 0.07 and 0.1 seconds, then the water rises at 60 pictures a second in all three.

**Loading**, homepage, first visit, nothing stored:

| Line | Words | Picture | Moving |
| --- | --- | --- | --- |
| 700 kbit/s, 0.3 s delay | 1.6 s | 5.4 s | 9.3 s |
| 1.6 Mbit/s, 0.15 s delay | 0.9 s | 2.2 s | 4.0 s |
| 10 Mbit/s, 0.04 s delay | 0.2 s | 0.4 s | 0.8 s |

- The words never wait for the scene. The picture comes next, then the live view takes over from it without a jump.
- When the browser reports a slow line or data saver, the scenes stay pictures. Safari does not report this, so an iPhone always gets the live view.
- A choice tapped before the page answers is kept and counts.

## 6.5 Requests

Requests went to a test receiver on the same computer.

- Orders, company quotations, farm enquiries and general questions each reached their own address.
- Each one carries a reference, the visitor's language, the consent wording they saw, and the time.
- After five messages in a minute from one address, the page asks the visitor to wait, in their language. A minute later the same form goes through.
- The support form was sent in all three languages, after the empty form was refused.
- In WebKit, an order for the C03 and a farm enquiry were sent in all three languages.
- Without an address for requests, a live site says that nothing was sent and keeps the text. It shows no success message.

## 6.6 Measuring

Six moments are announced for an analytics tool: a configuration started, a product added, products compared, supplies searched, an order repeated, a request sent. The test checks that each is announced at the right moment, that a refused form does not count as sent, and that no name, phone number, city or search word is passed on. No tool is connected.

## 6.7 Could not be run

| Test | Why | What it needs |
| --- | --- | --- |
| Online payment | Switched off. Oman asks for a selling licence and a licensed payment provider, and no price is confirmed | Licence, provider, prices |
| Stock and delivery rules | There is no stock or delivery data yet. The site says so | The client's data |
| Real notifications | Requests reached a test receiver, not a mailbox or WhatsApp | An address for each team |
| Analytics reports | No tool has been chosen | A choice |
| Administration | The site has no back office. Requests arrive as messages, and words and products are changed in files | A decision whether one is wanted |
| Real phones and tablets | None was at hand, and the iPhone simulator on this Mac is not set up. Screens and weak chips were imitated | An iPhone, an older Android phone, a tablet |
| Firefox | Not opened | An hour |
| Screen readers | Names, order and structure were checked by script, not by listening | A session with VoiceOver in three languages |
| Arabic and Urdu wording | No native reader has gone through it | Two reviewers |
| The final host, many visitors at once | Everything ran on one computer | The first deployment |

## 6.8 Run them again

```bash
npm run dev               # in one window
npm run test:journeys     # in another
npm run test:layout
```

The tests use the Chrome that is already installed. The first run is slower, because the development server prepares each page when it is first opened.

To test a finished build instead, start it with an address for requests and `ENQUIRY_ALLOW_SIMULATE=1`. Without that setting the "failure, then retry" tests cannot make the service fail. Never set it on the public site.
