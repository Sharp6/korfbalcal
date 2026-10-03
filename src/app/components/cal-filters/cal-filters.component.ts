import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { CalFilters } from '../../models/cal-filters.model';
import { TeamOption } from '../../models/game.model';

/**
 * Stuurloos: de ouder houdt de filters vast, dit component leest ze en meldt
 * wijzigingen. Daardoor is er geen formuliergroep, geen `valueChanges`-abonnement
 * en geen `ngOnChanges` met `patchValue({ emitEvent: false })` meer nodig om de
 * lus ouder -> kind -> ouder te breken.
 */
@Component({
  selector: 'app-cal-filters',
  standalone: true,
  imports: [
    FormsModule,
    MatFormFieldModule,
    MatCheckboxModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatInputModule,
    MatButtonModule
  ],
  templateUrl: './cal-filters.component.html',
  styleUrl: './cal-filters.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CalFiltersComponent {
  /** Afgeleid uit de opgehaalde wedstrijden; kan dus wijzigen per periode. */
  readonly teams = input.required<TeamOption[]>();
  readonly filters = input.required<CalFilters>();
  readonly filtersChange = output<CalFilters>();

  isTeamSelected(teamId: string): boolean {
    return !this.filters().deselectedTeams.includes(teamId);
  }

  toggleTeam(teamId: string, checked: boolean) {
    const next = new Set(this.filters().deselectedTeams);
    if (checked) {
      next.delete(teamId);
    } else {
      next.add(teamId);
    }
    this.patch({ deselectedTeams: [...next] });
  }

  selectAllTeams() {
    this.patch({ deselectedTeams: [] });
  }

  deselectAllTeams() {
    this.patch({ deselectedTeams: this.teams().map(team => team.id) });
  }

  setOnlyHomeGames(onlyHomeGames: boolean) {
    this.patch({ onlyHomeGames });
  }

  setStartDate(startDate: Date | null) {
    if (startDate) {
      this.patch({ startDate });
    }
  }

  setEndDate(endDate: Date | null) {
    if (endDate) {
      this.patch({ endDate });
    }
  }

  setNextDaysRange(days: number) {
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + days);
    this.patch({ startDate, endDate });
  }

  private patch(change: Partial<CalFilters>) {
    this.filtersChange.emit({ ...this.filters(), ...change });
  }
}
