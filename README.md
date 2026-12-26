# Beyond Screenshot

After downloading and extracting the repository, open the [new workspace](studio/index.html) in your browser. Extend the left edge by 300 samples and check how much data the PNG will carry. The [original interface](index.html) and [architecture diagram](studio/architecture.html) also open locally.

[中文说明](README.zh-CN.md) · Send a PNG to a colleague who just wants to see the curve. Give the same file to a colleague who wants to move the cursor, expand the view or export the samples. Everything runs in a local browser.

![beyond-screenshot in the browser](docs/preview.jpg)

## Reproduce a handoff

Open `index.html` directly in a recent desktop browser. The interface is in Chinese. Start with the generated example or import `examples/sweep.csv`.

1. Set a display interval using the two sample indices. The range includes both endpoints.
2. Set extra samples on each side. On the built-in trace, **300 left, 0 right** shares 1,101 points, including 300 points before the 801 visible samples. The default is zero extra points.
3. Compare the two PNG downloads. Their visible pixels match. The data-bearing PNG contains a machine-readable measurement window. The plain PNG only contains the plot.
4. Reopen the original file. Choose **展开全部数据** to expand to the shared extent, move the cursor to an actual sample, or export a CSV of that extent.

This is useful for time-domain captures, frequency sweeps and review attachments. A regular screenshot does not contain recoverable measurements. Use a numeric export from the original instrument or plotting package.

## Data contract

Accepts simple UTF-8 comma, tab or semicolon tables. Lines starting with # are comments. Remove this marker to keep an instrument header. The first row may contain labels with units. Quote a CSV field containing a comma, for example "dB(S(2,1))". The same label also works directly in TSV. Narrow sweeps display offsets when absolute axis labels would coincide. Editing the visible range pauses export until applied or reverted. Column 1 must strictly increase. Up to eight Y channels share one scale. Keep separate sweeps in separate files. No multiline quoted fields or locale decimal commas. Up to 120,000 rows, with a 24 MB metadata limit and a 48 MB PNG limit. JavaScript numbers preserve numerical values at double precision, not original decimal formatting.

The private ancillary PNG chunk `bsDt` immediately before IEND contains UTF-8 JSON. Version 1 has `labels`, shared `rows` and a zero-based inclusive `view` within those rows. The parser checks chunk bounds and CRC, rejects ambiguous payloads and accepts the older BenchWave v1 text record. CRC detects corruption and does not certify origin.

## Implementation and verification

- `src/wave.js` validates the table, performs nearest-neighbor lookup and constructs a fresh, bounded share payload.
- `src/png.js` handles binary chunks and checksums independently of plotting.
- `src/plot.js` draws the numeric domain at a fixed export resolution. The cursor is never burned into the image.
- `src/app.js` coordinates local files, pointer controls, range selection and downloads.

Run `node --test` with Node 20+. The suite covers round trips, exact sample boundaries, irregular intervals, legacy conversion and corrupt files.

**Sharing limits.** Every recipient can read all attached samples and labels. Review channel names and margins before sending. Re-encoding, image optimization and chat thumbnails can remove the data. Send the original file and keep the source measurements.

## Next steps

Instrument-specific import profiles can normalize preambles and units without changing the PNG format. A comparison view can align two captures with explicit unit conversions. For spectral analysis, a later release should reject uneven sampling unless a resampling method has been selected.
