import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { toPng } from 'html-to-image';

/** Instagram-story: 1080 x 1920, oftewel 9:16. */
export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1920;

export class StoryExportError extends Error {}

/** Een traag of kapot asset mag de export hoogstens zo lang ophouden. */
const ASSET_TIMEOUT_MS = 5000;

/**
 * De preview als PNG wegschrijven.
 *
 * `html-to-image` serialiseert de DOM naar een SVG met een `<foreignObject>`, laadt
 * die SVG in een `<img>` en tekent hem op een canvas. Twee gevolgen die het gedrag
 * hier bepalen:
 *
 * 1. Een SVG die als afbeelding geladen wordt, kan zelf niets van het netwerk halen.
 *    Alles -- lettertypen, logo, achtergrond -- moet dus al ingesloten zijn op het
 *    moment dat we renderen. Daarom wordt er gewacht tot fonts en afbeeldingen klaar
 *    zijn, in plaats van tweemaal te renderen en te hopen dat het de tweede keer lukt.
 * 2. Een afbeelding van een andere origin zonder passende CORS-header maakt het canvas
 *    "tainted"; `toDataURL()` gooit dan een `SecurityError`. Het clublogo staat daarom
 *    bij de eigen assets (zie `ClubConfig.logoUrl`).
 */
@Injectable({
  providedIn: 'root'
})
export class StoryExportService {
  private readonly document = inject(DOCUMENT);

  async exportPng(options: {
    target: HTMLElement | null;
    selector?: string;
    filename?: string;
    width?: number;
    height?: number;
  }): Promise<void> {
    const {
      target,
      selector = '.story-canvas',
      filename = 'story-export.png',
      width = STORY_WIDTH,
      height = STORY_HEIGHT
    } = options;

    const element = target && (selector ? target.querySelector<HTMLElement>(selector) : target);
    if (!element) {
      throw new StoryExportError('Geen preview gevonden om te exporteren.');
    }

    await this.waitForAssets(element);

    if (!element.offsetWidth) {
      throw new StoryExportError('De preview heeft geen afmeting.');
    }

    const dataUrl = await toPng(element, {
      // Exact 1080x1920, ongeacht hoe groot de preview op het scherm staat.
      // `pixelRatio: 1` is hier essentieel: html-to-image vermenigvuldigt de
      // canvasmaat ermee, dus de standaardwaarde zou er 3240x5760 van maken.
      canvasWidth: width,
      canvasHeight: height,
      pixelRatio: 1,
      backgroundColor: '#ffffff'
    });

    if (!dataUrl || dataUrl === 'data:,') {
      throw new StoryExportError('De afbeelding kon niet opgebouwd worden.');
    }

    this.download(dataUrl, filename);
  }

  /**
   * Wachten tot alles wat in de afbeelding moet, ook echt geladen is.
   * Vervangt de oude truc om `toPng` tweemaal aan te roepen.
   *
   * Bewust NIET met `HTMLImageElement.decode()`: die belofte settelt in Chrome
   * soms helemaal niet -- ook niet met een `catch`, want ze verwerpt dan evenmin.
   * Dat liet de export onvoorspelbaar hangen. `complete` plus de load/error-events
   * zeggen genoeg om veilig op een canvas te tekenen.
   */
  private async waitForAssets(element: HTMLElement): Promise<void> {
    await withTimeout(this.document.fonts?.ready, ASSET_TIMEOUT_MS);

    const images = [...element.querySelectorAll('img')];
    await withTimeout(Promise.all(images.map(image => waitForImage(image))), ASSET_TIMEOUT_MS);

    // Eén frame, zodat een net toegepaste stijl ook echt getekend is.
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
  }

  private download(dataUrl: string, filename: string): void {
    const link = this.document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    link.click();
  }
}

function waitForImage(image: HTMLImageElement): Promise<void> {
  if (image.complete) {
    // Ook bij een mislukte afbeelding (naturalWidth 0) is er niets meer te wachten.
    return Promise.resolve();
  }
  return new Promise<void>(resolve => {
    const done = () => resolve();
    image.addEventListener('load', done, { once: true });
    image.addEventListener('error', done, { once: true });
  });
}

/** Wacht op `promise`, maar nooit langer dan `ms`. */
function withTimeout(promise: Promise<unknown> | undefined, ms: number): Promise<void> {
  if (!promise) {
    return Promise.resolve();
  }
  return Promise.race([
    promise.then(() => undefined, () => undefined),
    new Promise<void>(resolve => setTimeout(resolve, ms))
  ]);
}
