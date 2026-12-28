# Portfolio

A notebook drawn with a single line of ink. Blue is what the AI does; red is what a person decides.

![The home page: a handwritten name whose line becomes a network of jobs and cases](public/og.png)

The page is in Spanish. It has three jobs you can try, three real projects told with what went
wrong, and a CV that prints on one sheet of A4.

## What is inside

- **One pen, one line.** Every sheet is a single route of up to 13,000 points, drawn with WebGL2 and
  with a flat 2D fallback. Changing sheet unravels the line on one side while it is written on the
  other. On the home page it visits every connection of the network exactly once.
- **A neural network that learns in your browser.** 196 inputs, 14 neurons, two answers and no
  library: [`src/jobs/parts/brain.ts`](src/jobs/parts/brain.ts).
- **A receipt that has to add up.** Money is kept in whole cents.
- **The recording of a program being written by an AI**, piece by piece, and the finished program in
  a sandboxed frame without network access.
- **A drawer of inventions** that is only downloaded if somebody opens it.

![Sorting parts: six marked by hand in red, six by the network in blue](docs/parts.png)

## Rules it keeps

- The text is in the HTML from the build, so it can be read without JavaScript, or if the script fails.
- No runtime dependencies, no cookies, no requests to other domains, and a strict content security
  policy.
- Less than 200 kB compressed to open it, not counting the font. `npm run size` fails above that, and
  with it the CI.
- No axe violations in any sheet, on a desktop or on a 360 px phone.
- `prefers-reduced-motion` is respected and can also be changed on the page.
- What is recorded says so, and what is made up says so.

## Running it

It needs Node 24 or later.

```sh
npm ci
npm run dev                        # development server
npm run check                      # types, format and unit tests
npx playwright install chromium    # once, before the browser tests
npm run e2e                        # browser tests, desktop and phone
npm run build && npm run size      # production build and its weight
```

`node scripts/take-pictures.mjs` takes the pictures of this file and the one for shared links again.
`node scripts/record-tool.mjs` records the tool again. It uses the Claude Code command line, so it
needs an account.

## Publishing it

1. Fill in [`src/content/profile.json`](src/content/profile.json). Whatever is `null` shows as a red
   gap, and a build with `PUBLISH=1` refuses to finish while a required one is missing. `repository`
   is the address of the repository, like `https://github.com/user/portfolio`, not of the profile.
   `repository` and `linkedin` are optional.
2. In the settings of the repository, under Pages, choose GitHub Actions as the source.
3. Every push to `main` is published if types, format, tests, weight and the search for secrets pass.

Words that must never be on the page can be listed in `tests/private-words.local`, one per line. Git
ignores that file and a test reads it.

## Where things are

| Folder        | What it does                                                               |
| ------------- | -------------------------------------------------------------------------- |
| `src/content` | Every text and figure on the page, and the recording                       |
| `src/render`  | Turns the content into HTML when the site is built                         |
| `src/ink`     | The pen: alphabet, drawings, routes, springs and shaders                   |
| `src/net`     | The network on the home page and the walk through it                       |
| `src/jobs`    | The three jobs                                                             |
| `src/views`   | Navigation, handwriting, cases, CV and contact                             |
| `src/toys`    | The drawer of inventions                                                   |
| `build`       | The Vite plugin that writes the page, its security policy and the icon     |
| `tests`       | Unit tests and browser tests, with an invented profile in `tests/fixtures` |

## Who did what

An AI (Claude) wrote the code, the drawings, the tests and the first draft of the texts. Álvaro
decided what the site is for, that it had to prove itself instead of making claims, and how it
should feel. The projects it tells about are his.

## License

[MIT](LICENSE) for the code. The font, Atkinson Hyperlegible Next, has its own
[Open Font License](https://openfontlicense.org).
