# Comparatif calibration UV-K1 / UV-K10 Pro

Page sans dépendance comparant les valeurs de calibration d'usine entre un
Quansheng UV-K1 (EEPROM interne, layout UV-K5) et un UV-K10 Pro (flash SPI
externe BY25Q32ES), à partir de dumps réels.

Zones comparées : VOX, batterie, puissance TX, micro, divers (quartz / gains).
Le squelch est documenté comme différence de format (table par niveau côté K1,
paires base/pas côté K10), non comparable valeur à valeur.

Sources :

- UV-K1 : dump EEPROM `ADRASEC27-QK8260700017086.dat`, fenêtre 0x1E00-0x1FFF.
- UV-K10 Pro : dump flash `dump-20261201-164431` (BY25Q32ES 4 Mo, 01/12/2026).
- Lecture firmware : portage F4HWN (`App/settings.c`, `App/radio.c`,
  `App/radio.h`).
