import {
  afterRender, ChangeDetectionStrategy, Component, computed, ElementRef, input, signal, viewChild
} from '@angular/core';
import { DatePipe } from '@angular/common';

export interface StoryGame {
  id: string;
  title: string;
  /** `null` zolang de aanvangstijd niet vastligt. */
  start: Date | null;
}

export interface StoryDayGroup {
  date: Date;
  games: StoryGame[];
}

/**
 * Onder deze schaal wordt de tekst te klein om nog te lezen. Past de inhoud daar
 * niet in, dan wordt er afgeknipt -- en dat zegt het component er dan bij.
 */
const MIN_READABLE_SCALE = 0.55;

@Component({
  selector: 'app-story-preview',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './story-preview.component.html',
  styleUrl: './story-preview.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StoryPreviewComponent {
  readonly groups = input.required<StoryDayGroup[]>();
  readonly backgroundUrl = input<string | null>(null);
  readonly fillPills = input(false);
  readonly showLogo = input(false);
  readonly logoUrl = input<string | null>(null);
  readonly logoMarginTop = input(0);
  readonly logoMarginBottom = input(0);
  readonly title = input('');
  readonly logoPosition = input<'left' | 'center' | 'right'>('center');
  readonly backgroundSettings = input({
    zoom: 110,
    positionX: 50,
    positionY: 50,
    blur: 0,
    brightness: 90,
    contrast: 90,
    saturate: 80,
    overlay: 35
  });

  private readonly canvasRef = viewChild<ElementRef<HTMLElement>>('canvas');
  private readonly contentRef = viewChild<ElementRef<HTMLElement>>('content');

  /** Hoeveel de inhoud verkleind wordt om op het vaste 9:16-vlak te passen. */
  readonly fitScale = signal(1);

  /** Past de inhoud er zelfs verkleind niet op? Dan wordt er afgeknipt. */
  readonly isClipped = signal(false);

  readonly totalGames = computed(() =>
    this.groups().reduce((total, group) => total + group.games.length, 0)
  );

  constructor() {
    // `afterRender` met de read-fase is de bedoelde plek om layout op te meten:
    // ze draait na elke render, met een opgebouwde DOM, en buiten zone.js om.
    //
    // Eerder stond hier een ResizeObserver. Die vuurde onbetrouwbaar -- zone.js
    // patcht hem niet, dus de signal-write bereikte de OnPush-view niet, en de
    // `zone.run()` die dat moest oplossen hing de meting aan change detection vast
    // en hield de hoofdthread bezig tijdens het exporteren.
    //
    // Dit schrijft een signaal vanuit een render-hook, wat een nieuwe render
    // uitlokt. Dat convergeert na één extra doorloop, omdat de meting niet
    // verandert door wat ze zelf schrijft: een `transform` raakt de layout niet.
    afterRender({
      read: () => {
        const canvas = this.canvasRef()?.nativeElement;
        const content = this.contentRef()?.nativeElement;
        if (canvas && content) {
          this.fit(canvas, content);
        }
      }
    });
  }

  private fit(canvas: HTMLElement, content: HTMLElement) {
    const style = getComputedStyle(canvas);
    const available = canvas.clientHeight
      - parseFloat(style.paddingTop)
      - parseFloat(style.paddingBottom);
    const needed = content.offsetHeight;

    if (available <= 0 || needed <= 0) {
      return;
    }

    const exact = available / needed;
    this.fitScale.set(Math.min(1, Math.max(exact, MIN_READABLE_SCALE)));
    this.isClipped.set(exact < MIN_READABLE_SCALE);
  }

  readonly canvasStyle = computed(() => ({
    '--story-fit': String(this.fitScale())
  }));

  readonly backgroundStyle = computed(() => {
    const url = this.backgroundUrl();
    if (!url) {
      return {};
    }
    const settings = this.backgroundSettings();
    return {
      backgroundImage: `url(${url})`,
      backgroundSize: `${settings.zoom}%`,
      backgroundPosition: `${settings.positionX}% ${settings.positionY}%`,
      filter: `blur(${settings.blur}px) brightness(${settings.brightness}%) ` +
        `contrast(${settings.contrast}%) saturate(${settings.saturate}%)`
    };
  });

  readonly overlayStyle = computed(() => ({
    opacity: `${this.backgroundSettings().overlay / 100}`
  }));

  readonly logoStyle = computed(() => ({
    marginTop: `${this.logoMarginTop()}px`,
    marginBottom: `${this.logoMarginBottom()}px`
  }));
}
