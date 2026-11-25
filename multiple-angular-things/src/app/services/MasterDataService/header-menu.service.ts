import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpReq } from '../../Entities/app.entity';
import { HttpService } from '../../Features/Auth/http-service';

export interface HeaderMenuRecord {
  id: number;
  menuName: string;
  route: string | null;
  iconClass: string | null;
  parentId: number | null;
  menuOrder: number;
  placement: string;
  action: string | null;
}

export interface HeaderMenuResponse {
  statusCode: number;
  statusMsg: string;
  menuList: HeaderMenuRecord[];
}

@Injectable({
  providedIn: 'root',
})
export class HeaderMenuService {
  constructor(private readonly httpService: HttpService) {}

  fetchHeaderMenu(): Observable<HeaderMenuResponse> {
    const request = new HttpReq();
    request.type = 'POST';
    request.url = '/headerMenu/services/fetchHeaderMenu';
    request.showLoader = false;
    request.contentType = 'applicationJSON';
    request.body = {};
    return this.httpService.restCall(request);
  }
}
