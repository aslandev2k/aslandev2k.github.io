# aslandev2k.github.io

Portfolio of Nguyen Tien Dat, live at <https://aslandev2k.github.io>.

Built with React, TypeScript and Vite. Every page is prerendered to static HTML at build time, so it
stays readable without JavaScript and link previews see the full content.

| Page                       | What it shows                                 |
| -------------------------- | --------------------------------------------- |
| `/`                        | The portfolio                                 |
| `/demos/`                  | The projects to try, with a link to each      |
| `/demos/product-go/`       | The demos of Product Go                       |
| `/demos/speedrun-english/` | Sends old links on to the website of the game |

## Commands

| Command       | What it does                               |
| ------------- | ------------------------------------------ |
| `pnpm dev`    | Starts the dev server                      |
| `pnpm lint`   | Type-checks and lints                      |
| `pnpm format` | Fixes formatting and lint issues           |
| `pnpm test`   | Runs the unit and component tests          |
| `pnpm build`  | Builds and prerenders into `dist/`         |
| `pnpm ship`   | Builds and publishes `dist/` to `gh-pages` |

## How it works

### The portfolio

The page is one set of dots, one for every organization that has Product Go installed. As you
scroll, the same dots rearrange into a figure for each chapter: a globe, a story map that
turns into a roadmap, a koi, a row of medals.

| Path                       | What lives there                                    |
| -------------------------- | --------------------------------------------------- |
| `src/data/content.ts`      | Every word and number on the page                   |
| `src/figure/formations.ts` | Where each dot sits in each figure, as plain math   |
| `src/figure/board.ts`      | The Product Go figure: a story map into a roadmap   |
| `src/figure/hub.ts`        | The account platform: two products talk to one core |
| `src/figure/run.ts`        | The Speedrun English figure: one run of the game    |
| `src/figure/wireframe.ts`  | The Mocky figure: a flow, then one of its screens   |
| `src/figure/medals.ts`     | The awards as gold, silver and pink medals          |
| `src/figure/relief.ts`     | Raised lettering on the medals, lit pixel by pixel  |
| `src/figure/glyphs.ts`     | The game's own letters, filled with dots            |
| `src/figure/engine.ts`     | The canvas loop that moves the dots between figures |
| `src/components/`          | The text rail: hero, chapters, experience, skills   |

### The demos

Ideas from Product Go, drawn as moving pictures. The shop and its customers are made up. Speedrun
English has a website of its own, so the portfolio links to it instead of drawing demos.

Each project has a page of its own, with its own script and stylesheet, so a visitor never loads the
demos of a project they did not open. An old link such as `/demos/#board` is sent on to the new page.

To add a demo, add it to its app in `src/data/demos.ts` and give its picture to the page of the
project. To add a project, also add its page in `src/demos/`, an `entry-*.tsx`, an HTML file under
`demos/`, a line in `vite.config.ts` and `src/entry-server.tsx`, and its address in
`public/sitemap.xml`.

| Path                        | What lives there                                                          |
| --------------------------- | ------------------------------------------------------------------------- |
| `src/data/demos.ts`         | The apps and the words of their demos                                     |
| `src/data/personas.ts`      | The blocks, the themes and the personas                                   |
| `src/demos/DemosPage.tsx`   | The list of projects, which runs no demo itself                           |
| `src/demos/ProjectPage.tsx` | The frame of a project page, with the link to the game's website          |
| `src/demos/board/`          | 1,000 card frames in perspective on one canvas, filled only in the light  |
| `src/demos/persona/`        | The drag-and-drop poster, the stories it produces and the app they change |
| `src/styles/`               | `demos.css` for every demo page, and one file for each project            |

Each demo plays by itself until the visitor touches it. With reduced motion turned on, nothing
plays and the finished picture is shown instead.

## Before a release

The Marketplace counts in `content.ts` move. Re-read them before a release.

`public/googlef64d5f8406d21d00.html` and the `google-site-verification` tag in `index.html` prove to
Google Search Console who owns the site. Keep both: without them, the verification is lost.
