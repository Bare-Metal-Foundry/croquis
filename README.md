# Croquis

**Quick constrained 2D sketches and schematics, in your browser. Nothing to install.**

Croquis (French for *sketch*) helps you explain how a system works with a fast 2D drawing. Draw lines, arcs and circles, tie them together with relations and dimensions, then **drag the sketch** and watch it move as the constraints allow. Add forces and supports, and export a figure for your report.

It borrows the relations and dimensions of tools like SolidWorks, but it is **not a CAD system**: the goal is speed and clarity.

### ▶ [Open Croquis](https://bare-metal-foundry.github.io/croquis/)

![The Croquis editor with the example motor plate](docs/screenshot.png)

## Getting started

1. Open the [app](https://bare-metal-foundry.github.io/croquis/). In the example, drag the blue slot or double-click a dimension.
2. Press **New drawing**, at the bottom left, for a blank page.
3. Draw a shape, then press `D` and click a line to give it a dimension.
4. Watch the colors: **blue** can still move, **black** is fully defined, **red** is in conflict.
5. Export from the **File** menu, at the top left.

Three things to know:

- **To add a relation**, Ctrl+click two entities and pick one of the icons that appear.
- **A corner mark on a toolbar button** means it holds several tools: press and hold it to choose.
- **To stop using a tool** and select or drag again, press `Esc` or click the tool a second time.

### Install it as an app

Croquis can have its own window and icon, and open without a connection. It updates itself.

- **Chrome or Edge**: press the install button next to the logo, or **?** › *Install as an app*. The app and the page share the same drawings.
- **Safari**: *File › Add to Dock* on a Mac, *Share › Add to Home Screen* on an iPhone or iPad. The app starts without the drawings kept in the browser: export them as `.json` to bring them along.

## Features

- **Sketch**: lines, arrows, rectangles, polygons, circles, arcs and slots, with relations added as you draw. Millimetres or inches.
- **Constrain**: relations, dimensions, equations (`=thickness*2 + 1`), global variables and linked values.
- **Check**: a tap on `Space` (or `V`) switches to the mathematical view: bare lines and points without formats, fills or annotations, blue while they can still move, black once fully defined, red in conflict. Press it again for the drawing as it looks. Exports never change.
- **Modify**: fillet, trim, mirror, offset, copy and paste, and quarter turns.
- **Ready-made shapes**: the Shapes button opens three sets, *Standard* (21 basic shapes), *UML* (21 shapes, and 7 lines such as Inheritance or Composition) and *Flowchart* (19 symbols), with a search field. Click a shape or drag it into the drawing, then double-click it to write in it. Folds, tabs and titles keep their size when you resize a copy.
- **Reuse**: a library of your own shapes, next to the ready-made ones, which can be a starting point. Draw a shape once, choose which texts can be edited on each copy and which are locked, then click it or drag it into any drawing. What you hide while drawing it, such as construction lines, stays hidden in the copies. The texts of a copy are filled in on the drawing or in Properties. Each copy can have its own background color, opacity and size, unless you turn that off in the shape. When you change a shape, each drawing offers to update its copies. The library is kept in the browser.
- **Annotate**: text, forces, torques, distributed loads, supports, springs, dampers, frames and centers of mass. They stay attached to the geometry. Each word of a text can have its own font, size, color, bold, italic, underline and case. `F_1` and `m^2` make subscripts and superscripts, `F_{max}` a longer one; names such as `run_test` stay as they are.
- **Format**: colors, thicknesses, opacity, fills, line ends (arrow, open arrow, hollow triangle, hollow or solid diamond, point or cross), point markers, and labels inside shapes. Sizes are real, so the drawing looks the same at any zoom and in every export.
- **Organize**: groups, note layers, one-click hiding of relations, dimensions and construction geometry, and several drawings open in tabs. Right-click a shape, a text or a picture to bring it to the front or send it to the back.
- **Trace**: paste a photo of a hand sketch, turn it straight, calibrate it with two points, and draw over it. Right-click it to crop it or lock it in place. The part cut off is left out of the exports, and a new crop can bring it back. Its frame works like a rectangle: give its sides and corners dimensions and relations. It only shows in the mathematical view, as a construction line, until you choose a contour color. It can have a background color too. The PDF, SVG and PNG exports show the picture, unless you leave it out in its panel.
- **Drawing sheets**: a free whiteboard, or A4 to A0, Letter and Tabloid paper with a frame, a title block and a standard scale. For a figure in a report or a slide, a plain page of any size or in 16:9. The background color is yours to choose, and the exports keep it.

![The motor plate exported as a PDF on an A3 sheet, with its frame and title block](docs/drawing-sheet.png)

### Export

| Format | Use it for |
| --- | --- |
| **PDF** | Printing at true scale, with or without a sheet |
| **SVG**, **PNG** | Documents and web pages |
| **DXF** | CAD and CAM (can also be imported) |
| **TikZ** | LaTeX reports: add `\usepackage{tikz}`, then `\input{figure.tex}` |
| **JSON** | The complete drawing, to back up or import again |

### Private by design

There is no server: drawings never leave your device unless you export or share them.

- **Chrome or Edge**: *Save* writes the drawing and its pictures to one `.json` file, in the folder you choose, and keeps that file up to date. *Open* takes it back.
- **Other browsers**: *Save* keeps the drawing in the browser, which may clear it. Export it as `.json` to have a file.

## Share and embed

**Share** gives you a view-only link, an editable copy, or an `<iframe>` for Notion, Confluence, MkDocs and similar tools. The drawing is stored in the link itself, so nothing is uploaded. Pictures are not included.

To embed a drawing that stays up to date, host its `.json` export and point to its URL (encoded):

```html
<iframe src="https://bare-metal-foundry.github.io/croquis/#embed&src=https%3A%2F%2Fraw.githubusercontent.com%2Fyou%2Fdocs%2Fmain%2Fbracket.json"
        width="100%" height="420" loading="lazy"></iframe>
```

The host must allow CORS, as GitHub raw files do. Options to add to the link: `&dims=0`, `&notes=0` and `&sheet=0` hide those items, `&rel=1` shows the relations, `&theme=light` or `&theme=dark` sets the theme.

## Figures from code

The same solver runs without a browser, for scripts, documentation pipelines and AI agents. Describe a sketch in JSON to get an exact figure, and a report that says whether it is fully defined. It needs Node.js 18+ and has no dependencies.

```sh
npx github:Bare-Metal-Foundry/croquis example > spec.json
npx github:Bare-Metal-Foundry/croquis build spec.json --svg figure.svg --pdf figure.pdf --require-full
```

![A simply supported beam generated by the command-line tool](docs/examples/beam.svg)

This beam comes from [beam.json](docs/examples/beam.json). See the [other examples](docs/examples/), the [full reference](docs/API.md) and [llms.txt](llms.txt).

## Keyboard shortcuts

| Draw | | Edit | | View | |
| --- | --- | --- | --- | --- | --- |
| `L` | Line | `D` | Smart Dimension | `F` | Zoom to fit |
| `Shift+A` | Arrow | `E` | Fillet | `G` | Snap to grid |
| `Shift+L` | Centerline | `T` | Trim | `N` / `Shift+N` | Larger / smaller grid step |
| `R` | Rectangle, or turn the selection 90° | `M` | Mirror | `H` / `Shift+H` | Hide selection / show all |
| `C` | Circle | `O` | Offset | `Shift+R` | Show or hide relations |
| `A` | Arc | `X` or `Q` | Construction on or off | `Shift+D` | Show or hide dimensions |
| `P` | Point | `Ctrl+D` | Duplicate | `Space` or `V` | Mathematical / graphical view |
| `Shift+T` | Text note | `Ctrl+G` | Group | Wheel | Zoom |
| | | | | Right drag | Pan |

Hold `Ctrl` while drawing to skip automatic relations. `Esc` cancels. The usual `Ctrl+C`, `X`, `V`, `Z`, `Y` and `S` work too, and `Ctrl+B`, `I` and `U` in a text. The full list is in the app, under **?**.

## Run it yourself

The app is a single file with no build step: download the repository and open `index.html`. To publish your own copy, turn on GitHub Pages for the `main` branch. Keep `manifest.webmanifest`, `sw.js` and `icons/` next to it so that it can be installed and open offline.

## Feedback

[Request a feature](https://github.com/Bare-Metal-Foundry/croquis/issues/new?template=feature_request.yml) · [Suggest a design improvement](https://github.com/Bare-Metal-Foundry/croquis/issues/new?template=design_improvement.yml) · [Report a bug](https://github.com/Bare-Metal-Foundry/croquis/issues/new?template=bug_report.yml)

## License

**Free for personal and other noncommercial use**, including schools, research, charities and public institutions, under the [PolyForm Noncommercial License 1.0.0](LICENSE.md).

**Commercial use needs the author's approval**: [send me a message on LinkedIn](https://www.linkedin.com/in/stepane-binon/). Because of this condition, Croquis is *source-available* rather than open source.

## Author

Made by **Stépane Binon**, with the help of AI, to match the field needs of an engineer.
[LinkedIn](https://www.linkedin.com/in/stepane-binon/) · [GitHub](https://github.com/StepaneBinon) · [Bare Metal Foundry](https://github.com/Bare-Metal-Foundry)

Fonts: [Unbounded](https://fonts.google.com/specimen/Unbounded), [Barlow Semi Condensed](https://fonts.google.com/specimen/Barlow+Semi+Condensed) and [B612 Mono](https://fonts.google.com/specimen/B612+Mono), under the SIL Open Font License.

© 2026 Stépane Binon
