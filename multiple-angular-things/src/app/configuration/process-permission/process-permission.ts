import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ProcessPermission as ProcessPermissionRecord,
  ProcessPermissionService,
} from '../../services/MasterDataService/process-permission.service';
import { ParameterService } from '../../services/MasterDataService/parameter-service';

const MASTER_SCREENS: Pick<ProcessPermissionRecord, 'moduleKey' | 'moduleName'>[] = [
  { moduleKey: 'supplier', moduleName: 'Supplier Master' },
  { moduleKey: 'customer', moduleName: 'Customer Master' },
  { moduleKey: 'state', moduleName: 'State Master' },
  { moduleKey: 'stateTax', moduleName: 'State Tax' },
  { moduleKey: 'product', moduleName: 'Product Master' },
  { moduleKey: 'warehouse', moduleName: 'Warehouse Master' },
  { moduleKey: 'organization', moduleName: 'Organization Master' },
  { moduleKey: 'vehicle', moduleName: 'Vehicle Master' },
  { moduleKey: 'transporter', moduleName: 'Transporter Master' },
  { moduleKey: 'productBySupplier', moduleName: 'Product by Supplier' },
  { moduleKey: 'productCategoryGroup', moduleName: 'Product Category Group' },
  { moduleKey: 'vehicleByTransporter', moduleName: 'Vehicle by Transporter' },
];

type PermissionAction = 'view' | 'create' | 'update' | 'delete';

@Component({
  selector: 'app-process-permission',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './process-permission.html',
  styleUrl: './process-permission.scss',
})
export class ProcessPermission implements OnInit {
  readonly actions: PermissionAction[] = ['view', 'create', 'update', 'delete'];
  roles: string[] = [];
  selectedRole = '';
  permissions: ProcessPermissionRecord[] = [];
  loadingRoles = false;
  loadingPermissions = false;
  saving = false;
  statusMessage = '';
  statusIsError = false;
  private permissionLoadId = 0;

  constructor(
    private readonly permissionService: ProcessPermissionService,
    private readonly parameterService: ParameterService,
  ) {}

  ngOnInit(): void {
    this.loadRoles();
  }

  loadRoles(): void {
    this.loadingRoles = true;
    this.parameterService.findAllRoleList().subscribe({
      next: response => {
        this.roles = Array.isArray(response?.roleParameterData)
          ? response.roleParameterData
          : [];
        this.selectedRole = '';
        this.permissions = [];
        this.loadingRoles = false;
      },
      error: error => {
        this.loadingRoles = false;
        this.showError(error, 'Could not load roles.');
      },
    });
  }

  onRoleChange(): void {
    this.loadPermissions();
  }

  onPermissionChange(
    permission: ProcessPermissionRecord,
    action: PermissionAction,
    checked: boolean,
  ): void {
    permission[action] = checked;
    if (action !== 'view' && checked) {
      permission.view = true;
    } else if (action === 'view' && !checked) {
      permission.create = false;
      permission.update = false;
      permission.delete = false;
    }
  }

  loadPermissions(): void {
    const loadId = ++this.permissionLoadId;
    if (!this.selectedRole) {
      this.permissions = [];
      this.loadingPermissions = false;
      return;
    }

    const roleName = this.selectedRole;
    this.permissions = [];
    this.loadingPermissions = true;
    this.statusMessage = '';
    this.statusIsError = false;
    this.permissionService.fetchRolePermissions(roleName).subscribe({
      next: response => {
        if (loadId !== this.permissionLoadId) {
          return;
        }
        if (response?.statusCode !== 200 || !Array.isArray(response.permissions)) {
          this.showError(null, response?.statusMsg || 'Could not load permissions.');
          this.loadingPermissions = false;
          return;
        }

        const byScreen = new Map<string, ProcessPermissionRecord>(
          response.permissions.map((permission: ProcessPermissionRecord) => [
            permission.moduleKey,
            permission,
          ])
        );
        this.permissions = MASTER_SCREENS.map(screen => ({
          ...screen,
          view: byScreen.get(screen.moduleKey)?.view === true,
          create: byScreen.get(screen.moduleKey)?.create === true,
          update: byScreen.get(screen.moduleKey)?.update === true,
          delete: byScreen.get(screen.moduleKey)?.delete === true,
        }));
        this.loadingPermissions = false;
      },
      error: error => {
        if (loadId !== this.permissionLoadId) {
          return;
        }
        this.permissions = [];
        this.loadingPermissions = false;
        this.showError(error, 'Could not load permissions.');
      },
    });
  }

  save(): void {
    if (!this.selectedRole || this.permissions.length !== MASTER_SCREENS.length) {
      return;
    }

    this.saving = true;
    this.statusMessage = '';
    this.permissionService
      .saveRolePermissions(this.selectedRole, this.permissions)
      .subscribe({
        next: response => {
          this.saving = false;
          this.statusIsError = response?.statusCode !== 200;
          this.statusMessage = response?.statusMsg || (
            this.statusIsError
              ? 'Could not save permissions.'
              : 'Permissions saved successfully.'
          );
        },
        error: error => {
          this.saving = false;
          this.showError(error, 'Could not save permissions.');
        },
      });
  }

  private showError(error: any, fallback: string): void {
    this.statusIsError = true;
    this.statusMessage = error?.error?.statusMsg
      || error?.error?.detail
      || error?.message
      || fallback;
  }
}
