"use strict";

/*
 * F4HWN external-flash map, UV-K10 Pro port (BY25Q32ES, 4 MiB).
 *
 * Based on the F4HWN flash map by Armel FAUVEAU (armel/armel.github.io,
 * flash-map/), adapted by Johan Denoyer (F4WAT) for the UV-K10 Pro port.
 *
 * Maintenance rule: physical ranges are inclusive. Update FLASH_MAP.meta.updated,
 * the constants/ranges below, and the bilingual labels together. The UI, sizes,
 * slot boundaries and overview proportions are generated from this data.
 */

const K10 = 0x200000; // every F4HWN area above config bank 0 = UV-K1 address + 2 MiB

const FLASH_MAP = {
  meta: {
    updated: "2026-12-02",
    flashSize: 0x400000,
    eraseSize: 0x1000,
    programSize: 0x100,
  },
  multiboot: {
    slotBase: 0x020000 + K10,
    slotStride: 0x020000,
    slotCount: 5,
    imageOffset: 0x001000,
    maxImageSize: 0x01D800,
    headerSize: 64,
    internalDestination: 0x08002000,
  },
  overview: [
    { id: "profile-0", start: 0x000000, end: 0x00FFFF, kind: "profile", target: "radio-data", short: { fr: "PM", en: "PM" } },
    { id: "stock-low", start: 0x010000, end: 0x01FFFF, kind: "stock", target: "stock-data", short: { fr: "Stock", en: "Stock" } },
    { id: "calibration", start: 0x020000, end: 0x020FFF, kind: "cal", target: "calibration", short: { fr: "Cal", en: "Cal" } },
    { id: "stock-aprs", start: 0x021000, end: 0x04FFFF, kind: "stock", target: "stock-data", short: { fr: "Stock APRS", en: "Stock APRS" } },
    { id: "stock-res", start: 0x050000, end: 0x0A5FFF, kind: "stock", target: "stock-data", short: { fr: "Polices stock", en: "Stock fonts" } },
    { id: "stock-free", start: 0x0A6000, end: 0x1FFFFF, kind: "free", target: "unused", short: { fr: "Vide (stock)", en: "Empty (stock)" } },
    { id: "gap-k10-a", start: 0x200000, end: 0x210FFF, kind: "free", target: "unused", short: { fr: "Libre", en: "Free" } },
    { id: "logo", start: 0x211000, end: 0x211FFF, kind: "shared", target: "logo", short: { fr: "Logo", en: "Logo" } },
    { id: "gap-k10-b", start: 0x212000, end: 0x217FFF, kind: "free", target: "unused", short: { fr: "Libre", en: "Free" } },
    { id: "log", start: 0x218000, end: 0x21FFFF, kind: "log", target: "rxtx-log", short: { fr: "Log", en: "Log" } },
    { id: "slot-0", start: 0x220000, end: 0x23FFFF, kind: "slot", target: "slots", short: { fr: "SM", en: "SM" } },
    { id: "slot-1", start: 0x240000, end: 0x25FFFF, kind: "slot", target: "slots", short: { fr: "S1", en: "S1" } },
    { id: "slot-2", start: 0x260000, end: 0x27FFFF, kind: "slot", target: "slots", short: { fr: "S2", en: "S2" } },
    { id: "slot-3", start: 0x280000, end: 0x29FFFF, kind: "slot", target: "slots", short: { fr: "S3", en: "S3" } },
    { id: "slot-4", start: 0x2A0000, end: 0x2BFFFF, kind: "slot", target: "slots", short: { fr: "S4", en: "S4" } },
    { id: "profile-1", start: 0x2C0000, end: 0x2CFFFF, kind: "profile", target: "profiles", short: { fr: "P1", en: "P1" } },
    { id: "profile-2", start: 0x2D0000, end: 0x2DFFFF, kind: "profile", target: "profiles", short: { fr: "P2", en: "P2" } },
    { id: "profile-3", start: 0x2E0000, end: 0x2EFFFF, kind: "profile", target: "profiles", short: { fr: "P3", en: "P3" } },
    { id: "profile-4", start: 0x2F0000, end: 0x2FFFFF, kind: "profile", target: "profiles", short: { fr: "P4", en: "P4" } },
    { id: "mb-state", start: 0x300000, end: 0x301FFF, kind: "shared", target: "profiles", short: { fr: "États A/B", en: "States A/B" } },
    { id: "apps", start: 0x302000, end: 0x381FFF, kind: "apps", target: "apps", short: { fr: "Apps 1-64", en: "Apps 1-64" } },
    { id: "apps-reserve", start: 0x382000, end: 0x3C9FFF, kind: "apps-reserve", target: "apps", short: { fr: "Extension Apps", en: "App expansion" } },
    { id: "fw-assets", start: 0x3CA000, end: 0x3DDFFF, kind: "assets", target: "fw-assets", short: { fr: "Assets FW", en: "FW assets" } },
    { id: "sonic-4k", start: 0x3DE000, end: 0x3FFFFF, kind: "sonic", target: "sonic-4k", short: { fr: "Sonic 4K", en: "Sonic 4K" } },
  ],
  sections: [
    {
      id: "radio-data", wide: true, range: [0x000000, 0x00FFFF],
      title: { fr: "Profil Main : canaux et paramètres", en: "Profile Main: channels and settings" },
      rows: [
        [0x000000, 0x003FFF, { fr: "1024 canaux mémoire × 16 octets", en: "1024 memory channels × 16 bytes" }],
        [0x004000, 0x007FFF, { fr: "Noms des 1024 canaux × 16 octets ; 10 caractères utilisés", en: "1024 channel names × 16 bytes; 10 characters used" }],
        [0x008000, 0x00880D, { fr: "Attributs de 1024 canaux + 7 VFO × 2 octets : bande, compander, listes de scan…", en: "Attributes for 1024 channels + 7 VFOs × 2 bytes: band, compander, scan lists…" }],
        [0x00880E, 0x00886D, { fr: "Noms des 24 listes de scan × 4 caractères", en: "Names of 24 scan lists × 4 characters" }],
        [0x00886E, 0x008FFF, { fr: "Non attribué", en: "Unallocated" }],
        [0x009000, 0x0090DF, { fr: "7 bandes × 2 VFO × 16 octets", en: "7 bands × 2 VFOs × 16 bytes" }],
        [0x0090E0, 0x0090E8, { fr: "Configuration Fox Hunt / Beacon", en: "Fox Hunt / Beacon configuration" }],
        [0x0090E9, 0x009FFF, { fr: "Non attribué", en: "Unallocated" }],
        [0x00A000, 0x00A181, { fr: "Paramètres F4HWN détaillés ci-dessous", en: "F4HWN settings detailed below" }],
        [0x00A182, 0x00FFFF, { fr: "Non attribué / réserve", en: "Unallocated / reserved" }],
      ],
      record: [
        ["+00…03", { fr: "Fréquence RX", en: "RX frequency" }],
        ["+04…07", { fr: "Offset TX", en: "TX offset" }],
        ["+08", { fr: "Code RX", en: "RX code" }],
        ["+09", { fr: "Code TX", en: "TX code" }],
        ["+0A", { fr: "Types de codes", en: "Code types" }],
        ["+0B", { fr: "Modulation / shift", en: "Modulation / shift" }],
        ["+0C", { fr: "Puissance / BW / locks", en: "Power / BW / locks" }],
        ["+0D…0F", { fr: "DTMF / pas / réserve", en: "DTMF / step / reserved" }],
      ],
      recordTitle: { fr: "Structure d’un canal mémoire (16 octets)", en: "Memory-channel record layout (16 bytes)" },
      note: { fr: "Même disposition que sur l’UV-K1 et à la même adresse : sur le K10 elle recouvre les canaux du codeplug stock (réécrits au premier démarrage F4HWN). Les profils 1 à 4 en sont des copies (0x2C0000+).", en: "Same layout as on the UV-K1, at the same address: on the K10 it overlays the stock codeplug channels (rewritten on the first F4HWN boot). Profiles 1 to 4 are copies of it (0x2C0000+)." },
    },
    {
      id: "settings", range: [0x00A000, 0x00AFFF],
      title: { fr: "Paramètres F4HWN", en: "F4HWN settings" },
      rows: [
        [0x00A000, 0x00A00F, { fr: "Audio, SQL, TOT, locks, VOX, rétroéclairage, dual watch, état courant…", en: "Audio, SQL, TOT, locks, VOX, backlight, dual watch, current state…" }],
        [0x00A010, 0x00A01F, { fr: "Index des canaux/VFO affichés pour A et B, index NOAA", en: "Displayed channel/VFO indexes for A and B, NOAA indexes" }],
        [0x00A020, 0x00A027, { fr: "État du récepteur FM", en: "FM receiver state" }],
        [0x00A028, 0x00A087, { fr: "48 mémoires FM × 2 octets", en: "48 FM memories × 2 bytes" }],
        [0x00A088, 0x00A0A7, { fr: "Réservé", en: "Reserved" }],
        [0x00A0A8, 0x00A0C7, { fr: "Touches, scan, mot de passe, voix, correction RSSI, alarmes, Roger, VFO TX…", en: "Keys, scan, password, voice, RSSI correction, alarms, Roger, TX VFO…" }],
        [0x00A0C8, 0x00A0E7, { fr: "Deux lignes d’accueil de 16 octets ; la première sert aussi d’indicatif Fox Hunt", en: "Two 16-byte welcome lines; the first is also used as the Fox Hunt callsign" }],
        [0x00A0E8, 0x00A0F7, { fr: "Réglages et temporisations DTMF", en: "DTMF settings and timings" }],
        [0x00A0F8, 0x00A12F, { fr: "ANI, kill/revive et séquences DTMF up/down", en: "ANI, kill/revive and DTMF up/down sequences" }],
        [0x00A130, 0x00A137, { fr: "Liste de scan active, priorités, canal d’appel", en: "Active scan list, priorities, call channel" }],
        [0x00A138, 0x00A147, { fr: "Clé AES personnalisée", en: "Custom AES key" }],
        [0x00A148, 0x00A14F, { fr: "Réglages Spectrum", en: "Spectrum settings" }],
        [0x00A150, 0x00A157, { fr: "Restrictions TX, DTMF live, batterie, barre micro, rétroéclairage RX/TX", en: "TX restrictions, live DTMF, battery, microphone bar, RX/TX backlight" }],
        [0x00A158, 0x00A15F, { fr: "Options de build et paramètres spécifiques F4HWN", en: "Build options and F4HWN-specific settings" }],
        [0x00A160, 0x00A16F, { fr: "Chaîne de version du firmware (détection du premier démarrage)", en: "Firmware version string (first-boot detection)" }],
        [0x00A170, 0x00A177, { fr: "Listes de scan mixtes", en: "Mixed scan lists" }],
        [0x00A178, 0x00A17F, { fr: "Réservé", en: "Reserved" }],
        [0x00A180, 0x00A181, { fr: "UV-K10 Pro : actions du bouton bleu (F3Shrt / F3Long)", en: "UV-K10 Pro: blue side key actions (F3Shrt / F3Long)" }],
      ],
      note: { fr: "Le reste du secteur 0x00A000 est réservé. Octet 0x00A004 : sur le K10, un octet effacé (SET_KEY hors plage) n’est plus lu comme un verrou RescueOps.", en: "The remainder of sector 0x00A000 is reserved. Byte 0x00A004: on the K10, an erased byte (SET_KEY out of range) is no longer read as a RescueOps lock." },
    },
    {
      id: "logo", range: [0x211000, 0x211FFF],
      title: { fr: "Logo de démarrage", en: "Boot logo" },
      rows: [
        [0x211000, 0x211007, { fr: "En-tête du logo, réservé", en: "Reserved logo header" }],
        [0x211008, 0x211407, { fr: "Bitmap 128 × 64 monochrome au format ST7565", en: "128 × 64 monochrome bitmap in ST7565 format" }],
        [0x211408, 0x211FFF, { fr: "Reste du secteur, réservé", en: "Remainder of the sector, reserved" }],
      ],
      note: { fr: "UV-K1 0x011000 + 2 Mio. Écrit par UV Studio via la fenêtre EEPROM 0xC000.", en: "UV-K1 0x011000 + 2 MiB. Written by UV Studio through the EEPROM window 0xC000." },
    },
    {
      id: "calibration", wide: true, range: [0x020000, 0x020FFF],
      title: { fr: "Calibration usine (stock, lecture seule)", en: "Factory calibration (stock, read only)" },
      rows: [
        [0x020000, 0x0200A7, { fr: "7 enregistrements squelch × 24 octets : paires (base, pas signé) pour RSSI ouverture/fermeture, bruit ouverture/fermeture, glitch fermeture/ouverture ; valeur au niveau n = base + (n-1) × pas", en: "7 squelch records × 24 bytes: (base, signed step) pairs for RSSI open/close, noise open/close, glitch close/open; value at level n = base + (n-1) × step" }],
        [0x0200A8, 0x020117, { fr: "Puissance TX : 7 bandes × 16 octets (bas/moyen/haut × 3 points DAC)", en: "TX power: 7 bands × 16 bytes (low/mid/high × 3 DAC points)" }],
        [0x020118, 0x020123, { fr: "Calibration batterie, 6 × u16", en: "Battery calibration, 6 × u16" }],
        [0x020124, 0x020127, { fr: "Remplissage, vierge", en: "Padding, blank" }],
        [0x020128, 0x02013B, { fr: "Seuils VOX1, niveaux 0 à 9", en: "VOX1 thresholds, levels 0 to 9" }],
        [0x02013C, 0x02013F, { fr: "Remplissage, vierge", en: "Padding, blank" }],
        [0x020140, 0x020153, { fr: "Seuils VOX0, niveaux 0 à 9", en: "VOX0 thresholds, levels 0 to 9" }],
        [0x020154, 0x020157, { fr: "Remplissage, vierge", en: "Padding, blank" }],
        [0x020158, 0x02015C, { fr: "Gains micro", en: "Microphone gains" }],
        [0x02015D, 0x02015F, { fr: "Remplissage, vierge", en: "Padding, blank" }],
        [0x020160, 0x020167, { fr: "Correction quartz, gains volume et DAC", en: "Crystal correction, volume and DAC gains" }],
        [0x020168, 0x020FFF, { fr: "Reste du secteur (données jusqu’à 0x0201FF, puis vide)", en: "Remainder of the sector (data up to 0x0201FF, then blank)" }],
      ],
      note: { fr: "Propre à chaque radio. À partir de 0x0200A8, c’est exactement la disposition UV-K5 0x1ED0…0x1F8F, décalée. Le pilote SPI F4HWN K10 refuse tout effacement/écriture de ce secteur (multiboot compris) ; UV Studio K10 Pro en sauvegarde les 512 premiers octets (fenêtre EEPROM 0xB000), la restauration est désactivée.", en: "Device-specific. From 0x0200A8 on it is exactly the UV-K5 0x1ED0…0x1F8F layout, shifted. The F4HWN K10 SPI driver refuses any erase/program of this sector (multiboot included); UV Studio K10 Pro backs up its first 512 bytes (EEPROM window 0xB000), restore is disabled." },
    },
    {
      id: "stock-data", wide: true, range: [0x010000, 0x0A5FFF],
      title: { fr: "Données du firmware stock Quansheng (v8.02.15), non utilisées par F4HWN", en: "Stock Quansheng firmware data (v8.02.15), not used by F4HWN" },
      rows: [
        [0x010000, 0x01037F, { fr: "14 VFO (7 bandes × A/B), enregistrements de 64 octets", en: "14 VFOs (7 bands × A/B), 64-byte records" }],
        [0x010380, 0x010FFF, { fr: "Vide dans le dump stock", en: "Blank in the stock dump" }],
        [0x011000, 0x0113E6, { fr: "Drapeaux des 999 canaux (index de bande, 0xFF = vide)", en: "Flags of the 999 channels (band index, 0xFF = empty)" }],
        [0x0113E7, 0x0113ED, { fr: "Drapeaux des 7 VFO (00 à 06)", en: "Flags of the 7 VFOs (00 to 06)" }],
        [0x0113EE, 0x011FFF, { fr: "Vide dans le dump stock", en: "Blank in the stock dump" }],
        [0x012000, 0x012FFF, { fr: "Préréglages du récepteur broadcast (FM/LW/MW/SW)", en: "Broadcast-receiver presets (FM/LW/MW/SW)" }],
        [0x013000, 0x014FFF, { fr: "Paramètres généraux 1 et 2", en: "General settings 1 and 2" }],
        [0x015000, 0x01500F, { fr: "2 enregistrements de 8 octets contenant des numéros de canaux (1004, 1005, 1012) : index d’affichage probables (observé)", en: "2 records of 8 bytes holding channel numbers (1004, 1005, 1012): probably display indexes (observed)" }],
        [0x015010, 0x015FFF, { fr: "Vide dans le dump stock", en: "Blank in the stock dump" }],
        [0x016000, 0x016FFF, { fr: "Listes de scan (32)", en: "Scan lists (32)" }],
        [0x017000, 0x018FFF, { fr: "Vide dans le dump stock", en: "Blank in the stock dump" }],
        [0x019000, 0x01BFFF, { fr: "Blocs de paramètres, contacts DTMF / 5 tons", en: "Parameter blocks, DTMF / 5-tone contacts" }],
        [0x01C000, 0x01DFFF, { fr: "Vide dans le dump stock", en: "Blank in the stock dump" }],
        [0x01E000, 0x01EFFF, { fr: "Configuration APRS", en: "APRS configuration" }],
        [0x01F000, 0x01FFFF, { fr: "Vide dans le dump stock", en: "Blank in the stock dump" }],
        [0x020000, 0x020FFF, { fr: "Calibration usine (détaillée dans sa section)", en: "Factory calibration (detailed in its own section)" }],
        [0x021000, 0x021FFF, { fr: "Vide dans le dump stock", en: "Blank in the stock dump" }],
        [0x022000, 0x02DFFF, { fr: "Données et messages APRS reçus", en: "Received APRS data and messages" }],
        [0x02E000, 0x031FFF, { fr: "Messages APRS prédéfinis", en: "Predefined APRS messages" }],
        [0x032000, 0x04FFFF, { fr: "Vide dans le dump stock", en: "Blank in the stock dump" }],
        [0x050000, 0x0A5FFF, { fr: "Ressources d’affichage : table pinyin, glyphes latins et chinois", en: "Display resources: pinyin table, Latin and Chinese glyphs" }],
      ],
      note: { fr: "Laissées intactes pour un retour propre au firmware d’usine. Sur la carte UV-K1, cette plage porte la calibration (0x010000), le logo, le journal et les slots multiboot : un build UV-K1 écrase donc la calibration usine du K10.", en: "Left intact for a clean return to the factory firmware. On the UV-K1 map this range holds the calibration (0x010000), the logo, the log and the multiboot slots: a UV-K1 build therefore overwrites the K10 factory calibration." },
    },
    {
      id: "slots", wide: true, range: [0x220000, 0x2BFFFF],
      title: { fr: "Slots firmware multiboot", en: "Multiboot firmware slots" },
      slotSection: true,
      rows: [
        ["slot + 0x0000", "0x003F", { fr: "En-tête FMB1 de 64 octets : magic, version, flags, taille, CRC32, nom et version", en: "64-byte FMB1 header: magic, version, flags, size, CRC32, name and version" }],
        ["slot + 0x1000", "0x1E7FF", { fr: "Image binaire, 118 Kio maximum, destinée à la Flash interne 0x08002000", en: "Binary image, up to 118 KiB, targeting internal Flash at 0x08002000" }],
        ["slot + 0x1E800", "0x1FFFF", { fr: "Marge de 6 Kio après l’image maximale", en: "6 KiB spare area after the maximum image" }],
      ],
      note: { fr: "UV-K1 0x020000 + 2 Mio : sur le K10, l’adresse UV-K1 du slot 0 est celle de la calibration usine. Slot 0 = backup du firmware « Main » ; slots 1-4 gérés depuis UV Studio.", en: "UV-K1 0x020000 + 2 MiB: on the K10 the UV-K1 address of slot 0 is the factory calibration. Slot 0 = backup of the “Main” firmware; slots 1-4 are managed from UV Studio." },
    },
    {
      id: "rxtx-log", range: [0x218000, 0x21FFFF],
      title: { fr: "Journal RX/TX", en: "RX/TX log" },
      rows: [
        [0x218000, 0x21FFFF, { fr: "Journal circulaire RX/TX : 1024 entrées × 32 octets", en: "Circular RX/TX log: 1024 entries × 32 bytes" }],
      ],
      note: { fr: "UV-K1 0x018000 + 2 Mio.", en: "UV-K1 0x018000 + 2 MiB." },
    },
    {
      id: "profiles", range: [0x2C0000, 0x301FFF],
      title: { fr: "Banks de config : profils 1 à 4", en: "Config banks: profiles 1 to 4" },
      rows: [
        [0x2C0000, 0x2CFFFF, { fr: "Profil 1 : copie privée des canaux et paramètres (64 Kio ; ~44 Kio utilisés)", en: "Profile 1: private copy of channels and settings (64 KiB; ~44 KiB used)" }],
        [0x2D0000, 0x2DFFFF, { fr: "Profil 2 : canaux et paramètres", en: "Profile 2: channels and settings" }],
        [0x2E0000, 0x2EFFFF, { fr: "Profil 3 : canaux et paramètres", en: "Profile 3: channels and settings" }],
        [0x2F0000, 0x2FFFFF, { fr: "Profil 4 : canaux et paramètres", en: "Profile 4: channels and settings" }],
        [0x300000, 0x300FFF, { fr: "Marqueur multiboot A « FMP3 » (24 octets) : génération, identité du firmware, slot et bank actifs, CRC32", en: "Multiboot marker A “FMP3” (24 bytes): generation, firmware identity, active slot and bank, CRC32" }],
        [0x301000, 0x301FFF, { fr: "Marqueur multiboot B : même format, écrit en alternance avec A", en: "Multiboot marker B: same format, written alternately with A" }],
      ],
      note: { fr: "UV-K1 0x0C0000 / 0x100000 + 2 Mio. Le profil 0 reste en 0x000000. Frontière du banking : tout accès < 0x010000 est redirigé dans la bank active.", en: "UV-K1 0x0C0000 / 0x100000 + 2 MiB. Profile 0 stays at 0x000000. Banking boundary: every access below 0x010000 is redirected into the active bank." },
    },
    {
      id: "apps", range: [0x302000, 0x3C9FFF],
      title: { fr: "Apps Overlay et réserve d’extension", en: "Overlay apps and expansion reserve" },
      rows: [
        [0x302000, 0x381FFF, { fr: "64 slots de 8 Kio", en: "64 slots of 8 KiB" }],
        [0x382000, 0x3C9FFF, { fr: "Réserve contiguë pour 36 slots supplémentaires", en: "Contiguous reserve for 36 additional slots" }],
        ["slot + 0x0000", "0x003F", { fr: "En-tête FAP1 de 64 octets", en: "64-byte FAP1 header" }],
        ["slot + 0x0040", "0x00FF", { fr: "Config de l’app et nom du propriétaire", en: "App config and owner name" }],
        ["slot + 0x0100", "0x0FFF", { fr: "Assets de l’app (3840 octets max)", en: "App assets (up to 3840 bytes)" }],
        ["slot + 0x1000", "0x1FFF", { fr: "Secteur code de 4 Kio, copié dans l’overlay RAM", en: "4 KiB code sector, copied into the RAM overlay" }],
      ],
      note: { fr: "UV-K1 0x102000 + 2 Mio. Les touches propres au K10 (A/B, V/M, BAND, bouton bleu) arrivent dans les apps avec les codes 20 à 23.", en: "UV-K1 0x102000 + 2 MiB. The K10-only keys (A/B, V/M, BAND, blue key) reach the apps with codes 20 to 23." },
    },
    {
      id: "fw-assets", range: [0x3CA000, 0x3DDFFF],
      title: { fr: "Assets firmware : polices, menus, QR", en: "Firmware assets: fonts, menus, QR" },
      rows: [
        [0x3CA000, 0x3CDFFF, { fr: "Zone du slot Main (slot 0)", en: "Zone of the Main slot (slot 0)" }],
        [0x3CE000, 0x3D1FFF, { fr: "Zone du slot 1", en: "Zone of slot 1" }],
        [0x3D2000, 0x3D5FFF, { fr: "Zone du slot 2", en: "Zone of slot 2" }],
        [0x3D6000, 0x3D9FFF, { fr: "Zone du slot 3", en: "Zone of slot 3" }],
        [0x3DA000, 0x3DDFFF, { fr: "Zone du slot 4", en: "Zone of slot 4" }],
        ["zone + 0x0000", "0x001F", { fr: "En-tête FWA1 de 32 octets (magic, version, taille, CRC32, build-id GNU)", en: "32-byte FWA1 header (magic, version, size, CRC32, GNU build-id)" }],
        ["zone + 0x0020", "0x3FFF", { fr: "Section .fw_assets du firmware", en: "The firmware .fw_assets section" }],
      ],
      note: { fr: "UV-K1 0x1CA000 + 2 Mio. Le pack doit venir de la même build que le firmware (build-id), sinon l’écran reste vide.", en: "UV-K1 0x1CA000 + 2 MiB. The pack must come from the same build as the firmware (build-id), otherwise the screen stays blank." },
    },
    {
      id: "sonic-4k", range: [0x3DE000, 0x3FFFFF],
      title: { fr: "Réservation Sonic 4K", en: "Sonic 4K reservation" },
      rows: [
        [0x3DE000, 0x3EDFFF, { fr: "4096 canaux mémoire × 16 octets", en: "4096 memory channels × 16 bytes" }],
        [0x3EE000, 0x3FDFFF, { fr: "Noms des 4096 canaux × 16 octets", en: "4096 channel names × 16 bytes" }],
        [0x3FE000, 0x3FFFFF, { fr: "Attributs des 4096 canaux × 2 octets", en: "Attributes for 4096 channels × 2 bytes" }],
      ],
      note: { fr: "UV-K1 0x1DE000 + 2 Mio, gardée pour l’interopérabilité avec Sonic 4K.", en: "UV-K1 0x1DE000 + 2 MiB, kept for interoperability with Sonic 4K." },
    },
    {
      id: "unused", multiRange: true, range: [0x0A6000, 0x217FFF],
      title: { fr: "Zones non attribuées", en: "Unallocated areas" },
      rows: [
        [0x0A6000, 0x1FFFFF, { fr: "Vide dans le dump stock, non utilisé par F4HWN", en: "Blank in the stock dump, not used by F4HWN" }],
        [0x200000, 0x210FFF, { fr: "Libre", en: "Free" }],
        [0x212000, 0x217FFF, { fr: "Libre (miroir de 0x012000-0x017FFF de l’UV-K1)", en: "Free (mirror of UV-K1 0x012000-0x017FFF)" }],
      ],
      note: { fr: "Trois zones non contiguës, 1476 Kio au total (environ 1,44 Mio). Le reste du haut de la puce est réservé aux zones F4HWN même lorsqu’elles sont vides (slots multiboot, banks, apps et leur extension, assets, Sonic 4K) ; les trous vides de la zone stock (0x010000-0x0A5FFF) restent au firmware d’origine.", en: "Three non-contiguous areas, 1476 KiB in total (about 1.44 MiB). The rest of the upper half of the chip is reserved for F4HWN areas even when empty (multiboot slots, banks, apps and their expansion, assets, Sonic 4K); the blank holes of the stock area (0x010000-0x0A5FFF) stay with the factory firmware." },
    },
  ],
};

const I18N = {
  fr: {
    eyebrow: "F4HWN · UV-K10 Pro · Référence développeur",
    title: "Carte de la Flash externe UV-K10 Pro",
    subtitle: "BY25Q32ES · 4 Mio · offsets physiques 0x000000 à 0x3FFFFF",
    overviewTitle: "Vue globale",
    overviewSubtitle: "Effacement par secteurs de 4 Kio · programmation par pages de 256 octets",
    updated: "Mise à jour :",
    sourceTitle: "Sources :",
    sourceIntro: "cette carte est dérivée des constantes du portage F4HWN UV-K10 Pro et du dump d’une radio d’origine.",
    mappingWarning: "Portage F4HWN UV-K10 Pro (Johan Denoyer, F4WAT) : la banque de config 0 reste en 0x000000, 0x010000-0x1FFFFF reste au firmware stock (calibration usine en 0x020000, protégée en écriture), et toutes les zones partagées F4HWN sont celles de l’UV-K1 + 0x200000. Carte d’origine F4HWN par Armel FAUVEAU.",
    address: "Adresses inclusives",
    size: "Taille",
    content: "Contenu",
    record: "Enregistrement",
    slot: "Slot",
    header: "Secteur header",
    image: "Image",
    spare: "Réserve",
    legend: { cal: "Calibration usine", stock: "Données stock", shared: "Données partagées", profile: "Config par profil", slot: "Images multiboot", apps: "Apps actives", "apps-reserve": "Extension Apps réservée", assets: "Assets firmware", sonic: "Réservé Sonic 4K", log: "Journal RX/TX", free: "Non attribué" },
  },
  en: {
    eyebrow: "F4HWN · UV-K10 Pro · Developer reference",
    title: "UV-K10 Pro external Flash map",
    subtitle: "BY25Q32ES · 4 MiB · physical offsets 0x000000 to 0x3FFFFF",
    overviewTitle: "Overview",
    overviewSubtitle: "4 KiB erase sectors · 256-byte program pages",
    updated: "Updated:",
    sourceTitle: "Sources:",
    sourceIntro: "this map is derived from the constants of the F4HWN UV-K10 Pro port and from a dump of a factory radio.",
    mappingWarning: "F4HWN UV-K10 Pro port (Johan Denoyer, F4WAT): config bank 0 stays at 0x000000, 0x010000-0x1FFFFF is left to the stock firmware (factory calibration at 0x020000, write-protected), and every shared F4HWN area is the UV-K1 one + 0x200000. Original F4HWN map by Armel FAUVEAU.",
    address: "Inclusive addresses",
    size: "Size",
    content: "Contents",
    record: "Record",
    slot: "Slot",
    header: "Header sector",
    image: "Image",
    spare: "Spare",
    legend: { cal: "Factory calibration", stock: "Stock data", shared: "Shared data", profile: "Per-profile config", slot: "Multiboot images", apps: "Active apps", "apps-reserve": "Reserved app expansion", assets: "Firmware assets", sonic: "Reserved for Sonic 4K", log: "RX/TX log", free: "Unallocated" },
  },
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const text = (value, language) => typeof value === "string" ? value : value[language];
const rangeSize = (start, end) => end - start + 1;

function hex(value, width = 6) {
  if (typeof value === "string") return value;
  return `0x${value.toString(16).toUpperCase().padStart(width, "0")}`;
}

function formatSize(bytes, language) {
  if (bytes >= 1024 && bytes % 1024 === 0) return `${bytes / 1024} ${language === "fr" ? "Kio" : "KiB"}`;
  return `${bytes} ${language === "fr" ? "o" : bytes === 1 ? "byte" : "bytes"}`;
}

function make(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;
  return element;
}

function getInitialLanguage() {
  const query = new URLSearchParams(window.location.search).get("lang");
  if (query === "fr" || query === "en") return query;
  let stored = null;
  try {
    stored = window.localStorage.getItem("f4hwn-flash-map-language");
  } catch (_) {
    // Some browsers restrict storage for file:// pages; language selection still works.
  }
  if (stored === "fr" || stored === "en") return stored;
  return navigator.language.toLowerCase().startsWith("fr") ? "fr" : "en";
}

function validateFlashMap() {
  let expectedStart = 0;
  for (const zone of FLASH_MAP.overview) {
    if (zone.start !== expectedStart || zone.end < zone.start) {
      throw new Error(`Invalid overview range near ${zone.id}: expected ${hex(expectedStart)}, found ${hex(zone.start)}–${hex(zone.end)}`);
    }
    expectedStart = zone.end + 1;
  }
  if (expectedStart !== FLASH_MAP.meta.flashSize) {
    throw new Error(`Overview covers ${hex(expectedStart)} bytes instead of ${hex(FLASH_MAP.meta.flashSize)}`);
  }
  // UV-K10 Pro: the detail tables must describe every byte as well (numeric
  // rows, plus the slot section whose rows are slot-relative).
  const covered = [];
  for (const section of FLASH_MAP.sections) {
    if (section.slotSection) covered.push(section.range);
    for (const [start, end] of section.rows) if (typeof start === "number") covered.push([start, end]);
  }
  covered.sort((a, b) => a[0] - b[0]);
  let next = 0;
  for (const [start, end] of covered) {
    if (start > next) throw new Error(`Detail tables do not describe ${hex(next)}–${hex(start - 1)}`);
    next = Math.max(next, end + 1);
  }
  if (next !== FLASH_MAP.meta.flashSize) throw new Error(`Detail tables stop at ${hex(next)}`);
}

function renderOverview(language) {
  const bar = $("#memory-bar");
  bar.replaceChildren();
  for (const zone of FLASH_MAP.overview) {
    const bytes = rangeSize(zone.start, zone.end);
    const button = make("button", `memory-segment kind-${zone.kind}`);
    button.type = "button";
    button.style.flexGrow = String(bytes);
    button.dataset.target = zone.target;
    button.title = `${text(zone.short, language)} · ${hex(zone.start)}–${hex(zone.end)} · ${formatSize(bytes, language)}`;
    button.append(make("strong", "", text(zone.short, language)), make("span", "", formatSize(bytes, language)));
    bar.append(button);
  }

  const legend = $("#map-legend");
  legend.replaceChildren();
  for (const kind of ["cal", "stock", "shared", "profile", "slot", "apps", "apps-reserve", "assets", "sonic", "log", "free"]) {
    const item = make("span", "legend-item");
    item.append(make("i", `legend-swatch kind-${kind}`), document.createTextNode(I18N[language].legend[kind]));
    legend.append(item);
  }
}

function renderTable(section, language) {
  const table = make("table", "map-table");
  const head = document.createElement("thead");
  const headRow = document.createElement("tr");
  for (const label of [I18N[language].address, I18N[language].size, I18N[language].content]) {
    headRow.append(make("th", "", label));
  }
  head.append(headRow);
  table.append(head);

  const body = document.createElement("tbody");
  for (const [start, end, description] of section.rows) {
    const row = document.createElement("tr");
    row.append(make("td", "mono", `${hex(start)}–${hex(end)}`));
    row.append(make("td", "", typeof start === "number" ? formatSize(rangeSize(start, end), language) : "-"));
    row.append(make("td", "", text(description, language)));
    body.append(row);
  }
  table.append(body);
  return table;
}

function renderSlots(panel, language) {
  const slots = make("div", "slot-grid");
  const mb = FLASH_MAP.multiboot;
  for (let index = 0; index < mb.slotCount; index += 1) {
    const start = mb.slotBase + index * mb.slotStride;
    const headerEnd = start + mb.imageOffset - 1;
    const imageStart = start + mb.imageOffset;
    const imageEnd = imageStart + mb.maxImageSize - 1;
    const end = start + mb.slotStride - 1;
    const isMain = index === 0;
    const card = make("article", isMain ? "slot-card slot-card-main" : "slot-card");
    const label = isMain ? `${I18N[language].slot} Main` : `${I18N[language].slot} ${index}`;
    card.append(make("h4", "", `${label} · ${hex(start)}–${hex(end)}`));
    const list = document.createElement("dl");
    for (const [label, value] of [
      [I18N[language].header, `${hex(start)}–${hex(headerEnd)}`],
      [I18N[language].image, `${hex(imageStart)}–${hex(imageEnd)}`],
      [I18N[language].spare, `${hex(imageEnd + 1)}–${hex(end)}`],
    ]) {
      list.append(make("dt", "", `${label}:`), make("dd", "", value));
    }
    card.append(list);
    slots.append(card);
  }
  panel.append(slots);
}

function renderRecord(panel, section, language) {
  panel.append(make("p", "panel-note", text(section.recordTitle, language)));
  const layout = make("div", "record-layout");
  for (const [offset, description] of section.record) {
    const field = make("div", "record-field");
    field.append(make("b", "", offset), document.createTextNode(text(description, language)));
    layout.append(field);
  }
  panel.append(layout);
}

function renderSections(language) {
  const container = $("#detail-sections");
  container.replaceChildren();
  for (const section of FLASH_MAP.sections) {
    const panel = make("section", `detail-panel${section.wide ? " wide" : ""}`);
    panel.id = section.id;

    const heading = make("div", "panel-heading");
    const titleGroup = make("div", "");
    titleGroup.append(make("h3", "", text(section.title, language)));
    // Non-contiguous sections (multiRange) show their area count and total
    // size instead of a single start–end span.
    const rangeLabel = section.multiRange
      ? `${section.rows.length} ${language === "fr" ? "zones" : "areas"} · ${formatSize(section.rows.reduce((sum, [start, end]) => sum + rangeSize(start, end), 0), language)}`
      : `${hex(section.range[0])}–${hex(section.range[1])}`;
    heading.append(titleGroup, make("span", "panel-range", rangeLabel));
    panel.append(heading);

    if (section.slotSection) renderSlots(panel, language);
    panel.append(renderTable(section, language));
    if (section.record) renderRecord(panel, section, language);
    if (section.note) panel.append(make("p", "panel-note", text(section.note, language)));
    container.append(panel);
  }
}

function bindSegmentNavigation() {
  $$(".memory-segment").forEach((segment) => {
    segment.addEventListener("click", () => {
      $$(".detail-panel").forEach((panel) => panel.classList.remove("focused"));
      const target = document.getElementById(segment.dataset.target);
      if (!target) return;
      target.classList.add("focused");
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      window.setTimeout(() => target.classList.remove("focused"), 1800);
    });
  });
}

function applyTranslations(language) {
  document.documentElement.lang = language;
  document.title = language === "fr" ? "Carte de la Flash externe F4HWN" : "F4HWN External Flash Map";
  $$('[data-i18n]').forEach((element) => {
    element.textContent = I18N[language][element.dataset.i18n];
  });
  $$("[data-language]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.language === language));
  });
  $("#map-updated").dateTime = FLASH_MAP.meta.updated;
  $("#map-updated").textContent = FLASH_MAP.meta.updated;
}

function render(language) {
  applyTranslations(language);
  renderOverview(language);
  renderSections(language);
  bindSegmentNavigation();
}

let language = getInitialLanguage();
validateFlashMap();
render(language);

$$("[data-language]").forEach((button) => {
  button.addEventListener("click", () => {
    language = button.dataset.language;
    try {
      window.localStorage.setItem("f4hwn-flash-map-language", language);
    } catch (_) {
      // Keep the selected language for this page even if persistence is unavailable.
    }
    render(language);
  });
});
