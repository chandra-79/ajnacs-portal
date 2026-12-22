---
title: "Internationalization as Architecture: Messages, Time, and Locale"
description: "Separate language from business data, build contextual message templates, test bidirectional layouts, and measure locale readiness honestly."
date: 2027-07-26
tags: ["Programming", "Developer Experience", "Product Engineering", "Architecture"]
format: article
---

Internationalization is often treated as a translation task: swap the strings and ship the locale. That is why adding it late is so expensive. The strings are only the visible part. A codebase that grew up in one language usually also has:

- sentences built from fragments that only work in English
- layouts that assume a text width and a reading direction
- dates that assume one calendar and one time zone
- sorting that assumes the English alphabet
- name fields that assume a first and a last name
- a database holding formatted text where it should hold plain values

The habits that prevent this cost little at the start and a great deal later. They are worth adopting even when no second language is planned.

## Strings: the hard part is grammar

Moving text into resource files is the easy part. The harder part is letting each message follow its own language's grammar. **Do not build sentences by joining fragments.** `"You have " + count + " new " + itemType` fixes English word order in code and gives translators pieces they cannot use. Write complete messages with named placeholders instead.

Placeholders alone are not enough, because **plural rules vary widely**. English has two forms, Russian and Arabic have more, and Japanese has one. **ICU MessageFormat** handles this with `{count, plural, one {...} other {...}}`, which follows the plural rules published for each locale. A hand-written `count === 1` check is wrong in many languages. The format also covers grammatical gender and dates or numbers inside a sentence.

Three habits support this:

- **Keep message keys stable.** Renaming a key orphans its translations.
- **Give translators context.** "Archive" the noun and "Archive" the verb are translated differently, so attach a note or a screenshot.
- **Keep every user-visible string in the resource files,** and enforce it with a lint rule in CI. Strings hide in error messages, emails, push notifications, validation feedback and API error bodies. If you miss those, the product speaks English exactly when it fails.

## Formats, sorting and layout

Several things besides text depend on the locale:

- **Dates, numbers and currency.** 1.234,56 and 1,234.56 are the same amount, and the currency symbol moves too. *Store plain values and format them on display.* Keep amounts as decimals with a currency code, never as text such as "$1,234.56". Format with the platform's own locale data: `Intl` in JavaScript, ICU elsewhere.
- **Sorting and search.** Where "ä" belongs differs by language, and Chinese can be sorted by pinyin or by stroke. Database collation and search analyzers are locale decisions.
- **Text handling.** Cutting a string by bytes or UTF-16 units can split an emoji or an accented character. Truncate by grapheme, and choose a normalization rule for each field.
- **Names and addresses.** Some people have one name, and family names can come first. A form that insists on first name, last name and a five-digit ZIP code only works in one country. Use looser fields and a display template for each locale.

Layout needs attention as well:

- **Right-to-left text.** Use logical CSS properties (`margin-inline-start` rather than `margin-left`) from the beginning. Adding them later means auditing every component.
- **Text length.** Translations can be much longer or shorter than the source, so buttons and labels must cope.
- **Pseudo-localization in CI.** A fake locale with accented, lengthened, bracketed text reveals hard-coded strings, joined sentences and overflow before you hire a translator. It is one of the cheapest tests available.

## Run translation like a delivery pipeline

At scale, localization works like continuous delivery:

- Resource files go to a translation management system when code merges, and translations come back as reviewed pull requests.
- **Each locale has a completeness check at release.** A missing translation falls back to the source language and is recorded. Users never see a blank or a raw key.
- **Machine translation gets human review.** Its typical failure is a sentence that reads well and says the wrong thing. Use a glossary for your domain, and a native reviewer for legal, billing and safety text. Measure the saving with review time included.

Once live, track error rates and conversion by locale, because a flow that is broken only in Japanese disappears in an overall average. Check caching too. If the cache key ignores language, French users can be served German pages.

Seen this way, internationalization buys an option: you can enter a market for the cost of translation instead of the cost of re-engineering. Estimate what the groundwork costs for your product, and compare it with finding each assumption later, one customer complaint at a time.

## Separate language, region, currency, and time zone

A locale is not a complete profile of a person. Someone may read English, live in India, pay an invoice in euros, and manage a service running in a different time zone. Store the preferences and business facts that the application needs rather than deriving them all from an IP address or one language tag. Provide a visible way to override an automatically suggested language.

Distinguish an instant from a civil date and a recurring local-time rule. A completed event can be represented as an instant. A birthday is usually a calendar date, not midnight UTC. “Run at 09:00 every business day in this office” needs a named time zone and rules for calendar exceptions and daylight-saving transitions. Converting everything to UTC does not by itself preserve these different meanings.

Currency is similarly separate from presentation locale. A German-language page can show a USD amount using German formatting. Preserve the currency code and precise numeric representation, then format for display. Parsing a formatted string by removing commas and currency symbols is unsafe when separators have different meanings. Validate input with the intended locale and show a clear interpretation before a financially significant action.

## A hypothetical release-readiness worksheet

Imagine a fictional product with 120 source messages in a defined release scope. Locale A has 120 reviewed translations, locale B has 108, and locale C has 90. The chart shows these three counts. Completion is 100%, 90%, and 75% respectively, calculated as reviewed messages divided by 120. These synthetic numbers illustrate a worksheet, not the quality of any real language team.

The count alone is insufficient. If locale B's missing 12 messages all occur in payment failure recovery, its 90% completion does not establish that the purchase journey is ready. Track message criticality and journey coverage separately. A translated message can also be incorrect, inaccessible, or clipped. “Reviewed” should mean a documented linguistic and contextual check, not merely a nonempty value in a resource file.

Keep the denominator tied to the release's source-message revision. If a developer changes the meaning of an existing message without changing its key, an old translation may remain present but become invalid. Mark translations stale when their source meaning changes, preserve reviewer context, and distinguish missing, untranslated, stale, and approved states. This makes progress reproducible across releases.

## Design messages as units of meaning

A complete message template gives a translator control over word order and grammar. Supply named placeholders with descriptions and examples: whether an amount already includes currency formatting, whether a name is user-entered, and whether a number is a count or a label. Never ask a translator to infer that `{value}` means minutes remaining in a payment session.

Plural categories depend on locale and on how the number is represented. Do not assume every language needs exactly a singular and plural branch, or that numeric values ending in one all behave alike. Test the relevant categories using the message library and locale data in the deployed runtime. Pin or record those versions because formatting and locale data can evolve independently of application code.

Keep machine-readable error identifiers stable while localizing user-facing descriptions. A client should branch on a documented code, not on an English sentence that may change. Provide translator guidance for errors so an instruction to retry does not imply that an unsafe operation can be repeated. Security-sensitive messages may intentionally avoid revealing whether an account exists; localization must preserve that behavior.

Rich text needs controlled structure. Do not concatenate translated fragments around HTML tags, and do not render arbitrary translator content as trusted markup. Use the framework's safe rich-message mechanism or explicit supported components. Escaping and output-context handling still apply to interpolated user content, even when the surrounding template was reviewed.

## A focused internationalization lab

Create a small order-summary page containing a customer name, quantity, monetary amount, date, long button label, validation error, and a table with a narrow viewport. Use synthetic data including a mononym, accented characters, combining marks, emoji sequences, and mixed right-to-left and left-to-right text. These fixtures should test representation rather than stereotype a culture.

Run the page with a source locale, an expanded pseudo-locale, and a right-to-left configuration. Check layout, focus order, visible and accessible labels, truncation, and copying. Logical CSS properties help with directional layouts, but not every icon should mirror: a directional navigation arrow and a brand symbol have different meanings. Review the actual design rather than flipping the entire interface mechanically.

For mixed-direction text, isolate embedded values such as account identifiers when appropriate. A string can display punctuation or digits in an unexpected visual order even when its underlying characters are correct. Prefer the platform's direction-aware markup for HTML and use Unicode controls carefully when markup is unavailable. Include copied text and screen-reader output in review, because a visually plausible screenshot is not the only outcome.

Exercise date and number entry in at least two configured locales. Submit a value whose separators are ambiguous and verify the system does not silently reinterpret it. Test a local-time scheduling rule around a time-zone transition using a fixed fixture and explicit expected behavior for nonexistent or repeated times. This is a business-rule test, not merely a formatter snapshot.

## Search, caching, and fallback need explicit policies

Preserve original user-entered text where required, and choose normalization for each comparison purpose. Applying one transformation indiscriminately to names, identifiers, passwords, and search text can change meaning or weaken controls. A search index may need language-specific analysis and a display field that retains the original spelling. Database uniqueness rules and user-visible equivalence should be documented together.

Choose locale fallback deliberately. A missing regional translation might fall back to a related language resource or to the source language, depending on product policy. Show usable content and collect missing-key telemetry without exposing raw internal keys to readers. Do not let fallback conceal an incomplete critical journey indefinitely.

Cache keys must represent the dimensions that select the response. If a locale is in the URL, that may be the primary cache dimension; if negotiation uses a header, the response and intermediary policy must reflect that behavior. Avoid casually varying on every cookie or full language-header string, which can fragment caches. Private account preferences also need appropriate privacy-aware cache handling.

The durable deliverable is a small set of explicit contracts: what each stored value means, how messages are reviewed, how locale is selected, and which journeys were tested. Those contracts make expansion to another market a controlled product change instead of a hunt for hidden assumptions.

## Further reading and source boundaries

- [Unicode ICU: formatting messages](https://unicode-org.github.io/icu/userguide/format_parse/messages/)
- [Unicode CLDR: plural rules](https://cldr.unicode.org/index/cldr-spec/plural-rules)
- [W3C: bidirectional text controls](https://www.w3.org/International/questions/qa-bidi-unicode-controls)
- [ECMA-402: internationalization API specification](https://tc39.es/ecma402/)
