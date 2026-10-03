import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { Game, OTHER_TEAM_ID } from '../../models/game.model';

@Component({
  selector: 'app-cal-table',
  standalone: true,
  imports: [DatePipe, MatTableModule, MatIconModule, MatCheckboxModule],
  templateUrl: './cal-table.component.html',
  styleUrl: './cal-table.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CalTableComponent {
  readonly games = input.required<Game[]>();
  readonly displayedColumns = input<string[]>(['title', 'team', 'isHomeGame', 'date', 'time']);
  readonly deselectedIds = input<ReadonlySet<string>>(new Set<string>());
  readonly selectionChange = output<{ game: Game; selected: boolean }>();

  readonly otherTeamId = OTHER_TEAM_ID;

  isSelected(game: Game): boolean {
    return !this.deselectedIds().has(game.id);
  }

  toggleSelection(game: Game, checked: boolean) {
    this.selectionChange.emit({ game, selected: checked });
  }
}
