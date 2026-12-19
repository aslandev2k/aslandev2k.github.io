# aslandev2k.github.io

Portfolio of Nguyen Tien Dat, live at <https://aslandev2k.github.io>.

Built with React, TypeScript and Vite. Both pages, the portfolio at `/` and the live demos at
`/demos/`, are prerendered to static HTML at build time, so they stay readable without JavaScript
and link previews see the full content.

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
| `src/figure/run.ts`        | The Speedrun English figure: one run of the game    |
| `src/figure/wireframe.ts`  | The Mocky figure: a flow, then one of its screens   |
| `src/figure/medals.ts`     | The awards as gold, silver and pink medals          |
| `src/figure/relief.ts`     | Raised lettering on the medals, lit pixel by pixel  |
| `src/figure/glyphs.ts`     | The game's own letters, filled with dots            |
| `src/figure/engine.ts`     | The canvas loop that moves the dots between figures |
| `src/components/`          | The text rail: hero, chapters, experience, skills   |

### The demos

Ideas from Product Go and Speedrun English, drawn as moving pictures. The shop, its customers and the
learner are made up. To add an app or a demo, add it to `demoApps` in `src/data/demos.ts` and give its
picture to `src/demos/DemosPage.tsx`.

| Path                   | What lives there                                                          |
| ---------------------- | ------------------------------------------------------------------------- |
| `src/data/demos.ts`    | The apps, their demos, the themes and the personas                        |
| `src/demos/board/`     | 1,000 card frames in perspective on one canvas, filled only in the light  |
| `src/demos/persona/`   | The drag-and-drop poster, the stories it produces and the app they change |
| `src/data/speedrun.ts` | The word cards of the three Speedrun English demos                        |
| `src/demos/speedrun/`  | The typing drill, Hold the Line on one canvas, and Letter Rise            |
| `public/demos-art/`    | The art of Hold the Line and Letter Rise, from Speedrun English itself    |

Each demo plays by itself until the visitor touches it. With reduced motion turned on, nothing
plays and the finished picture is shown instead.

## Before a release

The Marketplace counts in `content.ts` move. Re-read them before a release.
