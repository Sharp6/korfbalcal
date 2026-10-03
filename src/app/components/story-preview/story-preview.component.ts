import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DatePipe } from '@angular/common';

export interface StoryGame {
  title: string;
  start: Date | string;
}

export interface StoryDayGroup {
  date: Date;
  games: StoryGame[];
}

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

  /** Als `computed`: wordt alleen herberekend als een van de inputs wijzigt. */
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
