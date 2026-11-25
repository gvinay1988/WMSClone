
import { FormArray, FormBuilder, FormGroup } from '@angular/forms';
import { CommonmoduleimportModule } from '../../../commonSharedService/commonmoduleimport/commonmoduleimport-module';
import { CustomerMasterService } from '../../../services/MasterDataService/customer-master-service';
import { Component, ChangeDetectorRef } from '@angular/core';
import { ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TabsModule } from 'primeng/tabs';



@Component({
  selector: 'app-customer-master',
  standalone: true,
 imports: [CommonmoduleimportModule, ButtonModule, ConfirmDialogModule, TabsModule],
  providers: [ConfirmationService],
  templateUrl: './customer-master.html',
  styleUrl: './customer-master.scss',
})
export class CustomerMaster {
  customerForm!: FormGroup;
  customerList:any
  editingCustomerId: string | null = null;
  addressRows = 5;
  customerRows = 10;
  customerSearchText = '';

constructor(
  private formbuilder: FormBuilder,
  private customerService: CustomerMasterService,
  private cdr: ChangeDetectorRef
) {}

  ngOnInit() {
    this.createCustomerForm();
    this.fetchAllCustomers();
  }
 createCustomerForm() {
  this.customerForm = this.formbuilder.group({
    customerId: [''],
    customerName: [''],
    customerIdName: [''],
    customerType: [''],
    addresses: this.formbuilder.array([
      this.addAddress()
    ]),
  });
}
  addAddress() {
   return this.formbuilder.group({
      city: [''],
      town: [''],
      district: [''],
      state: [''],
      postalCode: [''],
      landmark: [''],
      nearbyAddress: [''],
    })
  }
 addCustomerAddress() {
   this.addressesArray.push(this.addAddress());
  }

  get addressesArray() {
    return this.customerForm.get('addresses') as FormArray;
  }
  confirmDelete(customer:any) {
    const customerId = customer.customerID || customer.customerId;
    if (customerId) {
      this.customerService.deleteCustomer(customerId).subscribe(
        (response) => {

          console.log('Customer deleted successfully:', response);
          this.fetchAllCustomers();
        },
        (error) => {
          console.error('Error deleting customer:', error);
        }
      );
    }
  }
clearForm() {
  this.customerForm.reset();
  this.editingCustomerId = null;
  this.addressesArray.clear();
  this.addressesArray.push(this.addAddress());
}
  saveCustomer() {
    if (this.customerForm.valid) {
      const customerData = this.customerForm.value;
      console.log('Customer Data:', customerData);
    } else {
      console.log('Form is invalid');
    }
    const customerId = this.editingCustomerId;
    const isUpdating = customerId !== null;
    const saveRequest = customerId !== null
      ? this.customerService.updateCustomerMaster(customerId, this.customerForm.value)
      : this.customerService.saveCustomerMaster(this.customerForm.value);

    saveRequest.subscribe(
      (response) => {
        if (isUpdating) {
          console.log('Customer updated successfully:', response);
          this.fetchAllCustomers();
          this.clearForm();
        } else {
          console.log('Customer saved successfully:', response);
        }
      },
      (error) => {
        console.error('Error saving customer:', error);
      }
    );
    
  }
fetchAllCustomers() {
  this.customerService.findAllCustomer().subscribe(
    (response) => {
      if (response.statusCode === 200 && response.customers) {
        this.customerList = response.customers
        console.log('Fetched customers:', this.customerList);
      }
    },
    (error) => {
      console.error('Error fetching customers:', error);
    }
  );
}


edit(customer:any) {
  console.log(customer)
  this.editingCustomerId = customer.customerID;
  this.customerForm.patchValue({
    customerId: customer.customerID,
    customerName: customer.customerName,
    customerIdName: customer.customerIDName,
    customerType: customer.customerType,
  });
  const addressesArrayList = this.customerForm.get('addresses') as FormArray;
  addressesArrayList.clear();
  if (customer.addresses && customer.addresses.length > 0) {
    customer.addresses.forEach((address: any) => {
      addressesArrayList.push(this.formbuilder.group({
        city: address.city,
        town: address.town,
        district: address.district,
        state: address.state,
        postalCode: address.postalCode,
        landmark: address.landmark,
        nearbyAddress: address.nearbyAddress,
      }));
    })
  }
}
}