import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpReq } from '../../Entities/app.entity';
import { HttpService } from '../../Features/Auth/http-service';
import { TransporterRecord, TransporterResponse } from './transporter-master.service';

@Injectable({
  providedIn: 'root',
})
export class VehicleByTransporter {
  /* Add all save update and delete methods */
 

   constructor(private readonly httpService: HttpService) {}
   saveTransporter(transporter: Partial<VehicleByTransporter>): Observable<TransporterResponse> {
     return this.httpService.restCall(this.request('transporterMaster/services/saveorUpdateTransporterMaster', transporter)) as Observable<TransporterResponse>;
   }
   findAllTransporters(): Observable<TransporterResponse> {
     return this.httpService.restCall(this.request('transporterMaster/services/fetchAllTransporters', {})) as Observable<TransporterResponse>;
   }
   deleteTransporter(id: string): Observable<TransporterResponse> {
     return this.httpService.restCall(this.request('transporterMaster/services/deleteTransporterMaster', { id })) as Observable<TransporterResponse>;
   }
   private request(url: string, body: object): HttpReq {
     const request = new HttpReq(); request.type = 'POST'; request.url = url; request.showLoader = true;
     request.contentType = 'applicationJSON'; request.body = body; return request;
   }
 }
 