# Croquis

**Quick constrained 2D sketches and schematics — in your browser, nothing to install.**

Croquis (French for *sketch*) is for explaining how a system works with a fast 2D drawing. Sketch lines, arcs and circles, tie them together with relations and dimensions, then **drag the sketch by hand** and watch it move as the constraints allow. Add forces, torques and supports, and export a PDF, SVG, DXF or a TikZ figure for your report.

Croquis is **not a CAD system**. Its sketcher borrows the relations and dimensions of tools like SolidWorks, but the goal is speed and clarity: schematics and illustrations that only need 2D views.

### ▶ [Open Croquis](https://bare-metal-foundry.github.io/croquis/)

**For scripts and AI agents:** the same solver and renderer run headless in Node.js 18+, with no dependencies. Describe a sketch in JSON, get an exact SVG / PDF / TikZ figure and a report that says whether it is fully defined:

```sh
npx github:Bare-Metal-Foundry/croquis example > spec.json
npx github:Bare-Metal-Foundry/croquis build spec.json --svg figure.svg --pdf figure.pdf --require-full
```

→ [Headless API and description format](docs/API.md) · [Examples](docs/examples/) · [llms.txt](llms.txt)

![The Croquis editor with the example motor plate: ribbon of sketch tools, properties panel, sketch with relations and dimensions, and the Browser panel](docs/screenshot.png)

---

## Features

**Sketch**
- Line, arrow, centerline, rectangle (corner, center, 3‑point), circle, arc (centerpoint, tangent, 3‑point), slot, polygon, point.
- Relations are added as you draw (horizontal, vertical, coincident, midpoint, tangent…), shown as small badges you can select and delete. To add one yourself, Ctrl+click two entities (or drag a box around them): the relations they can take come up next to the pointer as icons, ready to pick (hold the pointer over one to read its name). `Esc` or a click elsewhere closes the list. A relation that covers an existing one replaces it: Fix on a vertical line takes the place of Vertical. Dimensions are never removed.
- **Buttons with several tools**: hold a toolbar button with a corner mark (or right-click it) to choose between Line, Arrow and Centerline, between Rectangle and Polygon, between Circle, Arc and Slot, or between Add Relation, Link Values and Equations. The button then keeps the last one used. An arrow is a line with an arrowhead at its end; if you bend it, the head moves to the last segment.
- **Grid steps**: hold the snap button (or right-click it, or click the step under it) to choose 0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5 or 1, in the units of the drawing, or an automatic step that follows the zoom. `N` and `Shift+N` go up and down the list. A step too fine for the zoom still snaps; only some of its lines are drawn.
- **Real sizes**: line thicknesses, texts, arrowheads and points have a size in the units of the sketch and scale with the geometry, so the picture is the same at any zoom and in PDF, SVG, PNG and TikZ exports.
  - With nothing selected, Properties sets the line thickness, text size, arrow length and point diameter of the whole drawing. Select lines, points, dimensions or notes to give them their own.
  - A new drawing takes its sizes from the zoom at its first line, and an older one from the view it opens with. With a sheet, they are the usual print sizes at its scale.
- **Points at line ends**: a button by the grid ones shows or hides the points at line ends, corners and centers. They help to place relations and are never exported, so hide them to see the drawing as it will print. Hidden ones still show under the pointer and when selected. Points you placed yourself, and those you gave a format, stay.
- **Arrowheads and labels**: a line or arc can have arrowheads at its start, end or both. A closed shape can have a label, written in its middle and wrapped to the shape: select one of its lines and type it under *Label*.
- **Point format**: select any point, a corner, line end or center included, to choose its marker (dot, circle, square, diamond, cross, X), its size, its colour and the thickness of the stroke (circle, cross and X). Corners, ends and centers with their own format are also drawn in PDF, SVG and TikZ exports.
- Under-defined geometry is blue and can be dragged; fully defined geometry turns black; conflicts turn red. With several items selected, dragging one of them moves them all, each keeping its shape and size; what is fixed or tied to the origin stays. The Properties panel counts the degrees of freedom left.
- **Millimetres or inches**, per drawing (the unit button in the footer). Type `2in` or `50 mm` anywhere to mix units.
- **Fills**: give a circle or any closed outline a fill colour and transparency (select one edge, pick a colour under *Line format*). Fill a hole with the same colour to cut it out of the shape around it.

**Constrain**
- **Centered**: select two parallel lines to centre one on the other: their middles stay aligned, whatever their lengths. The first one selected stays where it is; the second slides over with its whole shape. *Parallel* is added too if nothing else keeps them parallel.
- Smart Dimension: lengths, distances, angles, radii and diameters. Press `D`, then pick one or two entities; or select them first, then press `D` or pick its icon above the relations that come up. Double-click a dimension to type a new value.
- Equations and global variables: type `=D1/2` or `=thickness*2 + 1` in any dimension. Units (`mm`, `cm`, `m`, `in`, `deg`) and functions (`sin`, `sqrt`, `min`…) work.
- Link Values: several dimensions share one value.

**Modify**
- Fillet, Trim (click or drag across), Mirror (stays symmetric), Construction geometry: `X` makes the selection construction, or solid again. The *Construction* group, always first in the Browser, hides or shows all of it with one click.
- **Copy and paste** (Ctrl+C / Ctrl+X / Ctrl+V): the selection is pasted with the relations and dimensions between its own entities, in the same drawing, another tab or another window. **Duplicate** (Ctrl+D) makes the copy right next to the selection, a grid step away; press it again to repeat. A pasted or duplicated copy follows the mouse until you click to place it (on the grid when snapping is on); Esc or a right click cancels it.
- **Turn** (R): turns the selection a quarter turn, or a pasted copy while you place it. Horizontal and vertical relations and dimensions inside it turn too, and lines attached to it follow. With nothing selected, R draws a rectangle.
- **Templates**: select a part (a connector outline with its dimensions and a reference text, say), then right-click › *Make a template*. Place it again from the Browser, or copy and paste an instance (into another drawing too). Each instance is ordinary geometry, selected, moved and turned as one piece. A dimension shared by all instances (*All*) changes every instance at once, from any of them or from the Browser; one set *Each* instance, like the reference text (J1, J2…, counting up for each new instance), stays its own.
- **Offset**: point at an outline, move to the side you want and click. The whole chain is copied at a distance, sharp corners are extended or trimmed, smooth joints stay tangent, and one *Offset* dimension drives the copy (bi-directional and "make the original construction" options included).

**Annotate** — text notes with leaders, forces, torques, distributed loads, supports (fixed, pinned, roller), springs, dampers, coordinate frames and centers of mass. Notes stay attached to the geometry and live on layers you can hide and lock.
- **Text size** is set in the units of the drawing, so a text keeps its proportion to the geometry at any zoom and in every export.
- **Text points**: the four corners and the middle of a text are points. Drag one onto a point or a line to tie the text there, or use it in relations and dimensions like any other point. The text moves to satisfy them; the geometry stays where it is.
- **Text sides**: the four sides of the box around a text are lines you can select too. Put one in line with a line or with the side of another text (*Collinear*), centre it on a line, put a point on it or at its middle, or measure from it. Lines you draw also snap to them.

**Drawing sheets** (optional, for when a framed print is needed) — A4, A3, A2, A1, A0, US Letter and Tabloid, landscape or portrait, at a standard scale (50:1 to 1:1000, or custom). The sheet has an ISO 5457 frame with grid reference zones and centering marks, and an ISO 7200-style title block: company, title, subtitle, drawing number, revision, date, drawn / checked / approved by, material, general tolerances, sheet number, scale, size and the first- or third-angle projection symbol. *Fit drawing* picks the largest standard scale that fits.

![A PDF exported from Croquis: the motor plate on an A3 sheet at 2:1 with the frame, zones and a filled title block](docs/drawing-sheet.png)

**Trace a sketch** — insert a photo or scan of a hand sketch (button, paste with Ctrl+V, or drag and drop), set its opacity, *Calibrate* it by clicking two points of known distance, lock it and draw over it.

**Export and import**

| Format | What you get |
| --- | --- |
| **PDF** | Vector drawing. With a sheet: the paper at its true scale, frame and title block, ready to print. Without: the drawing at full size. |
| **SVG** | Vector drawing (the whole sheet when one is shown). |
| **PNG** | Image at up to 200 dpi. |
| **DXF** | Lines, arcs, circles and points for CAD/CAM, with groups and note layers as DXF layers, line types and colors. |
| **TikZ** | A `tikzpicture` (or a standalone `.tex`) for LaTeX: true-to-scale geometry, dimensions and notes, text in your document font. Fit to a width in cm, full size, or the whole sheet. |
| **JSON** | The native sketch file, with every relation, dimension, equation and picture. Import it back, or import a **DXF**. |

**A clean workspace** — one click hides the grid, another goes full screen, and the tutorial texts (tips, how-to and panel explanations) can be switched off from Display or the **?** menu once you know your way around. A light / dark switch (it starts from your system setting).

**Several drawings at once** — every drawing opens in its own tab, with its own undo history. Open tabs and their contents come back when you return.

**Share and embed** — *Share* gives you:
- a **view-only link**: the drawing opens read-only, with pan and zoom;
- an **editable link**: the drawing opens as a copy in the recipient's editor;
- an **embed code** (`<iframe>`) for docs tools that accept iframes (Notion, Confluence, GitBook, MkDocs, Docusaurus, WordPress…);
- a **live embed** from a `.json` file you host (for example in a GitHub repository): update the file and every page that embeds it shows the new version.

The drawing travels inside the link itself, after the `#`, compressed. There is no server: nothing is uploaded, and an editable link gives the other person their own copy — it is not real-time co-editing. Pictures are not included in links (use the `.json` file for those).

**Private by design** — Croquis is a single HTML page. Your drawings are saved in your browser (local storage and IndexedDB) and never leave your device unless you export or share them.

## Getting started

1. Open the [app](https://bare-metal-foundry.github.io/croquis/). An example motor plate is loaded: drag the blue slot, double-click a dimension, or hide the holes from the Browser.
2. Press **New** (or the **+** next to the tabs) for a blank drawing.
3. Draw with the Sketch tools, add dimensions with **D**, and watch the status go from *Under Defined* to *Fully Defined*.
4. **Sheet** (Drawing group) adds a paper sheet and title block; **File › Export PDF drawing** prints it.

### Keyboard shortcuts

| Key | Action | Key | Action |
| --- | --- | --- | --- |
| `L` | Line | `D` | Smart Dimension |
| `Shift+L` | Centerline | `E` | Fillet |
| `R` | Rectangle; with a selection, turn it 90° | `T` | Trim |
| `C` | Circle | `M` | Mirror |
| `A` / `Shift+A` | Arc / arrow | `O` | Offset |
| `P` | Point | `Shift+T` | Text note |
| `X` or `Q` | Toggle construction | `H` / `Shift+H` | Hide selection / show all |
| `Ctrl+G` | Group | `G` | Snap to grid |
| `F` | Zoom to fit | `Shift+R` / `Shift+D` | Show or hide relations / dimensions |
| `Ctrl+C` / `Ctrl+X` | Copy / cut the selection | `Ctrl+V` | Paste: the copy follows the pointer until you click (or paste a picture to trace) |
| `Ctrl+D` | Duplicate: the copy follows the pointer until you click | `Ctrl+Z` / `Ctrl+Y` | Undo / redo |
| `Ctrl+S` | Save | `Esc` | Cancel, back to Select |
| `Ctrl` (hold) | Sketch without automatic relations | `N` / `Shift+N` | Larger / smaller grid step |

Wheel to zoom; middle or right drag (or Space + drag) to pan. The unit switch, the grid, snap, points and fit buttons and the zoom sit at the foot of the toolbar; the open drawings are listed at the bottom of the left panel. Help › Keyboard shortcuts shows this list in the app.

## Using a drawing in LaTeX

**File › Export for LaTeX** writes a `tikzpicture`. Put it in your report:

```latex
\usepackage{tikz}   % in the preamble
...
\begin{figure}[ht]
  \centering
  \input{motor-plate.tex}
  \caption{Motor mount plate}
\end{figure}
```

Choose *Fit a width* to size the figure for your page (dimension values always show the real sizes), or *Standalone document* to compile it on its own.

## Embedding in documentation

A snapshot embed (the code comes from **Share › Embed in a doc**):

```html
<iframe src="https://bare-metal-foundry.github.io/croquis/#embed=…" width="100%" height="420"
        style="border:1px solid #d0d5db;border-radius:8px" loading="lazy"></iframe>
```

A live embed reads a `.json` export you host, so it always shows the latest version:

```html
<iframe src="https://bare-metal-foundry.github.io/croquis/#embed&src=https%3A%2F%2Fraw.githubusercontent.com%2Fyou%2Fdocs%2Fmain%2Fbracket.json"
        width="100%" height="420" loading="lazy"></iframe>
```

Options you can add to the link: `&dims=0` hides dimensions, `&notes=0` hides notes, `&sheet=0` hides the drawing sheet, `&theme=light` or `&theme=dark` forces a theme, `&rel=1` shows relation badges. The file must be served with CORS enabled, as GitHub raw files and Gists are. (GitHub README files do not allow iframes; use an exported SVG there.)

## Generate figures from code (CLI and library)

[`croquis.mjs`](croquis.mjs) loads the solver and renderer from `index.html` and works without a browser. It is meant for reports, documentation pipelines and AI agents that need geometrically exact figures rather than hand-drawn SVG:

- describe entities (lines, arcs, circles, rectangles, slots, polygons), relations, dimensions, annotations, optional measures and a drawing sheet in JSON;
- Croquis solves the sketch and reports `fully defined` / degrees of freedom left / each conflicting item by its index;
- outputs SVG, PDF, TikZ, DXF, a Croquis `.json` to edit in the app, and a share link.

| Example | Description | Figure |
| --- | --- | --- |
| Crank and slider | [crank-slider.json](docs/examples/crank-slider.json) | [crank-slider.svg](docs/examples/crank-slider.svg) |
| Bracket plate | [bracket-plate.json](docs/examples/bracket-plate.json) | [bracket-plate.svg](docs/examples/bracket-plate.svg) |
| Simply supported beam | [beam.json](docs/examples/beam.json) | [beam.svg](docs/examples/beam.svg) |

The full reference is in [docs/API.md](docs/API.md); `node croquis.mjs help` prints a summary.

![A simply supported beam with a distributed load, a point force, a pinned and a roller support, generated by the command-line tool](docs/examples/beam.svg)

## Run it yourself

The web app is one file, `index.html`, with no build step and no dependencies beyond a few Google Fonts. The command-line tool is `croquis.mjs` next to it.

```sh
git clone https://github.com/Bare-Metal-Foundry/croquis.git
cd croquis
python -m http.server 8000      # then open http://localhost:8000
```

Opening `index.html` directly from disk also works. To publish your own copy, enable **GitHub Pages** in the repository settings (*Deploy from a branch*, `main`, `/ (root)`).

## Feedback and feature requests

Ideas, wishes and problems are very welcome — every ticket is read:

- [**Request a feature**](https://github.com/Bare-Metal-Foundry/croquis/issues/new?template=feature_request.yml)
- [**Suggest a design improvement**](https://github.com/Bare-Metal-Foundry/croquis/issues/new?template=design_improvement.yml)
- [**Report a bug**](https://github.com/Bare-Metal-Foundry/croquis/issues/new?template=bug_report.yml)

The same links are in the app under the **?** menu.

## License

Croquis is **free for personal and other noncommercial use** under the [PolyForm Noncommercial License 1.0.0](LICENSE.md): study, hobby projects, school and university work, research, charities and public institutions are all fine, and you may share and modify it for those purposes.

**Commercial use** — using Croquis for profit, inside a company, or as part of a paid product or service — **needs the author's approval.** If that is what you have in mind, just [send me a message on LinkedIn](https://www.linkedin.com/in/stepane-binon/) and we will sort it out.

Croquis is *source-available*, not open source in the OSI sense, because of this noncommercial condition.

## Author

Made by **Stépane Binon**, with the help of AI, to match the field needs of an engineer.

- LinkedIn: [linkedin.com/in/stepane-binon](https://www.linkedin.com/in/stepane-binon/)
- GitHub: [@StepaneBinon](https://github.com/StepaneBinon) · [Bare Metal Foundry](https://github.com/Bare-Metal-Foundry)

Fonts: [Unbounded](https://fonts.google.com/specimen/Unbounded) (wordmark), [Barlow Semi Condensed](https://fonts.google.com/specimen/Barlow+Semi+Condensed) and [B612 Mono](https://fonts.google.com/specimen/B612+Mono), both under the SIL Open Font License.

© 2026 Stépane Binon
