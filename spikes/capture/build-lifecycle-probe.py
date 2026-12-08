"""Build a static executeScript function. Paste output only in the owned worker DevTools."""
from pathlib import Path
root = Path(__file__).parent
print((root / 'lifecycle-probe.js').read_text().replace('/* CHIRP_CAPTURE_SOURCE */', (root / 'capture.js').read_text()))
