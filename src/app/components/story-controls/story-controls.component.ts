import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { BackgroundSettings, StorySettings } from '../../models/story-settings.model';

@Component({
  selector: 'app-story-controls',
  standalone: true,
  imports: [MatButtonModule],
  templateUrl: './story-controls.component.html',
  styleUrl: './story-controls.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StoryControlsComponent {
  readonly settings = input.required<StorySettings>();
  readonly presets = input<{ label: string; values: BackgroundSettings }[]>([]);
  readonly settingsChange = output<StorySettings>();

  onBackgroundSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      this.updateSettings({ backgroundUrl: typeof reader.result === 'string' ? reader.result : null });
    };
    reader.readAsDataURL(file);
  }

  applyPreset(preset: { values: BackgroundSettings }) {
    const current = this.settings().backgroundSettings;
    this.updateSettings({
      backgroundSettings: {
        ...preset.values,
        zoom: current.zoom,
        positionX: current.positionX,
        positionY: current.positionY
      }
    });
  }

  updateBackgroundSetting<K extends keyof BackgroundSettings>(key: K, value: BackgroundSettings[K]) {
    this.updateSettings({
      backgroundSettings: {
        ...this.settings().backgroundSettings,
        [key]: value
      }
    });
  }

  updateSettings(partial: Partial<StorySettings>) {
    this.settingsChange.emit({
      ...this.settings(),
      ...partial
    });
  }
}
