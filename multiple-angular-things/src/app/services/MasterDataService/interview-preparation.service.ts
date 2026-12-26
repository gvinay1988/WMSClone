import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpReq } from '../../Entities/app.entity';
import { HttpService } from '../../Features/Auth/http-service';

export type InterviewTechnology = 'Angular' | 'Java' | 'Python';
export type InterviewWeekday =
  | 'Sunday'
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday';

export type StudyEntry = {
  id: number;
  technology: InterviewTechnology;
  topic: string;
  day: InterviewWeekday;
  date: string;
  notes: string;
};

export type TopicPayload = {
  technology: InterviewTechnology;
  topicName: string;
};

export type StudyEntryPayload = Omit<StudyEntry, 'id'> & { id?: number };

export type InterviewPreparationResponse = {
  statusCode: number;
  statusMsg: string;
  topicsByTechnology?: Record<InterviewTechnology, string[]>;
  entries?: StudyEntry[];
  entry?: StudyEntry;
};

@Injectable({ providedIn: 'root' })
export class InterviewPreparationService {
  constructor(private readonly httpService: HttpService) {}

  fetchData(): Observable<InterviewPreparationResponse> {
    return this.send('interviewPreparation/services/fetchData', {});
  }

  saveTopic(payload: TopicPayload): Observable<InterviewPreparationResponse> {
    return this.send('interviewPreparation/services/saveTopic', payload);
  }

  saveEntry(payload: StudyEntryPayload): Observable<InterviewPreparationResponse> {
    return this.send('interviewPreparation/services/saveStudyEntry', payload);
  }

  deleteEntry(id: number): Observable<InterviewPreparationResponse> {
    return this.send('interviewPreparation/services/deleteStudyEntry', { id });
  }

  private send(url: string, body: object): Observable<InterviewPreparationResponse> {
    const request = new HttpReq();
    request.type = 'POST';
    request.url = url;
    request.showLoader = true;
    request.contentType = 'applicationJSON';
    request.body = body;
    return this.httpService.restCall(request) as Observable<InterviewPreparationResponse>;
  }
}
