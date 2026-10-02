import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { Game, OTHER_TEAM_ID } from '../../models/game.model';

@Component({
  selector: 'app-cal-table',
  standalone: true,
  imports: [CommonModule, MatTableModule, MatIconModule, MatCheckboxModule],
  templateUrl: './cal-table.component.html',
  styleUrl: './cal-table.component.css'
})
export class CalTableComponent {
  @Input({ required: true }) games: Game[] = [];
  @Input() displayedColumns: string[] = ['title', 'team', 'isHomeGame', 'date', 'time'];
  @Input() deselectedIds: ReadonlySet<string> = new Set();
  @Output() selectionChange = new EventEmitter<{ game: Game; selected: boolean }>();

  readonly otherTeamId = OTHER_TEAM_ID;

  isSelected(game: Game): boolean {
    return !this.deselectedIds.has(game.id);
  }

  toggleSelection(game: Game, checked: boolean) {
    this.selectionChange.emit({ game, selected: checked });
  }
}
