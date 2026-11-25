import { Injectable } from '@angular/core';
import { HttpReq } from '../../Entities/app.entity';
import { HttpService } from '../../Features/Auth/http-service';

export interface ProcessPermission {
  moduleKey: string;
  moduleName: string;
  view: boolean;
  create: boolean;
  update: boolean;
  delete: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class ProcessPermissionService {
  constructor(private readonly httpService: HttpService) {}

  fetchRolePermissions(roleName: string) {
    return this.request('/processPermission/services/fetchRolePermissions', { roleName });
  }

  saveRolePermissions(roleName: string, permissions: ProcessPermission[]) {
    return this.request('/processPermission/services/saveRolePermissions', {
      roleName,
      permissions,
    });
  }

  private request(url: string, body: object) {
    const request = new HttpReq();
    request.type = 'POST';
    request.url = url;
    request.showLoader = true;
    request.contentType = 'applicationJSON';
    request.body = body;
    return this.httpService.restCall(request);
  }
}
