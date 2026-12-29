# 6. Tests

Run on 29 December 2026 on finished production builds, on one Mac, in Chrome 159. The layout check and the order and farm forms were repeated in WebKit, the engine inside Safari. All names and numbers sent were made up.

**Every test that could be run passed. What could not be run is listed in [6.7](#67-could-not-be-run).**

## 6.1 The acceptance tests from the brief

| The brief asks | How it was tested | Result |
| --- | --- | --- |
| A first-time visitor sees the desk plant first and finds a valid plant and casing without entering home gardens | From the main button on the homepage to a filled list. The test fails if any garden page opens. In Arabic and Urdu: choose, add, send, confirmation. An impossible finish is flagged and cannot be added | Passed |
| A gift buyer sees exactly what arrives. A company can ask for a bulk quotation | The contents are listed, the gift choice and note survive a reload. The company form refuses empty answers, shows a failure, keeps the answers and goes through on the second try | Passed. The contents are still a plan the client has to confirm |
| A household compares 12 and 30, tells included from paid, and changes model without keeping invalid choices | Two questions lead to the 12, the 30 or "neither", each with a reason. Starters stop at the number included. Moving from 30 to 12 keeps what fits and names what does not | Passed |
| A returning owner finds pods, plant food or seeds from the navigation | From the About page, on desktop and phone: open the panel, pick the system, search, add. An unconfirmed fit stays visible, says so and cannot be added | Passed |
| A farm operator sends a full enquiry in each language, without a checkout. Success, failure and retry | English, Arabic and Urdu: empty form refused in that language, Arabic digits accepted, failure shown with every answer kept, sent on the second try. No cart on the page | Passed |
| Changing language keeps the choices. Arabic and Urdu stay readable on small screens. Keyboard, reduced motion and slow lines work | From English to Arabic the choice, the list and the place on the page stay. Small screens in [6.3](#63-layout-and-accessibility). Keyboard from the skip link to closing a panel. Reduced motion in [6.2](#62-customer-journeys). Slow lines in [6.4](#64-slow-connection) | Passed |
| Checkout, stock, delivery rules, notifications, analytics, administration | Requests and measuring in [6.5](#65-requests) and [6.6](#66-measuring). The rest is not enabled | Partly, see [6.7](#67-could-not-be-run) |

## 6.2 Customer journeys

`npm run test:journeys` walks through the site like a visitor, each time with a clean browser.

| Run | Passed |
| --- | --- |
| Normal | 26 of 26 |
| With reduced motion | 26 of 26 |
| Live mode with no address for requests, in three languages | 3 of 3. The page says nothing was sent and keeps the text. It shows no success message |

Besides the tests above, they cover: ordering the same things again, addresses that do not exist, a browser without scripts, a choice tapped before the page is ready, data saver, search data, and the request service itself (broken data, robots, too many messages).

## 6.3 Layout and accessibility

`npm run test:layout` opens 26 addresses in three languages. It looks for sideways scrolling, cut-off or overlapping words, missing pictures, weak contrast, small targets, controls without a name, skipped headings, wrong reading direction and script errors.

| Run | Widths | Pages | Problems |
| --- | --- | --- | --- |
| Normal | 360, 390, 768, 1024, 1440 | 390 | 0 |
| Reduced motion | 390, 1440 | 156 | 0 |
| Browser text size at 200% | 390, 1024 | 156 | 0 |
| All text doubled | 390, 1024 | 156 | 0 |
| WebKit | 360, 390, 768, 1024, 1440 | 390 | 0 |

The WebKit run was also tried on a page broken on purpose, to be sure it notices. Words that stand on pictures are measured separately, see [5.3](05-visual-review.md#53-reading).

## 6.4 Slow connection

A weak mobile line was imitated: 700 kbit/s with 0.3 s delay, first visit, nothing stored.

| Homepage on a phone | Words visible | Page answers to taps | Fonts loaded |
| --- | --- | --- | --- |
| English | 1.5 s | 4.9 s, was 7.0 s | 118 KB, was 431 KB |
| Arabic | 1.5 s | 5.3 s, was 7.1 s | 176 KB, was 443 KB |
| Urdu | 1.3 s | 5.4 s | 262 KB |

- Nothing jumps while the page loads.
- A choice tapped before the page answers is kept and counts.
- When the browser reports a slow line or data saver, the opening becomes still pictures with the same words. Safari does not report this, so an iPhone always gets the moving opening.
- Someone who jumps straight to "What happens in the soil" can read at once. The drawing follows after 5.7 s on this line (8.1 s at first) and after half a second at 4 Mbit/s.

## 6.5 Requests

Requests went to a test receiver on the same computer.

- Orders, company quotations, farm enquiries and general questions each reached their own address.
- Each one carries a reference, the visitor's language, the consent wording they saw, and the time.
- After five messages in a minute from one address, the page asks the visitor to wait, in their language. A minute later the same form goes through.
- The support form was sent in all three languages, after the empty form was refused.
- In WebKit, an order and a farm enquiry were sent in all three languages.

## 6.6 Measuring

Six moments are announced for an analytics tool: a configuration started, a product added, garden models compared, supplies searched, an order repeated, a request sent. The test checks that each is announced at the right moment, that a refused form does not count as sent, and that no name, phone number, city or search word is passed on. No tool is connected.

## 6.7 Could not be run

| Test | Why | What it needs |
| --- | --- | --- |
| Online payment | Switched off. Oman asks for a selling licence and a licensed payment provider, and no price is confirmed | Licence, provider, prices |
| Stock and delivery rules | There is no stock or delivery data yet. The site says so | The client's data |
| Real notifications | Requests reached a test receiver, not a mailbox or WhatsApp | An address for each team |
| Analytics reports | No tool has been chosen | A choice |
| Administration | The site has no back office. Requests arrive as messages, and words and products are changed in files | A decision whether one is wanted |
| Real phones and tablets | None was at hand, and the iPhone simulator on this Mac is not set up. Screens were imitated | An iPhone, an older Android phone, a tablet |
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
