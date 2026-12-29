# Carousel Lab

**[carousellab.risanb.com](https://carousellab.risanb.com)**

Turns photos into seamless carousels for Instagram, in the browser. A photo, a line or a background goes on from one
slide to the next one.

- 20 designs that lay out any number of photos by themselves, and find what matters in each photo.
- 10 designs for the profile grid: one picture that is cut into 3, 6 or 9 posts, numbered in the order of posting.
- Film looks from [Film Lab](https://github.com/risan/filmlab), 21 palettes and palettes made from the photos.
- A free editor: move, resize, flip, fit or fill photos, adjust light and warmth, add EXIF stamps, words, tape and drawings.
- From scratch: empty slides, preset and custom grids with merged cells, layers, exact places and opacity.
- Saves up to 20 slides as JPEG or PNG, in 4:5, 3:4, 1:1 and 9:16.
- No server: photos are read, drawn and kept on the device. `public/_headers` forbids requests to other sites.

## Development

Needs Node.js 24.

```sh
npm install
npm run dev
npm test                             # unit tests
npm run build && npm run test:e2e    # browser tests on the built site
npm run typecheck && npm run lint && npm run format
```

`npm run showcase` draws the pictures of the home page again. Run it after a change to a design, while
`npm run dev -- --port 4391` runs in another terminal.

## How it works

| Folder            | What it does                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------- |
| `src/lib`         | The core, without Vue: photos, palettes, frames, drawings, backgrounds, film, saving        |
| `src/lib/designs` | The designs. `plan.ts` chooses layouts for the photos, `kit.ts` is what a design draws with |
| `src/editor`      | The editor in Vue. `state.ts` holds the open carousel, its history and all changes          |
| `src/pages`       | The home page and the page with the editor, built with Astro                                |

The whole carousel is one drawing. A place counts in pixels of a slide that is 1080 wide, and the x axis runs over all
slides. Each slide is a window on that drawing, on the screen and in the saved file (`src/lib/render.ts`). That is why
the slides always fit together.

A design does not know the photos. It offers covers and spreads with frames, and the planner takes the ones that cut
off the least of the next photos. To add a design, write covers and spreads like those in `src/lib/designs/quiet.ts`
and add it to `src/lib/designs/index.ts`. The unit tests then try it with 1 to 40 photos in all four shapes.

A profile grid is the same drawing with three slides and one to three rows (`rows` in `src/lib/types.ts`). Each tile is
saved on its own, from the bottom right to the top left. Its designs are in `src/lib/designs/grids.ts`. They get the
shapes of the photos and draw the frames themselves, or let `mosaic.ts` find a layout that crops little.

Colours have roles (`paper`, `ink`, `accent`, `soft`), so a palette recolours everything.

## Deployment

Static files on Cloudflare Workers: `npm run deploy -- --profile <name>`. The address is in `cloudflare.config.ts`. When
the profile can use more than one account, also set `CLOUDFLARE_ACCOUNT_ID`.

## Licence

GPL-3.0-or-later, because Film Lab is. The sample photos are from Unsplash, see `public/samples/about.txt`.
