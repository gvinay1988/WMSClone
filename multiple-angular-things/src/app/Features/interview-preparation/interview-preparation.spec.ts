import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { InterviewPreparation } from './interview-preparation';
import { InterviewPreparationService } from '../../services/MasterDataService/interview-preparation.service';

describe('InterviewPreparation', () => {
  let component: InterviewPreparation;
  let fixture: ComponentFixture<InterviewPreparation>;
  let service: jasmine.SpyObj<InterviewPreparationService>;

  beforeEach(async () => {
    service = jasmine.createSpyObj<InterviewPreparationService>(
      'InterviewPreparationService',
      ['fetchData', 'saveTopic', 'saveEntry', 'deleteEntry'],
    );
    service.fetchData.and.returnValue(of({
      statusCode: 200,
      statusMsg: 'Loaded',
      topicsByTechnology: { Angular: [], Java: [], Python: [] },
      entries: [],
    }));
    service.saveTopic.and.returnValue(of({ statusCode: 201, statusMsg: 'Topic saved' }));
    service.saveEntry.and.returnValue(of({
      statusCode: 201,
      statusMsg: 'Study log saved',
      entry: {
        id: 1,
        technology: 'Python',
        topic: 'Data Structures',
        day: 'Monday',
        date: '2026-12-03',
        notes: 'Reviewed lists and tuples.',
      },
    }));
    service.deleteEntry.and.returnValue(of({ statusCode: 200, statusMsg: 'Deleted' }));

    await TestBed.configureTestingModule({
      imports: [InterviewPreparation],
      providers: [
        { provide: InterviewPreparationService, useValue: service },
        {
          provide: ToastrService,
          useValue: {
            error: jasmine.createSpy('error'),
            success: jasmine.createSpy('success'),
            warning: jasmine.createSpy('warning'),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(InterviewPreparation);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('saves topics separately for each technology', () => {
    component.topicForm.controls.technology.setValue('Java');
    component.topicForm.controls.topicName.setValue('Collections');

    component.saveTopic();

    expect(component.topicsByTechnology.Java).toEqual(['Collections']);
    expect(component.topicsByTechnology.Angular).toEqual([]);
    expect(service.saveTopic).toHaveBeenCalledWith({
      technology: 'Java',
      topicName: 'Collections',
    });
    expect(component.topicForm.controls.topicName.value).toBe('');
  });

  it('saves and edits a study log without creating a duplicate row', () => {
    component.topicForm.controls.technology.setValue('Python');
    component.topicForm.controls.topicName.setValue('Data Structures');
    component.saveTopic();

    component.studyForm.controls.technology.setValue('Python');
    component.studyForm.controls.topic.setValue('Data Structures');
    component.studyForm.controls.day.setValue('Monday');
    component.studyForm.controls.date.setValue('2026-12-03');
    component.studyForm.controls.notes.setValue('Reviewed lists and tuples.');
    component.saveEntry();

    const savedEntry = component.entries[0];
    expect(savedEntry.date).toBe('2026-12-03');
    component.editEntry(savedEntry);
    component.studyForm.controls.notes.setValue('Practiced lists, tuples, and sets.');
    service.saveEntry.and.returnValue(of({
      statusCode: 200,
      statusMsg: 'Study log updated',
      entry: { ...savedEntry, notes: 'Practiced lists, tuples, and sets.' },
    }));
    component.saveEntry();

    expect(component.entries).toEqual([
      {
        id: savedEntry.id,
        technology: 'Python',
        topic: 'Data Structures',
        day: 'Monday',
        date: '2026-12-03',
        notes: 'Practiced lists, tuples, and sets.',
      },
    ]);
    expect(service.saveEntry).toHaveBeenCalledWith({
      id: savedEntry.id,
      technology: 'Python',
      topic: 'Data Structures',
      day: 'Monday',
      date: '2026-12-03',
      notes: 'Practiced lists, tuples, and sets.',
    });
  });

  it('filters study logs by the selected technology', () => {
    component.entries = [
      {
        id: 1, technology: 'Angular', topic: 'Components', day: 'Monday',
        date: '2026-12-01', notes: 'Inputs',
      },
      {
        id: 2, technology: 'Java', topic: 'Collections', day: 'Tuesday',
        date: '2026-12-02', notes: 'Lists',
      },
    ];
    component.technologyFilter.setValue('Java');

    expect(component.filteredEntries.map(entry => entry.topic)).toEqual(['Collections']);
  });
});
