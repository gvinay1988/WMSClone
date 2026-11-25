import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { HttpReq } from '../../Entities/app.entity';
import { environment } from '../../Environment/environment';
import { HttpService } from './http-service';

describe('HttpService', () => {
  let service: HttpService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(HttpService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should send PUT requests', () => {
    const request = new HttpReq();
    request.type = 'PUT';
    request.url = 'customerMaster/services/customerMaster/CUST001';
    request.body = { customerName: 'Updated Customer' };

    service.restCall(request).subscribe((response) => {
      expect(response).toEqual({ success: true });
    });

    const httpRequest = httpTestingController.expectOne(
      environment.apiUrl + request.url
    );
    expect(httpRequest.request.method).toBe('PUT');
    expect(httpRequest.request.body).toEqual(request.body);
    httpRequest.flush({ success: true });
  });

  it('should send DELETE requests', () => {
    const request = new HttpReq();
    request.type = 'DELETE';
    request.url = 'customerMaster/services/customerMaster/CUST001';

    service.restCall(request).subscribe(response => {
      expect(response).toEqual({ success: true });
    });

    const httpRequest = httpTestingController.expectOne(
      environment.apiUrl + request.url
    );
    expect(httpRequest.request.method).toBe('DELETE');
    httpRequest.flush({ success: true });
  });
});
