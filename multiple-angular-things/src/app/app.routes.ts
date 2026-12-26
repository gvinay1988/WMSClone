import { Routes } from '@angular/router';
import { Layout } from './Core/layout/layout/layout';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [

  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },

  {
    path: 'login',
    loadChildren: () =>
      import('./Features/Auth/auth.routes')
        .then(m => m.routes)
  },

  {
    path: 'server-error',
    loadComponent: () =>
      import('../Common/serverrpage/serverrpage')
        .then(m => m.Serverrpage)
  },

  {
    path: '',
    component: Layout,
    canActivate: [authGuard],
    children: [

      {
        path: 'dashboard',
        loadChildren: () =>
          import('./Features/dashboard/dashboard.routes')
            .then(m => m.routes)
      },

      {
        path: 'interview-preparation',
        loadComponent: () =>
          import('./Features/interview-preparation/interview-preparation')
            .then(m => m.InterviewPreparation)
      },

      {
        path: 'master',
        children: [

          {
            path: 'supplier',
            loadComponent: () =>
              import('./Features/Master/supplier-master/supplier-master')
                .then(m => m.SupplierMaster)
          },
          {
            path: 'customer',
            loadComponent: () =>
              import('./Features/Master/customer-master/customer-master')
                .then(m => m.CustomerMaster)
          },
          {
            path: 'productMaster',
            loadComponent: () =>
              import('./Features/Master/product-master/product-master')
                .then(m => m.ProductMaster)
          },
          {
            path: 'vehicle',
            loadComponent: () =>
              import('./Features/Master/vehicle-master/vehicle-master')
                .then(m => m.VehicleMaster)
          },
          {
            path: 'transporter',
            loadComponent: () =>
              import('./Features/Master/transporter/transporter')
                .then(m => m.Transporter)
          },
          {
            path: 'productBySupplier',
            loadComponent: () =>
              import('./Features/Master/product-by-supplier/product-by-supplier')
                .then(m => m.ProductBySupplier)
          },
          {
            path: 'productCategoryGroup',
            loadComponent: () =>
              import('./Features/Master/product-category-group/product-category-group')
                .then(m => m.ProductCategoryGroup)
          },
          {
            path: 'statemaster',
            loadComponent: () =>
              import('./Features/Master/state-master/state-master')
                .then(m => m.StateMaster)
          },
          {
            path: 'warehouse',
            loadComponent: () =>
              import('./Features/Master/warehouse-master/warehouse-master')
                .then(m => m.WarehouseMaster)
          },
          {
            path: 'organization',
            loadComponent: () =>
              import('./Features/Master/organization-master/organization-master')
                .then(m => m.OrganizationMaster)
          },
           {
            path: 'vehicleByTransporter',
            loadComponent: () =>
              import('./Features/Master/vehicle-by-transporter/vehicle-by-transporter')
                .then(m => m.VehicleByTransporter)
          },
          {
            path: 'stateTax',
            loadComponent: () =>
              import('./Features/Master/state-tax/state-tax')
                .then(m => m.StateTax)
          }

        ]
      },
        {
        path: 'configuration',
        children: [

          {
            path: 'parameter',
            loadComponent: () =>
              import('./configuration/parameter/parameter')
                .then(m => m.Parameter)
          },
          {
            path: 'userConfiguration',
            loadComponent: () =>
              import('./configuration/user-configuration/user-configuration')
                .then(m => m.UserConfiguration)
          },
          {
            path: 'processPermission',
            loadComponent: () =>
              import('./configuration/process-permission/process-permission')
                .then(m => m.ProcessPermission)
          }
        ]
      }

    ]
  },

  {
    path: '**',
    redirectTo: '/server-error'
  }

];