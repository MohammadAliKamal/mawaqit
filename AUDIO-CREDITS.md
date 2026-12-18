# Muezzin audio build 33

Existing 13 voices: cleaned (silence trim, 70Hz high-pass), loudness-normalized to -16 LUFS / TP -1.5, re-encoded MP3 64kbps mono; notification CAF converted from uncompressed PCM to IMA4 ADPCM (Apple-supported notification format), same filenames/IDs. Abdulbasit Fajr was ~3.5 LU quieter than the rest; now matched.

New voices (CC0 1.0, own-work recordings, redistribution permitted):
- azeez: "The Adhan - Muslim Call to Prayer - Aaqib Azeez" by Atcovi, Wikimedia Commons, CC0. t2/t4 clips + full adhan audio/full/azeez.mp3 (84s).
- cc0adhan: "Beautiful adhan.ogg" by Adam-synagda, Wikimedia Commons, CC0. t2/t4 clips + full adhan audio/full/cc0adhan.mp3 (153s).

All notification clips < 30s. Full adhan files are bundled but not yet wired to a UI control.
