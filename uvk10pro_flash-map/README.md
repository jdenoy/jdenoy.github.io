# UV-K10 Pro external Flash map (F4HWN port)

Dependency-free, bilingual (French/English) map of the 4 MiB BY25Q32ES external
Flash of the Quansheng UV-K10 Pro, as used by the F4HWN UV-K10 Pro port.

Adapted by Johan Denoyer (F4WAT) from the F4HWN flash map by Armel FAUVEAU
([armel.github.io/flash-map](https://github.com/armel/armel.github.io/tree/master/flash-map)),
which describes the 2 MiB PY25Q16 of the UV-K1 / UV-K5 V3.

Layout choices for the K10:

- config bank 0 (channels, VFOs, settings) stays at `0x000000`, as on the UV-K1;
- `0x010000`-`0x1FFFFF` is left to the stock Quansheng firmware (v8.02.15):
  VFOs, settings, APRS, display resources, and the **factory calibration at
  `0x020000`**, which the F4HWN K10 SPI driver refuses to erase or program;
- every shared F4HWN area of the UV-K1 map is moved up by `0x200000` (logo,
  RX/TX log, multiboot slots, config banks 1-4, multiboot state, overlay apps,
  firmware assets, Sonic 4K reserve).

Full rationale: [k10pro-teardown/flash_mapping.md](https://github.com/jdenoy/k10pro-teardown/blob/main/flash_mapping.md).

Open `index.html` directly, or serve the repository locally:

```sh
python3 -m http.server
```

Then open `http://localhost:8000/uvk10pro_flash-map/`.

## Updating the map

All addresses, multiboot constants, descriptions and translations are kept in
`FLASH_MAP` and `I18N` at the top of `flash-map.js` (`K10` = the 2 MiB shift).

1. Check the source files listed in the page footer.
2. Update the affected ranges and both `fr`/`en` descriptions.
3. Update `FLASH_MAP.meta.updated`.
4. Run `node --check uvk10pro_flash-map/flash-map.js`.
5. Open the page and verify both languages at desktop and mobile widths.

Ranges are inclusive. Sizes, slot boundaries and overview proportions are
calculated by JavaScript.
