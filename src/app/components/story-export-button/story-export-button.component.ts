import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { STORY_HEIGHT, STORY_WIDTH, StoryExportService } from '../../services/story-export.service';

@Component({
  selector: 'app-story-export-button',
  standalone: true,
  imports: [MatButtonModule],
  templateUrl: './story-export-button.component.html',
  styleUrl: './story-export-button.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StoryExportButtonComponent {
  private readonly exportService = inject(StoryExportService);

  readonly target = input<HTMLElement | null>(null);
  readonly selector = input('.story-canvas');
  readonly filename = input('story-export.png');
  readonly width = input(STORY_WIDTH);
  readonly height = input(STORY_HEIGHT);
  readonly disabled = input(false);

  readonly exporting = signal(false);
  readonly errorMessage = signal('');

  async exportImage() {
    if (this.exporting() || this.disabled()) {
      return;
    }

    this.exporting.set(true);
    this.errorMessage.set('');
    try {
      await this.exportService.exportPng({
        target: this.target(),
        selector: this.selector(),
        filename: this.filename(),
        width: this.width(),
        height: this.height()
      });
    } catch (error) {
      this.errorMessage.set(
        error instanceof Error && error.message
          ? `Export mislukt: ${error.message}`
          : 'Export mislukt. Probeer opnieuw.'
      );
      console.error(error);
    } finally {
      this.exporting.set(false);
    }
  }
}
