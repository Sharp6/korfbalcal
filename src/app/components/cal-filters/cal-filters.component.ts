import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { CalFilters } from '../../models/cal-filters.model';
import { TeamOption } from '../../models/game.model';

@Component({
  selector: 'app-cal-filters',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatCheckboxModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatInputModule,
    MatButtonModule
  ],
  templateUrl: './cal-filters.component.html',
  styleUrl: './cal-filters.component.css'
})
export class CalFiltersComponent implements OnChanges {
  /** Afgeleid uit de opgehaalde wedstrijden; kan dus wijzigen per periode. */
  @Input({ required: true }) teams: TeamOption[] = [];
  @Input({ required: true }) filters!: CalFilters;
  @Output() filtersChange = new EventEmitter<CalFilters>();

  /** Uitgevinkte ploegen. Leeg = alles zichtbaar. */
  readonly deselectedTeams = new FormControl<string[]>([], { nonNullable: true });
  readonly onlyHomeGames = new FormControl(false);
  readonly startDate = new FormControl<Date | null>(null);
  readonly endDate = new FormControl<Date | null>(null);

  readonly filterForm = new FormGroup({
    deselectedTeams: this.deselectedTeams,
    onlyHomeGames: this.onlyHomeGames,
    startDate: this.startDate,
    endDate: this.endDate
  });

  constructor() {
    this.filterForm.valueChanges.subscribe(values => {
      this.filtersChange.emit({
        deselectedTeams: values.deselectedTeams ?? [],
        onlyHomeGames: values.onlyHomeGames ?? false,
        startDate: values.startDate ?? this.filters.startDate,
        endDate: values.endDate ?? this.filters.endDate
      });
    });
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['filters'] && this.filters) {
      // emitEvent: false, anders stuurt dit de wijziging weer naar de ouder terug.
      this.filterForm.patchValue({
        deselectedTeams: this.filters.deselectedTeams,
        onlyHomeGames: this.filters.onlyHomeGames,
        startDate: this.filters.startDate,
        endDate: this.filters.endDate
      }, { emitEvent: false });
    }
  }

  isTeamSelected(teamId: string): boolean {
    return !this.deselectedTeams.value.includes(teamId);
  }

  toggleTeam(teamId: string, checked: boolean) {
    const next = new Set(this.deselectedTeams.value);
    if (checked) {
      next.delete(teamId);
    } else {
      next.add(teamId);
    }
    this.deselectedTeams.setValue([...next]);
  }

  selectAllTeams() {
    this.deselectedTeams.setValue([]);
  }

  deselectAllTeams() {
    this.deselectedTeams.setValue(this.teams.map(team => team.id));
  }

  setNextDaysRange(days: number) {
    const start = new Date();
    const end = new Date(start);
    end.setDate(end.getDate() + days);
    this.startDate.setValue(start);
    this.endDate.setValue(end);
  }
}
