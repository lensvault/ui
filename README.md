# @lensvault/ui

Shared design system for LensVault and tedbarrett.me, installed from GitHub at a pinned tag.

It holds the theme tokens and the shared controls (Button, Card, Field, Table and so on), styled with CSS modules that take every colour from the theme. Each site defines its own light and dark theme in TypeScript. Nothing goes on npm.

## Using it in a site

1. Install it at a tag:

   ```sh
   pnpm add github:lensvault/ui#v0.15.0
   ```

   (`npm install github:lensvault/ui#v0.15.0` works the same way.)

2. Define the site's theme. A missing token is a type error:

   ```ts
   import { defineTheme } from "@lensvault/ui";

   export const theme = defineTheme({
     light: { bg: "#f7f7f5", ink: "#1b1f25" /* every other token */ },
     dark: { bg: "#13161a", ink: "#e6e8eb" /* every other token */ },
   });
   ```

3. Put the theme's CSS variables and the components' stylesheet in `<head>`:

   ```tsx
   import { themeCss } from "@lensvault/ui";
   import "@lensvault/ui/styles.css";

   <style>{themeCss(theme)}</style>;
   ```

   The theme follows the system's light or dark setting. Setting `data-theme="light"` or `data-theme="dark"` on `<html>` overrides it; any other value, or none, follows the system.

4. Use the components, and `vars` for anything drawn in JavaScript:

   ```tsx
   import { Button, Card, varNames, vars } from "@lensvault/ui";

   <Card heading="Lenses">
     <Button variant="primary">Compare</Button>
   </Card>;

   context.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue(
     varNames.accent,
   );
   ```

   `vars.accent` is `var(--lv-accent)`, for inline styles and SVG. `varNames.accent` is `--lv-accent`, for reading the current value. Canvas code reads the value and redraws when the theme changes.

`Field` labels a `TextInput`, `TextArea` or `Select` inside it and ties its hint and error to it. The control always takes the field's id, and any `id` set on it is ignored; to choose the id, set it on `Field` (`<Field id="lens-name" label="Name">`). Outside a `Field`, a control keeps its own `id`. For any other control, pass a function as its children: it gets `{ id, describedBy }` to put on the control.

`Link` and `Button` with `href` open every absolute `http` or `https` URL (including `//host/...`) in a new tab, and every other link in the same tab. Link to pages on the same site with relative paths (`/lenses`), never full URLs, so they stay in the tab.

Links inside a site go through its router. `Link` is a plain `<a>`; wrap the router's own link with `className={linkClassName}` to get the same look.

Links have two looks, and both are always underlined:

| Where                             | Look                                                                                      | `Link`            | Router link                      |
| --------------------------------- | ----------------------------------------------------------------------------------------- | ----------------- | -------------------------------- |
| In a sentence                     | Bold, underlined in the accent colour                                                     | (default)         | `className={linkClassName}`      |
| Lists, tables, breadcrumbs, menus | Ink text with a thin `muted` underline that turns ink on hover and focus, with focus ring | `variant="quiet"` | `className={quietLinkClassName}` |

The underline is what marks a link, so it never relies on colour alone (WCAG 1.4.1). A theme's `muted` must reach 3:1 contrast against `bg`, `surface` and `raised` (WCAG 1.4.11), because it draws the quiet underline and the Normal button's border.

Links navigate and buttons act. `Button` comes in four kinds, and none of them is a danger colour; removing things takes friction (a confirm, or typing to confirm) instead:

| `variant`          | Looks like                                       | Use for                                                                     |
| ------------------ | ------------------------------------------------ | --------------------------------------------------------------------------- |
| `primary`          | Filled in the accent colour                      | The one main action on a page (at most one), and a modal's confirm          |
| `normal` (default) | Outlined in `muted`, no fill                     | Every other action                                                          |
| `link`             | Bold text, no box, underlined on hover           | Minor actions and actions in table rows; it adds no height to the row       |
| `icon`             | The icon only; `label` names it and is a tooltip | Common, obvious actions only: close, previous and next, the watch eye, copy |

`FilePicker`'s button is Primary; pass `variant="normal"` when the page or modal has another main action.

```tsx
<Button variant="icon" label="Copy short link" onClick={copy}>
  <CopyIcon aria-hidden="true" />
</Button>
<Button disabled disabledReason="Nothing to save yet">Save</Button>
```

Labels are one or two words, verb first, with no articles or end punctuation ("Save", "Run once", "Add store"). A `link` button is never underlined at rest, which tells it apart from a link.

A disabled button says why, and the types enforce it: `disabled` needs `disabledReason`, so `<Button disabled>` alone doesn't compile, and an empty reason throws outside production and is left out in it, so the button is plainly disabled. Once the page has hydrated it stays focusable (`aria-disabled` rather than `disabled`), ignores clicks and form submits, and shows the reason as a tooltip on mouse hover, keyboard focus, and a touch or pen tap (an outside tap, blur or Escape hides it). Until then it is natively disabled, so a form can't submit early. The reason is also in the server-rendered HTML as visually hidden text that is the button's description for screen readers, and with scripting off (`@media (scripting: none)`) it shows beside the button, where no tooltip can. An icon button's `label` is its `aria-label`. Tooltips show in the top layer, so a `Card` doesn't clip them, and stay inside the window. Escape hides a visible tooltip until the pointer or focus leaves, and still reaches the page, so a dialog around the button closes too.

Every button is wrapped in the same `<span>`, styled `display: contents` so it adds no box: the button keeps its node and focus when it becomes disabled, with or without a reason, and a `link` button flows inside a paragraph. `className` always goes on the button or link itself.

`Toggle` takes `disabledReason` too. Give it one when the toggle is disabled only while its change saves, so it keeps focus and says why: `<Toggle disabled={saving} disabledReason="Saving" …>`. Without a reason, `disabled` is the browser's own, which drops focus.

`SegmentedControl` picks one of a few options, such as a filter. It is a group of radio buttons, so arrow keys move the choice and it works in a plain form without JavaScript:

```tsx
<SegmentedControl
  label="Mount"
  name="mount"
  options={[
    { value: "all", label: "All" },
    { value: "rf", label: "Canon RF" },
  ]}
  value={mount}
  onChange={setMount}
/>
```

Use a `Select` instead when there are too many options to fit on one line on a phone.

A card grid is `Columns` holding `Card`s: things browsed or acted on one at a time. Cards in a row share its height.

`Facts` shows name and value pairs, as a `<dl>` with the names on the left and the values on the right. `hidden: true` keeps a pair in the page but out of sight:

```tsx
<Facts
  facts={[
    { name: "Mount", value: "Canon RF" },
    { name: "Released", value: "2021" },
  ]}
/>
```

`Table` is for anything with rows of the same shape, or that grows:

```tsx
import { Table } from "@lensvault/ui";

<Table
  caption="Offers"
  items={offers}
  rowKey={(offer) => offer.id}
  columns={[
    { id: "store", header: "Store", cell: (offer) => offer.store },
    { id: "price", header: "Price", cell: (offer) => formatPrice(offer.price) },
  ]}
  childItems={(offer) => offer.otherOffers}
  expandLabel={(offer, others) => `Show ${others.length} more offers from ${offer.store}`}
/>;
```

- `childItems` makes a row expandable: a caret at its start shows its children under it, with the same columns and the first cell indented. Children are the same kind of thing as their parent; a row's details go in a modal or on its own page instead. One level only, and every `rowKey` is unique across parents and children. The caret is for the mouse; `expandLabel` describes the row to screen readers. Without it the description is "2 more rows".
- `expandFrom="cell"` moves the caret into the first column's cell, so rows keep no room for it at their start. The first column's `cell` gets a button as its second argument, only on a row that expands, and must show it: `cell: (lens, expandButton) => <>{lens.name} {expandButton}</>`. The button shows `expandLabel` with a small arrow, so word the label as text on the page ("2 other versions"). It is a real button, after the row in the tab order, and hidden without JavaScript. Children aren't indented; a line down their edge ties them to their parent, except in a window narrower than 600px, where they sit inside its card with no line.
- The table keeps which rows are open. To keep that in the site instead, such as to open the same rows when a visitor comes back, pass `expandedKeys`, a set of `rowKey`s, and put the set `onExpandedChange` gives you back into it at once, in the callback and not in a React transition (screen readers would hear nothing), as with any value you hold for a control: a row opens or closes only once you do. Keys of rows that aren't in `items` are allowed and kept. Pass the same set on the server and in the first render in the browser. `onExpandedChange` alone just reports changes.
- A table given `childItems` is one tab stop, whether or not any row it shows now has children, so its keys stay the same from one page or search to the next. ↑ and ↓ (and Home and End) move between rows, → expands, ← collapses or goes to the parent, Enter or Space toggles; when ← or → has nothing to do, it scrolls the table sideways. The controls of the focused row (links, buttons, fields, `summary`, editable text) come next in the tab order; those in other rows are taken out of it, including ones added later.
- A table given `childItems` is a treegrid to screen readers: each row says its level, its place among its siblings and, if it has children, whether it is expanded, and the table describes the arrow keys that do something. A table without `childItems`, or any table before JavaScript runs, is a plain table.
- The server's HTML has every row expanded. With JavaScript on, CSS hides the children until their row is expanded, so it hydrates collapsed; without it, every row shows, the carets are hidden and the table is a plain table.
- A table wider than its box scrolls inside it, with a fade at the cut edge and a visible scrollbar. The first column stays put, at most 70% of the box. A table never scrolls vertically inside itself: the page scrolls past every row, and the header scrolls away with them unless `stickyHeader` keeps it. When the table is the page's focus, make it one long table; when it isn't and shouldn't take much room, show a fixed number of rows and page with buttons (`Pagination`).
- `stickyHeader` keeps the column headings in view as the page scrolls past a long table. Set `--table-heading-top` on a parent to the height of anything already stuck above them, and give the page a `scroll-padding-top` that covers both, so a focused row isn't hidden behind them. Anything stuck above the table needs a `z-index` above 2, the headings' own. The headings start sticking once JavaScript has run and measured that the table fits; one too wide for its box scrolls sideways instead, without sticky headings. Rows stacked as cards in a narrow window have no headings to stick. Any box around the table that hides or scrolls its overflow holds the headings, so they scroll away with the page. A `Card` is one, and sets `--table-heading-top` to 0 so they stay above the first row; do the same on such a box of your own.
- In a window narrower than 600px, rows stack as cards, each cell labelled with its column header, and children sit inside their parent's card. A header that isn't a string needs a `label` on its column for this.
- Fades and sticky cells are painted in `--table-bg`, which is `bg` by default, `surface` inside a `Card` and `raised` inside a `Popover` or `Notice`. Other cells are transparent. Set it on a parent for any other background.
- `className` goes on the box around the table. This is a breaking change: in 0.4.1 and earlier it went on the `<table>`, so a site that styled the table through it has to move those styles.

`Pagination` steps through a list a page at a time, whether or not its length is known. For a list of unknown length, such as a feed read newest first with an "older than" key, it shows ‹ 1 2 3 … ›, with a number only for each page already loaded:

```tsx
import { Pagination } from "@lensvault/ui";

<Pagination
  label="Runs pages"
  pageCount={pages.length}
  currentPage={currentPage}
  hasMore={nextKey !== undefined}
  onChange={setCurrentPage}
  onLoadMore={async () => {
    const page = await fetchRuns(nextKey);
    setPages([...pages, page.runs]);
    setNextKey(page.nextKey);
    return page.runs.length > 0;
  }}
  noScript={{ newerHref: newerPageUrl, olderHref: olderPageUrl }}
/>;
```

- The site holds the pages and the current page. The numbers and ‹ call `onChange` with a loaded page; so does › before the last loaded page.
- On the last loaded page, › calls `onLoadMore`, which may be async. Resolve to `true` when a page was added: the component then moves to it, unless the visitor picked another page while it loaded. While it loads, a spinner replaces the ellipsis, › ignores clicks and a screen reader hears "Loading page 4"; the numbers still work. A rejection leaves the page as it was, so catch and show errors in `onLoadMore`.
- Once `hasMore` is false, the ellipsis goes and › is disabled on the last page. The full list of numbers never shifts during a visit: page 1 is whatever loaded first. Short numbers, below, do shift.
- When the number of pages is known, `numbers="short"` with `hasMore={false}` keeps the line about the same length (numbers of three digits or more can widen it): ‹ 1 … 4 5 6 7 8 … 23 ›. It also holds a compact form, ‹ 6 of 23 ›, hidden until a site shows it instead, at the width that suits its page: `--pagination-numbers: none; --pagination-compact: block` on the pager or a parent. Always set both: with only the first, nothing shows the current page, and with only the second, both forms show. While `hasMore` is true, `numbers` changes nothing.
- It is a `nav` named by `label` (default "Pages"), with `aria-current="page"` on the current number. Disabled arrows keep their focus.
- With `noScript`, the server's HTML has plain Newer and Older links to the given hrefs instead (each left out when its href is), swapped for the numbers once JavaScript runs. Without it, the server renders the numbers.
- It sits under a `Table` or anything else; `className` goes on the `nav`.

`Gallery` shows one picture at a time in a fixed frame, with ‹ and › to step through them and an "n / total" count:

```tsx
import { Gallery } from "@lensvault/ui";

<Gallery
  label="Photos of the lens"
  aspectRatio="3 / 2"
  pictures={[
    {
      src: "/lens-800.jpg",
      srcSet: "/lens-800.jpg 800w, /lens-2000.jpg 2000w",
      sizes: "(min-width: 760px) 720px, 100vw",
      alt: "The lens from the front",
      caption: "With the hood on",
      width: 800,
      height: 533,
    },
  ]}
/>;
```

- A disabled arrow (‹ on the first picture, › on the last) is dimmed, not hidden, so the two buttons stay where they were.
- `aspectRatio` is the frame's shape (default `4 / 3`); each picture fits inside it. Captions are any React node, and the caption area keeps room for the longest, so the gallery never changes height. Give each picture a different `src`: it is the picture's key, so a new list keeps showing the same picture while it's still there, and the first otherwise.
- The first picture is in the server's HTML and loads straight away, so it can be the page's largest paint. Nothing touches a browser API until someone uses the gallery. While a picture first loads only a spinner shows; its `alt` text shows if it fails, and screen readers always have it.
- Clicking the picture opens it enlarged in a `<dialog>`, with the largest file in its `srcSet`, loaded only then. Until that is ready the file from the frame shows in its place, at the same size, with a small spinner in the bottom left corner if it takes more than a moment; it stays if the largest fails to load. The picture fills the window, and ‹ and › are round buttons together at the bottom right, over the picture, in a wide window and on a phone alike; in a window no wider than 3:2, such as a phone's, it takes the full width, so it is never smaller than in the frame. ← and → step, and Escape, × or a click outside closes it. A press on the picture zooms it to at least one and a half times the size it shows at, so a small file is stretched. With correct widths in its `srcSet` it is also at least as wide as the window (unless only the plain `src` loads), and at least one pixel of its largest file (or of the one showing, if the largest had already failed) to one of the screen's; without them, at least the file's natural size in CSS pixels. A mouse looks round it by position, a finger drags it, and a change in the window's width fits it again.
- Opening and closing animate with the Web Animations API, except for visitors who ask for reduced motion. A browser that can't animate still opens and closes the view.

`Popover` is a text button that opens a small panel, for a word that needs explaining:

```tsx
import { Popover } from "@lensvault/ui";

<Popover label="Largest magnification">How big something looks on the sensor.</Popover>;
```

- The panel opens below the button, or above it when only that has room. One too tall for either side scrolls inside itself. It lies over everything on the page, so nothing moves.
- It closes from its button, on a press outside, when the focus moves to something beside it, and on Escape, which gives the focus back to the button and leaves a dialog around it open. Escape pressed in something beside it, such as a search field, is left to that. Its `label` names the panel to screen readers.

## How it ships

The built package (`dist/`: JavaScript, type declarations and `styles.css`) is committed. pnpm 10 won't run a git dependency's build script unless every site adds it to `onlyBuiltDependencies`, and building on install would also pull in all the dev tools. CI fails if `dist/` doesn't match a fresh build, so run `pnpm bundle` and commit `dist/` with each change. The script is deliberately not called `build`, because npm prepares (installs the dev tools of) any git dependency with a `build`, `prepare` or install script.

AI assistants: read [`CLAUDE.md`](CLAUDE.md) first.
