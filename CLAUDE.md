# Croquis: notes for Claude

Constrained 2D sketcher (SolidWorks-style relations and dimensions) that runs in the browser, plus a headless CLI. See README.md for features and docs/API.md for the JSON format.

## Layout

- `index.html` (~12k lines) is the whole web app: HTML, CSS and JS in one file, no build step, no dependencies.
  - The solver kernel is an IIFE that sets `window.SketchCore` (sketch model, equations, solver, analysis, relations, expressions). The UI uses it as `K` (`const K = window.SketchCore`).
  - The UI follows, in parts marked `/* ---- Croquis UI, part N: … ---- */`: 1 state and rendering, 2 picking and tools, 3 tools, PropertyManager, menus, 4 storage, export/import, input wiring, 5 notes, 6 Browser panel (groups, layers, variables), 7 tabs, share links, embeds, 8 sheet, offset, pictures, 9 PDF/SVG/TikZ exports, 10 quarter turns (R) and templates.
  - Top-level `const`/`function`s are not on `window`. For debugging in the browser use `window.Croquis` (sketch, view, state, tabs, app, buildPDFBytes, buildTikz…).
- `croquis.mjs` is the Node CLI and library. It loads the code from `index.html` with `CROQUIS_HEADLESS = true` and uses `window.CroquisHeadless` (`headlessApi()` in index.html). Any change to the kernel or the renderer changes the CLI too. Keep new kernel behaviour opt-in when the CLI should not get it (as `addRelation(…, { replace: true })`, used only by the UI).
- `docs/API.md` (headless format), `docs/examples/` (specs and SVGs), `llms.txt`, `README.md` (features and the keyboard shortcut table).

## Things worth knowing

- Model: entities (points, lines, circles, arcs; lines/arcs/circles own their points), constraints (`dim: true` for dimensions), notes (annotations anchored to geometry: `a.k` is `free`, `pt`, `mid` or `on`), groups, note layers, pictures. Coordinates are mm, y up; screen y is down (`toS`/`toW`).
- Undo: `snapshot()` before a change, `commit(before)` after. `refresh()` re-analyses and redraws.
- Redundancy: `K.isRedundant` refuses a constraint if any of its equations repeats existing ones. With `replace: true` (the relation buttons), `takeOver` lets a relation that repeats others only in part take over from them (`settle`):
  - It solves with every relation in place first, and looks for repetitions there; if there is no solution, it looks from the starting positions (a horizontal side made collinear with a fixed slanted line gives up Horizontal).
  - In order: the relations made wholly redundant go (`repeats`); or the new one is added as the parts still missing (`partsOf`, `inParts`: Fix as Fix on one end, Collinear as a point on the line); or relations one step further go (`takeable` with `wide`); or an older relation is cut down to a part. A relation that adds nothing is refused.
  - Dimensions, Fix and Merge never go. A refusal lists the dimensions in the way (`dims`), and the toast names them.
  - `addRelation` returns `replaced`, `reduced` (`{ con, as }`) and `as` (the relations added instead, or null). Fix has no equations; `rowsWithFix` gives it some ("this parameter stays") so that it compares with the others.
  - Opposite relations (Vertical over Horizontal, Perpendicular over Parallel) are still refused as a conflict.
  - To test a change here, apply every relation over every other one, in both selection orders, on loose shapes and on merged ones, and compare with the previous version. The first entity selected is kept in preference.
- Speed (a drawing of ~110 lines and ~320 relations is one cluster of ~400 equations; a whole analysis takes ~3 ms, keep it so):
  - Equations read a few parameters, so nothing in the kernel may use dense rows × columns tables. `Chol` is the sparse Cholesky factor used by the solver (`solveCluster`) and by `Span`, which answers "does this equation repeat earlier ones?" (`add`) and "which parameters are fixed?" (`pinned`). To test several sets against the same base, add the base once, then `mark()` / `back()` (as `repeats`).
  - `orthoRows` is the old dense Gram-Schmidt, kept as the reference: `Span` falls back on it only if `far` (exact distance, for doubtful pivots) does not settle. Order matters: the first of two equivalent equations is kept, the later one is the redundant one.
  - Several solves in a row on the same relations share `system(sk)` (`opt.sys`). `opt.trial` is for callers that restore the positions on failure.
  - The equations must not depend on the positions when they are built (`emitConstraint` takes signs and sides from `c.data`), or sharing them would be wrong.
  - `renderTabs` does nothing when what the bar shows has not changed.
- Adding a relation type: `REL_INFO`, `emitConstraint`, `availableRelations`, its badge (`glyphSymbol`) and icon (`#r-…`), then `REL_ALIASES` and the help in `croquis.mjs`, and `docs/API.md`. In `availableRelations`, a constraint marked `true` is added only if it is not implied yet (Parallel with Centered). In the UI, `slideToCentre` first moves the second shape as a whole (`K.moveBodies`), so that the solver has nothing left to turn or stretch.
- The menu `#ctx` (`openCtx`) serves the right click (`showCtx`) and the relations that come up by themselves once two entities are selected (`offerRelations`, called when `SelectTool` ends a Ctrl+click or a box; up to three entities by clicks). `relationItems` gives the relations as a grid of icons, two per row, for both, under Smart Dimension when the selection can be measured (`dimPicks`, which `DimTool.init` also starts from). `selChanged()` and `refresh()` close it, so it never outlives the selection it was made for: show it after them.
- Copy, paste and duplicate (`clipFragment`, `pasteClip`, `duplicateSelection`): the copy then floats under the pointer until a click (`startPlacing`, `movePlacing`, `placeNow`, `cancelPlacing`). It is held by `drawnMiddle` (a text note by its text).
- Templates (`sk.templates`, part 10): a template keeps the part it was made from (`frag`, clipboard format) and its `params`. An instance is a group with `tpl`; its members carry `tk`, the id of the item they come from in `frag`. A shared dimension has `expr` set to the template's variable (`params[].v`), so the usual equation machinery updates every instance; shared texts are kept equal in `syncTemplateTexts`, run by `commit()`. Clicking a member selects the whole instance (`clickSel`), dragging moves it (`startInstDrag`). Copy carries the template (`clipFragment` → `templates` with `vals`), and paste maps it by name or creates it.
- R (`turnQuarter`) rotates points, free notes and pictures 90° about a point, swaps horizontal/vertical relations and h/v distance dimensions inside the selection, then solves with the turned points held; if that fails it lets them slide and refuses unless they only moved as a whole.
- Dragging one item of a selection moves the whole selection (`selDragOf`, `startSelDrag`, `selDragMove`): `dragSet` sorts it into rigid bodies (merged entities make one), and `K.moveBodies` finds the shift of each, as near the pointer as the relations allow. If no body can shift (a mechanism), the part under the pointer is dragged alone as usual (`startEntityDrag`). A single template instance uses `startInstDrag`.
- Grid: `app.gridSize` (a preference, one step per unit, 0 for automatic) gives, at each render (`setGridAt`), `app.gridStep` (mm, what snapping uses) and `app.gridShown` (mm, the lines drawn, a multiple of it at least 10 px apart).
- `fmtL` shows 2 decimals (3 in inches), plus one when the length stops exactly there (0.125).
- Text notes: `n.mm` is the size in mm of the drawing (specs built by the CLI keep `size` in px, with no `mm` or `box`; `fitTexts` converts them in the web app). `n.box` holds the width, height, padding and the ids of five point entities (`tl`, `tr`, `br`, `bl`, `mid`, each with `owner` = the note and `role`). `K.heldTexts` gives the texts held by constraints: their `off` comes from their points; for the others the points come from anchor + `off` (`syncTexts`).
  - The sides of the box (`n.box.top`, `right`, `bottom`, `left`, ids of lines between the corners, `owner` = the note) are in `sk.ents.sides`: `sk.ents.get` / `has` find them, but looping over `sk.ents` does not list them, so geometry code never sees them. Use `K.sideIds(n)` and `textSides()` where they matter. A relation on a text never takes over one of the geometry (`takeable`).
  - `solve()` solves the geometry first, then the texts with the geometry held, and both together only if that fails. Texts do not count in the degrees of freedom.
  - Use `sk.removeNote(id)` to delete a note, `K.moveText` to move one, and `fitTexts()` after changing a text or its size (`commit()` runs it). Code that loops over points should skip the ones of texts (`sk.textOf(id)`) when it means geometry.
- Fills (`filledLoops`): simple closed chains first (`offsetChains`), then, for outlines that meet at a corner or share an edge, `K.closedRegions` on the edges of each fill. `shown` lists the edges accounted for; the others give the note in Properties and the CLI warning (`unfilledEdges`).
- Arrowheads (`style.arrow`, `arrowHeads`) and labels (`style.label`: `text`, `mm`, `color`, `align`, `bold`) are part of an entity's style, so they follow every copy. A label is on one edge of its shape, which `K.loopThrough` finds; `fitLabel` lays it out in mm with the app's font, so it breaks the same everywhere, and keeps the result while nothing changes. `scaleSketch` scales it.
- Relation badges: ask `relShown()`, not `app.showRel`. `sk.showRel` is the choice saved in the drawing; without one, a drawing opened with more than `MANY_RELATIONS` starts without them (`doc.manyRel`).
- CLI: a new field of the description goes in `FIELDS` of `croquis.mjs` too, or it is reported as unknown.
- The PDF uses Helvetica, wider than the app's font: a text note is condensed to the width of its box (`fit` in `boxedText`, the `maxWidth` of `fillText`, `Tz` in `PdfCtx`).
- Text has no background box. Dimension lines are clipped around their value (`drawDim` → `silentCtx`, `clipOut`, `dimText`). Export contexts (`SvgCtx`, `PdfCtx`, `TikzCtx`) implement the canvas calls the renderer uses, `clip()` included. Keep them in step when the renderer uses a new canvas call.
- Point format: `e.style` (`marker`, `size`, `width`, `color`) on any point, owned ones included (saved inside their line, arc or circle by `ptJ`). Code that makes a copy of an entity must copy the styles of its points too. `formatTargets` gives a whole corner the same format; owned points with a style always show and are exported; plain ones are handles to place relations, never exported, hidden by `app.showPoints` (`#btnPoints`) and in view-only links.
- Real sizes (`sk.real`: `on`, `k`, `own`, `line`, `text`, `arrow`, `point`): the app has only this mode (the user had the zoom-independent "schematic" one removed). The CLI still draws in pixels unless the spec has `real` (`realOn()`), so that existing specs give the same output.
  - Symbols are designed in pixels (`SYMBOL`). One of them stands for `realK()` mm: chosen by the user (`own`), else from the sheet, else `k`. `keepSizes` sets `k` at the first line (current zoom, in `commit`) or when a drawing without one opens (`openView`), and drops it when the drawing is empty again.
  - `atRealSize(R, draw)` runs the drawing code with a context whose unit is the symbol pixel, magnified by `R.z` (`ctx.scale`, or `scaledCtx` for the exports, which have no `scale()`). So no size constant needs a second version, but anything that must keep its size on screen (highlights, thinnest line, handles) is divided by `R.z`.
  - Entities, dimensions and notes go through it, in the scene, previews and exports. The grid, relation badges, handles and picking stay in screen pixels: `inScreen` converts the boxes recorded for picking. To measure notes without drawing them, use `layoutRC`.
  - Sizes in mm: `widthMm`, `sizeMm`, `textMm`, `arrowMm` (`K.MM_KEYS`), in the style of an entity, in `c.fmt` of a dimension, on a note itself. They win over the px ones (`toPx`). `scaleSketch` must scale any new one.
- The *Construction* group of the Browser (`constructionRow`) is built in, not one of `sk.groups`: `sk.hideConstruction` (saved with the drawing) makes `entVisible` false for every entity with `construction`. Tools that draw construction geometry show it again first (`revealConstruction`).
- When adding a shortcut, also update the shortcut list (`openShortcuts`), the sidebar tips (`pmSketch`) and the README table.

## Testing

- No test suite, and Node is not installed in this WSL. Test in the user's Chrome with the Claude-in-Chrome tools:
  - Serve the folder: `python3 -m http.server 8765 --bind 127.0.0.1` (run it in the background and stop it afterwards).
  - Open `http://localhost:8765/index.html` in a new tab, check with `window.Croquis` and screenshots, read the console for errors, then close the tab.
  - Test drawings stay in that origin's localStorage. Use a "New drawing" tab rather than changing the example.
- If the Chrome extension is not connected, the Windows Chrome works headless from WSL (`chrome.exe --headless=new --user-data-dir=<new folder in the Windows temp> --virtual-time-budget=30000 --dump-dom` or `--screenshot`) on a small page that drives `index.html` in an iframe. In such a page, replace `requestAnimationFrame` by a timer before reading canvas pixels. Delete the folder afterwards.
- After a change in the kernel, compare with the previous version (`git show HEAD:index.html`) in two iframes: same relations, drags and dimensions on both, then positions, `analyze` and `isRedundant` on the same state. Tangled random sketches can end elsewhere after a change of rounding alone: compare the count with the old version against itself, its positions nudged by 1e-12.
- The browser window is large (about 2880 CSS px wide); screenshot coordinates differ from client coordinates. Pick by what the screenshot shows.

## Workflow

- The user writes in English or French. Answer in their language; commit messages stay in English.
- The user works straight on `main`. To commit, make a short-lived branch, commit, then fast-forward `main` (`git merge --ff-only`) when asked ("Commit and merge"). Never push: the user pushes.
- End commit messages with the `Co-Authored-By` line from the system reminder.
