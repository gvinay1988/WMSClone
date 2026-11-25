import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { CommonmoduleimportModule } from '../../../commonSharedService/commonmoduleimport/commonmoduleimport-module';
import {
  TransporterMasterService,
  TransporterRecord,
} from '../../../services/MasterDataService/transporter-master.service';
import {
  VehicleMasterService,
  VehicleRecord,
} from '../../../services/MasterDataService/vehicle-master.service';

@Component({
  selector: 'app-vehicle-by-transporter',
  standalone: true,
  imports: [CommonmoduleimportModule],
  templateUrl: './vehicle-by-transporter.html',
  styleUrl: './vehicle-by-transporter.scss',
})
export class VehicleByTransporter implements OnInit {
  transporterForm!: FormGroup;
  transportersList: TransporterRecord[] = [];
  vehicleList: VehicleRecord[] = [];
  loadingTransporters = false;
  loadingVehicles = false;
  rows = 5;

  constructor(
    private readonly fb: FormBuilder,
    private readonly transporterService: TransporterMasterService,
     private readonly vehicleByTransporter: VehicleByTransporter,
    private readonly vehicleMasterService: VehicleMasterService,
    private readonly toastr: ToastrService,
    private readonly cdr: ChangeDetectorRef,
  ) {
   
  }

  ngOnInit(): void {
    this.createTransporterForm();
    this.fetchTransporters();
    this.fetchVehicles();
  }
  createTransporterForm(): void {
    this.transporterForm = this.fb.group({
      transporterId: [null, Validators.required],
      transporterCode: [{ value: '', disabled: true }],
      transporterName: [{ value: '', disabled: true }],
    });
  }

  fetchTransporters(): void {
    this.transporterService.findAllTransporters().subscribe({
      next: response => {
        if (response.statusCode === 200) {
          this.transportersList = response.transporterList ?? [];
          this.cdr.detectChanges();
        } else {
          this.transportersList = [];
          this.toastr.error(response.statusMsg || 'Failed to load transporters.', 'Error');
        }
      },
      error: error => {
        this.transportersList = [];
        this.toastr.error('Failed to load transporters.', 'Error');
      },
    });
  }

 fetchVehicles(): void {
  this.vehicleMasterService.findAllVehicles().subscribe({
    next: response => {
      if (response.statusCode === 200) {
        //here vehicle list on page load automatically get false 
        this.vehicleList = (response.vehicleList ?? []).map(vehicle => ({
          ...vehicle,
          selected: false
        }));
         console.log("Fetched vehicles:", this.vehicleList);
      } else {
        this.vehicleList = [];
        this.toastr.error(response.statusMsg || 'Failed to load vehicles.', 'Error');
      }
    },
    error: error => {
      this.vehicleList = [];
      this.toastr.error('Failed to load vehicles.', 'Error');
    },
  });
 
}
saving = false;
  onTransporterChange(): void {
    const transporterId = this.transporterForm.get('transporterId')?.value;
    const transporter = this.transportersList.find(item => item.id === transporterId);
    this.transporterForm.patchValue({
      transporterCode: transporter?.transporterCode ?? '',
      transporterName: transporter?.transporterName ?? '',
    });
  }

onSave(): void {

  if (this.transporterForm.invalid) {
    this.transporterForm.markAllAsTouched();
    this.toastr.warning('Please select a transporter.', 'Warning');
    return;
  }
  const selectedTransporterId = this.transporterForm.get('transporterId')?.value;
  const transporter = this.transportersList.find(
    item => item.id === selectedTransporterId
  );
  const selectedVehicles = this.vehicleList
    .filter(vehicle => vehicle.selected)
    .map(vehicle => ({
      vehicleCode: vehicle.vehicleCode,
      vehicleName: vehicle.vehicleName
    }));

  if (selectedVehicles.length === 0) {
    this.toastr.warning('Please select at least one vehicle.', 'Warning');
    return;
  }

  const payload = {
    transporterId: selectedTransporterId,
    transporterCode: transporter?.transporterCode,
    transporterName: transporter?.transporterName,
    vehicleList: selectedVehicles
  };

this.transporterService.saveTransporter(payload).subscribe({
  next: response => {
    if (response.statusCode === 200) {
      this.toastr.success('Vehicles mapped successfully.', 'Success');
    } else {
      this.toastr.error(response.statusMsg, 'Error');
    }
    this.saving = false;
  },
  error: error => {
    this.saving = false;
    this.toastr.error('Failed to map vehicles.', 'Error');
  }
});
}
}