# UV-K10 Pro calibration map

Page sans dépendance qui décode la zone de calibration d'usine du Quansheng
UV-K10 Pro, telle que la lit le portage F4HWN (preset Fusion).

Les valeurs sont extraites d'un dump réel de la flash SPI externe
(BY25Q32ES, 4 Mo), relevé le 01/12/2026. La zone de calibration commence à
`0x20000`, sauf la compensation RSSI qui reste dans la zone RF à `0x100C0`.

Le portage réutilise les offsets UV-K5 et les relocalise avec
`K10_CAL_SHIFT = 0x200A8 - 0x100D0 = 0x0FFD8`.

Zones décodées : squelch (`0x20000`), puissance TX (`0x200A8`), batterie
(`0x20118`), VOX enable (`0x20128`), VOX disable (`0x20140`), micro
(`0x20158`) et divers quartz/gains (`0x20160`).

Sources de lecture : `App/settings.c` (600-669), `App/radio.c` (squelch 628,
puissance 725), `App/radio.h` (K10_CAL_SHIFT).
