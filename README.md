<div align="center">

<a href="https://overgrow.spreadsheets600.workers.dev"><img src="docs/hero.png" alt="The word Overgrow in white pixel letters with roses, daisies and butterflies growing out of it" width="100%"></a>

# Overgrow

**Type a name. Watch it bloom.**

Pixel flowers, cacti, mushrooms and ivy grow out of your letters, one square at a time.<br>
Save the garden as an SVG, a PNG or a video.

[**Open Overgrow →**](https://overgrow.spreadsheets600.workers.dev)

</div>

<br>

## Six gardens

<table>
  <tr>
    <td width="33%"><img src="docs/meadow.png" alt="Meadow scene"><br><b>Meadow</b><br><sub>Roses, daisies and tulips, with butterflies</sub></td>
    <td width="33%"><img src="docs/sakura.png" alt="Sakura scene"><br><b>Sakura</b><br><sub>Cherry branches and falling petals</sub></td>
    <td width="33%"><img src="docs/sunflower.png" alt="Sunflower scene"><br><b>Sunflower</b><br><sub>Tall sunflowers and busy bees</sub></td>
  </tr>
  <tr>
    <td><img src="docs/desert.png" alt="Desert scene"><br><b>Desert</b><br><sub>Flowering cacti and a cat asleep on a letter</sub></td>
    <td><img src="docs/forest.png" alt="Night forest scene"><br><b>Night forest</b><br><sub>Ferns, toadstools and fireflies</sub></td>
    <td><img src="docs/ivy.png" alt="Rainy ivy scene"><br><b>Rainy ivy</b><br><sub>Climbing ivy, trailing vines and rain</sub></td>
  </tr>
</table>

## Make it yours

<img src="docs/app.png" alt="The Overgrow editor with the Growth panel open over a sunflower garden" width="100%">

- **Density.** From a few stems to fully overgrown. Moss and little plants on top of the letters come in as it fills up.
- **Letters.** Four pixel fonts: Jersey, Silkscreen, Pixelify and Jacquard.
- **Colour.** Pick one colour for every flower, recolour the letters, change the background or remove it.
- **Extras.** Butterflies, bees, fireflies, falling petals, rain and a sleeping cat. Mix them across scenes.
- **Shuffle.** A new seed grows a new garden from the same name.
- **Share.** Every setting lives in the link, so the person you send it to sees the same garden.

## Save it

| Format | What you get |
| --- | --- |
| **SVG** | Crisp vector squares at any size, with no background if you like |
| **PNG** | A large, pixel-perfect image |
| **MP4** | The garden growing, at 30 fps, up to 1080p. Browsers without H.264 encoding save WebM instead |

Choose **Fit**, **Square**, **16:9** or **3:1** to frame it for a profile picture, a video or a banner.

## Run it locally

No build step, no runtime dependencies. Just plain ES modules served as static files.

```sh
bun run dev      # local server through Wrangler
bun test         # garden, SVG and MP4 tests
bun run deploy   # publish to Cloudflare Workers
```

## How it works

Each letter is drawn in a pixel font and read back as a grid of dots. Plants grow from a seeded random number generator, keyed by the seed, scene, density, font and letter. The same link always grows the same garden, and the other letters keep their plants while you type. One function returns every square at any moment in time. The live canvas, the SVG, the PNG and each video frame are all drawn from it. MP4 files are encoded with WebCodecs and written by a small built-in MP4 muxer.

## Credits

The idea comes from [Type Garden](https://type-garden.vercel.app). The code and every flower here were drawn from scratch.
