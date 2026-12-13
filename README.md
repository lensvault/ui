# @lensvault/ui

Shared design system for LensVault and tedbarrett.me, installed from GitHub at a pinned tag.

It holds the theme tokens and the shared controls (Button, Card, Field, Table and so on), styled with CSS modules that take every colour from the theme. Each site defines its own light and dark theme in TypeScript. Nothing goes on npm.

## Using it in a site

1. Install it at a tag:

   ```sh
   pnpm add github:lensvault/ui#v0.4.0
   ```

   (`npm install github:lensvault/ui#v0.4.0` works the same way.)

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

Links have two looks:

| Where                             | Look                                                                     | `Link`            | Router link                      |
| --------------------------------- | ------------------------------------------------------------------------ | ----------------- | -------------------------------- |
| In a sentence                     | Underlined in the accent colour, so it shows without relying on colour   | (default)         | `className={linkClassName}`      |
| Lists, tables, breadcrumbs, menus | Ink text, underlined on hover and on keyboard focus, with the focus ring | `variant="quiet"` | `className={quietLinkClassName}` |

A quiet link has no colour or underline at rest, so its position has to mark it as a link (WCAG 1.4.1): make it the only text in its table cell, list item or menu item. A link among other words in a sentence keeps the default look.

Links navigate and buttons act. An action inside a table or a row (View raw, Accept, Hold) is `<Button variant="small">`: a small button with a `muted` border and no fill, so it doesn't look like a link. It is at least 24px tall, the smallest target WCAG 2.5.8 allows. Its border is the only thing that shows it's a control, so a theme's `muted` must reach 3:1 contrast against `bg`, `surface` and `raised` (WCAG 1.4.11).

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
- A table with expandable rows is one tab stop. ↑ and ↓ (and Home and End) move between rows, → expands, ← collapses or goes to the parent, Enter or Space toggles; when ← or → has nothing to do, it scrolls the table sideways. The controls of the focused row (links, buttons, fields, `summary`, editable text) come next in the tab order; those in other rows are taken out of it, including ones added later.
- A table with expandable rows is a treegrid to screen readers: each row says its level, its place among its siblings and whether it is expanded, and the table describes the arrow keys. A table without them stays a plain table.
- The server's HTML has every row expanded. With JavaScript on, CSS hides the children until their row is expanded, so it hydrates collapsed; without it, every row shows, the carets are hidden and the table is a plain table.
- A table wider than its box scrolls inside it, with a fade at the cut edge and a visible scrollbar. The first column stays put, at most 70% of the box. Past 30 rows shown (children of collapsed rows not counted) the box is at most 80% of the window high and the header row stays in view.
- In a window narrower than 600px, rows stack as cards, each cell labelled with its column header, and children sit inside their parent's card. A header that isn't a string needs a `label` on its column for this.
- Fades and sticky cells are painted in `--table-bg`, which is `bg` by default, `surface` inside a `Card` and `raised` inside a `Popover` or `Notice`. Other cells are transparent. Set it on a parent for any other background.
- `className` goes on the box around the table. This is a breaking change: in 0.4.1 and earlier it went on the `<table>`, so a site that styled the table through it has to move those styles.

`Pagination` steps through a list whose length isn't known, such as a feed read newest first with an "older than" key. It shows ‹ 1 2 3 … ›, with a number only for each page already loaded:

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
- Once `hasMore` is false, the ellipsis goes and › is disabled on the last page. Numbers never shift during a visit: page 1 is whatever loaded first.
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

- `aspectRatio` is the frame's shape (default `4 / 3`); each picture fits inside it. Captions are any React node, and the caption area keeps room for the longest, so the gallery never changes height. Give each picture a different `src`: it is the picture's key, so a new list keeps showing the same picture while it's still there, and the first otherwise.
- The first picture is in the server's HTML and loads straight away, so it can be the page's largest paint. Nothing touches a browser API until someone uses the gallery.
- Clicking the picture opens it enlarged in a `<dialog>`, using its `srcSet` with `sizes="100vw"` (loaded only when opened). ← and → step, and Escape, × or a click outside closes it. A picture bigger than the window can be shown at 100%: a mouse looks round it by position, a finger drags it.
- Opening and closing animate with the Web Animations API, except for visitors who ask for reduced motion. A browser that can't animate still opens and closes the view.

## How it ships

The built package (`dist/`: JavaScript, type declarations and `styles.css`) is committed. pnpm 10 won't run a git dependency's build script unless every site adds it to `onlyBuiltDependencies`, and building on install would also pull in all the dev tools. CI fails if `dist/` doesn't match a fresh build, so run `pnpm bundle` and commit `dist/` with each change. The script is deliberately not called `build`, because npm prepares (installs the dev tools of) any git dependency with a `build`, `prepare` or install script.

AI assistants: read [`CLAUDE.md`](CLAUDE.md) first.
