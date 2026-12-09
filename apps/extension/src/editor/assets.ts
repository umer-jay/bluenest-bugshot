import close from './assets/142c3.svg?no-inline';
import color from './assets/0a7eb.svg?no-inline';
import cursor from './assets/63e06.svg?no-inline';
import pencil from './assets/77bcc.svg?no-inline';
import pencilIdle from './assets/pencil-idle.svg?no-inline';
import rectangle from './assets/fc08a.svg?no-inline';
import circle from './assets/7b4cf.svg?no-inline';
import arrow from './assets/4876a.svg?no-inline';
import line from './assets/26f74.svg?no-inline';
import text from './assets/c1516.svg?no-inline';
import pixelate from './assets/23c0d.svg?no-inline';
import separator from './assets/0a3c8.svg?no-inline';
import undo from './assets/ad04a.svg?no-inline';
import redo from './assets/5da90.svg?no-inline';
import divider from './assets/ba637.svg?no-inline';
import propertiesDivider from './assets/e1452.svg?no-inline';
import caret from './assets/40781.svg?no-inline';
import calendar from './assets/51417.svg?no-inline';
import remove from './assets/f5bae.svg?no-inline';
import pdf from './assets/3c372.svg?no-inline';
import regular from './assets/inter-tight-400.ttf';
import medium from './assets/inter-tight-500.ttf';

export const icons = { pencilIdle, close, color, cursor, pencil, rectangle, circle, arrow, line, text, pixelate, separator, undo, redo, divider, propertiesDivider, caret, calendar, remove, pdf };

// FontFace rules inside a shadow root are not consistently registered by browsers.
// Register the bundled faces with the owning document; never fetch fonts at runtime.
let fontsReady: Promise<void> | undefined;
export function loadEditorFonts() {
  return fontsReady ??= Promise.all([
    new FontFace('Chirp Inter Tight', `url("${regular}")`, { weight: '400' }).load(),
    new FontFace('Chirp Inter Tight', `url("${medium}")`, { weight: '500' }).load(),
  ]).then((faces) => { for (const face of faces) document.fonts.add(face); });
}
