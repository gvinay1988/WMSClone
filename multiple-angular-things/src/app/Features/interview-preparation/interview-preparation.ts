import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TableModule } from 'primeng/table';
import { NgSelectModule } from '@ng-select/ng-select';
import { ToastrService } from 'ngx-toastr';
import {
  InterviewPreparationResponse,
  InterviewTechnology,
  InterviewWeekday,
  InterviewPreparationService,
  StudyEntry,
} from '../../services/MasterDataService/interview-preparation.service';

@Component({
  selector: 'app-interview-preparation',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NgSelectModule, TableModule, ButtonModule, ConfirmDialogModule],
  providers: [ConfirmationService],
  templateUrl: './interview-preparation.html',
  styleUrl: './interview-preparation.scss',
})
export class InterviewPreparation implements OnInit {
  readonly technologies: InterviewTechnology[] = ['Angular', 'Java', 'Python'];
  readonly rowOptions = [5, 10, 25, 50];
  readonly weekdays: InterviewWeekday[] = [
    'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
  ];

  readonly topicForm = new FormGroup({
    technology: new FormControl<InterviewTechnology>('Angular', { nonNullable: true }),
    topicName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(120)],
    }),
  });
  readonly studyForm = new FormGroup({
    technology: new FormControl<InterviewTechnology>('Angular', { nonNullable: true }),
    topic: new FormControl<string | null>(null, Validators.required),
    day: new FormControl<InterviewWeekday | null>(null, Validators.required),
    date: new FormControl('', { nonNullable: true, validators: Validators.required }),
    notes: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(2000)],
    }),
  });
  readonly technologyFilter = new FormControl<InterviewTechnology>('Angular', { nonNullable: true });
  readonly searchText = new FormControl('', { nonNullable: true });
  readonly rows = new FormControl(10, { nonNullable: true });

  topicsByTechnology: Record<InterviewTechnology, string[]> = {
    Angular: [],
    Java: [],
    Python: [],
  };
  entries: StudyEntry[] = [];
  editingEntryId: number | null = null;

  constructor(
    @Inject(PLATFORM_ID) private readonly platformId: object,
    private readonly confirmationService: ConfirmationService,
    private readonly toastr: ToastrService,
    private readonly interviewPreparationService: InterviewPreparationService,
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  get availableTopics(): string[] {
    return this.topicsByTechnology[this.studyForm.controls.technology.value];
  }

  get technologyTopics(): string[] {
    return this.topicsByTechnology[this.topicForm.controls.technology.value];
  }

  get filteredEntries(): StudyEntry[] {
    const search = this.searchText.value.trim().toLowerCase();
    return this.entries.filter(entry =>
      entry.technology === this.technologyFilter.value
      && (!search || [entry.topic, entry.day, entry.notes]
        .some(value => value.toLowerCase().includes(search)))
    );
  }

  saveTopic(): void {
    this.topicForm.markAllAsTouched();
    if (this.topicForm.invalid) {
      return;
    }

    const formData = this.topicForm.getRawValue();
    const payload = { ...formData, topicName: formData.topicName.trim() };
    const { technology, topicName: topic } = payload;
    if (!topic) {
      this.toastr.warning('Enter a topic name.', 'Validation');
      return;
    }

    const currentTopics = this.topicsByTechnology[technology];
    if (currentTopics.some(item => item.toLowerCase() === topic.toLowerCase())) {
      this.toastr.warning(`"${topic}" is already saved for ${technology}.`, 'Duplicate topic');
      return;
    }

    this.interviewPreparationService.saveTopic(payload).subscribe({
      next: response => {
        if (![200, 201].includes(response.statusCode)) {
          this.toastr.error(response.statusMsg || 'Could not save topic.', 'Error');
          return;
        }
        this.topicsByTechnology = {
          ...this.topicsByTechnology,
          [technology]: [...currentTopics, topic],
        };
        this.clearTopic();
        this.toastr.success(response.statusMsg, 'Success');
      },
      error: error => this.toastr.error(
        error?.error?.statusMsg || error?.error?.detail || 'Could not save topic.',
        'Error',
      ),
    });
  }

  saveEntry(): void {
    this.studyForm.markAllAsTouched();
    const { technology, topic, day, date, notes } = this.studyForm.getRawValue();
    if (this.studyForm.invalid || !topic || !day || !date || !notes.trim()) {
      this.toastr.warning('Select a topic and day, enter a date and study notes.', 'Validation');
      return;
    }

    const wasEditing = this.editingEntryId !== null;
    const payload = {
      ...(this.editingEntryId === null ? {} : { id: this.editingEntryId }),
      technology,
      topic: topic.trim(),
      day,
      date,
      notes: notes.trim(),
    };
    this.interviewPreparationService.saveEntry(payload).subscribe({
      next: response => {
        if (![200, 201].includes(response.statusCode) || !response.entry) {
          this.toastr.error(response.statusMsg || 'Could not save study log.', 'Error');
          return;
        }
        const entry = response.entry;
        this.entries = wasEditing
          ? this.entries.map(item => item.id === entry.id ? entry : item)
          : [...this.entries, entry];
        this.technologyFilter.setValue(entry.technology);
        this.clearEntry();
        this.toastr.success(response.statusMsg, 'Success');
      },
      error: error => this.toastr.error(
        error?.error?.statusMsg || error?.error?.detail || 'Could not save study log.',
        'Error',
      ),
    });
  }

  editEntry(entry: StudyEntry): void {
    this.editingEntryId = entry.id;
    this.studyForm.patchValue({
      technology: entry.technology,
      topic: entry.topic,
      day: entry.day,
      date: entry.date,
      notes: entry.notes,
    });
  }

  confirmDelete(entry: StudyEntry): void {
    this.confirmationService.confirm({
      header: 'Delete Study Log',
      message: `Delete the ${entry.day} study log for "${entry.topic}"?`,
      acceptLabel: 'Yes',
      rejectLabel: 'No',
      acceptButtonStyleClass: 'btn btn-sm interview-confirm-yes',
      rejectButtonStyleClass: 'btn btn-sm interview-confirm-no',
      accept: () => this.deleteEntry(entry),
    });
  }

  onEntryTechnologyChange(): void {
    this.studyForm.controls.topic.reset();
  }

  clearTopic(): void {
    this.topicForm.reset({
      technology: this.topicForm.controls.technology.value,
      topicName: '',
    });
  }

  clearEntry(): void {
    this.studyForm.reset({
      technology: this.technologyFilter.value,
      topic: null,
      day: null,
      date: '',
      notes: '',
    });
    this.editingEntryId = null;
  }

  private deleteEntry(entry: StudyEntry): void {
    this.interviewPreparationService.deleteEntry(entry.id).subscribe({
      next: response => {
        if (response.statusCode !== 200) {
          this.toastr.error(response.statusMsg || 'Could not delete study log.', 'Error');
          return;
        }
        this.entries = this.entries.filter(item => item.id !== entry.id);
        if (this.editingEntryId === entry.id) {
          this.clearEntry();
        }
        this.toastr.success(response.statusMsg, 'Success');
      },
      error: error => this.toastr.error(
        error?.error?.statusMsg || error?.error?.detail || 'Could not delete study log.',
        'Error',
      ),
    });
  }

  private loadData(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.interviewPreparationService.fetchData().subscribe({
      next: (response: InterviewPreparationResponse) => {
        if (response.statusCode !== 200 || !response.topicsByTechnology || !response.entries) {
          this.toastr.error(response.statusMsg || 'Could not load interview preparation data.', 'Error');
          return;
        }
        this.topicsByTechnology = response.topicsByTechnology;
        this.entries = response.entries;
      },
      error: error => this.toastr.error(
        error?.error?.statusMsg || error?.error?.detail || 'Could not load interview preparation data.',
        'Error',
      ),
    });
  }
}
