import { Component, OnInit } from '@angular/core';
import { ApiService } from 'src/app/home/api.service';
import { AttendanceApiService } from '../attendance-api.service';
import { MatDialog } from '@angular/material/dialog';
import { CoffotpopupComponent } from '../../time-office-appr/ot-compoff/coffpopup/coffpopup.component';
import { MessageService } from 'primeng/api';
import { LoaderserviceService } from 'src/app/loaderservice.service';
import { environment } from 'src/environments/environment.prod';
import { Location } from '@angular/common';

@Component({
  selector: 'app-trainee-coff',
  templateUrl: './trainee-coff.component.html',
  styleUrls: ['./trainee-coff.component.css']
})
export class TraineeCoffComponent implements OnInit {
  data: any;
  lines: any;
  all: any;
  userDetails: any;
  genId:string | null = sessionStorage.getItem('gen_id');
  name: string = '';
  department: string = '';
  plantCode: any = sessionStorage.getItem('plantcode');
  paginationRowsPerPage: any[] = environment?.paginationRowsPerPage;
  aplnSlno: string | null =  sessionStorage.getItem('user_name');
  isMergeDateSelected: boolean = false;
  requiredHours: number = 0;
  isHalfSelected: boolean = false;
  reservedCoffData: any[] = [];
  sumOfSelectedDatesHour: number = 0;
  selectedRowData: any[] = [];
  requiredCoffHours: any = null;

  constructor(
    private apiService: ApiService,
    private attendanceApiService: AttendanceApiService,
    private matdailog: MatDialog,
    private messageService: MessageService,
    public loader: LoaderserviceService,
    private location: Location
  ) {}

  ngOnInit() {
    /** logged in trainee information */
    const details = sessionStorage.getItem('all');
    if (details != null) {
      this.all = JSON.parse(details);
      this.userDetails = `${this.all.fullname} | ${this.all.gen_id} | ${this.all.apprentice_type}`;
    }
    /** get reserved hours */
    this.getReservedHours();
    /** get required coff hours */
    this.getRequiredCoffHours();
  }

  /** convert string to number */
  toNumber(string: string | number) {
    return Number(string);
  }

  /**
   * get reserved coff hours for trainee to apply COFF
   * @memberof TraineeCoffComponent
   */
  getReservedHours(page?: string | number | null, limit?: string | number | null) {
    if (!this.aplnSlno) {
      return;
    }
    this.attendanceApiService.getTraineeCoff(this.aplnSlno, page, limit).subscribe({
      next: (response: any) => {
        if (response.status == 'success' || response.status) {
          this.reservedCoffData = (response.data || []).map((data: any) => {
            return { ...data, selected: false, isDisabled: null };
          });

          if ((response.data || []).length == 0) {
            this.messageService.add({
              severity: 'warn',
              summary: `No reserved COFF hours found for: ${this.aplnSlno}`
            });
          }
        } else {
          this.messageService.add({
            severity: 'warn',
            summary: response.message
          });
        }
      },
      error: (error: any) => {
        console.error('GET RESERVED COFF FOR TRAINEE API ERROR:', error);
        this.messageService.add({
          severity: 'error',
          summary: error?.error?.message || error?.message
        });
      }
    });
  }

  /**
   * get required coff by plant
   * @memberof TraineeCoffComponent
   */
  getRequiredCoffHours() {
    if (!this.plantCode) {
      return;
    }
    this.apiService.getRequiredCoffHoursByPlant(this.plantCode).subscribe({
      next: (response: any) => {
        if (response.status == 'success') {
          this.requiredCoffHours = response.data;
          this.requiredHours = response.data?.fullDayHours ?? 0;

          if (Array.isArray(response.data) && response.data.length == 0) {
            this.messageService.add({
              severity: 'warn',
              summary: `No required coff record found for plant: ${this.plantCode}`
            });
          }
        } else {
          this.messageService.add({
            severity: 'warn',
            summary: response.message
          });
        }
      },
      error: (error: any) => {
        console.error('GET REQUIRED COFF HOUR API ERROR:', error);
        this.messageService.add({
          severity: 'error',
          summary: error?.error?.message || error?.message
        });
      }
    });
  }

  /**
   * open modal for absent days record
   * pass the selected data to popup component
   * @property {*} selectedRowData -- has selected row data, single or multiple
   * @property {*} sumOfSelectedDatesHour -- sum of selected row data
   * @property {*} requiredHours -- has required hours to apply coff
   * @memberof TraineeCoffComponent
   */
  openAbsentDaysDialogModal() {
    /** find should need to insert new row */
    const isNewRowInsert =
      this.requiredHours >= this.sumOfSelectedDatesHour ? false : true;
    /** calculate new row hours */
    const newRowHours = this.sumOfSelectedDatesHour - this.requiredHours;
    /** find last selected date row data */
    const lastSelectedDate: any =
      this.selectedRowData[this.selectedRowData.length - 1];
    console.log('last selected date', lastSelectedDate);
    /** construct new data row insert data */
    const newRowData = {
      plantCode: this.plantCode,
      aplnSlno: this.aplnSlno,
      hours: newRowHours,
      workedDate: lastSelectedDate.workedDate,
      flag: 'RFC',
      appliedBy: this.genId,
      reason: 'COFF BALANCE ROW INSERTED BY SYSTEM TRAINEE',
      validFrom: lastSelectedDate.validFrom,
      validTo: lastSelectedDate.validTo,
      payrollEndDate: lastSelectedDate.payrollEndDate,
      isRaisedByTrainee: true,
      type: lastSelectedDate.ot_type,
      isNightShift: false
    };
    /** construct popup modal data input */
    const data = {
      aplnSlno: this.aplnSlno,
      requiredHours: this.requiredHours,
      isHalfDay: this.isHalfSelected,
      selectedReservedCoffDates: this.selectedRowData,
      genId: this.genId,
      coffFlag: 'COFF',
      isInsertNewRow: isNewRowInsert,
      appliedBy: this.genId,
      isTraineeModule:true,
      isHalfDayCoff:this.isHalfSelected,
      newRowInsertData: isNewRowInsert ? newRowData : null
    };

    this.matdailog
      .open(CoffotpopupComponent, { data: data })
      .afterClosed()
      .subscribe((data: any) => {
        this.getReservedHours();
        this.sumOfSelectedDatesHour = 0;
        this.selectedRowData = [];

        console.log('coff absent pop up closed', data);
      });
  }

  navBack() {
    this.location.back();
  }

  /**
   * filters selected rows and sum the selected rows hours if matched the required hours disable other rows
   * if user deselects the row if required hour not met other rows are enabled to select
   * @param {*} event
   * @param {*} selectedRow
   * @property {*} selectedRowData -- has selected row data, single or multiple
   * @property {*} sumOfSelectedDatesHour -- sum of selected row data
   * @memberof TraineeCoffComponent
   */
  singleRowSelect(event: any, selectedRow: any) {
    console.log('required hours', this.requiredHours);

    /** reset variables */
    this.sumOfSelectedDatesHour = 0;
    this.selectedRowData = [];

    /** filter only selected coff rows */
    const selectedDates = this.reservedCoffData.filter(
      (coffData: any) => coffData.selected == true
    );
    /** filtered rows hours */
    this.sumOfSelectedDatesHour = selectedDates.reduce(
      (accumulator: any, currentValue: any) => {
        return accumulator + currentValue.hours;
      },
      0
    );

    this.selectedRowData = selectedDates;

    console.log('sum of selected hours:', this.sumOfSelectedDatesHour);
    console.log('selectedRowData', this.selectedRowData);

    /** check if selected data meet the required coff hours */
    if (this.sumOfSelectedDatesHour >= this.requiredHours) {
      this.reservedCoffData.map((coffData: any) => {
        if (!coffData.selected) {
          coffData.isDisabled = true;
        }
        return coffData;
      });
    } else {
      this.reservedCoffData.map((coffData: any) => {
        if (!coffData.selected) {
          coffData.isDisabled = false;
        }
        return coffData;
      });
    }
  }

  /**
   * opens @property {*} openAbsentDaysDialogModal
   * set the selected row selected prop to true, reset sum of hours and set sum of hour = selected row hours
   * @param {*} selectedRow
   * @property {*} selectedRowData
   * @property {*} sumOfSelectedDatesHour
   * @memberof TraineeCoffComponent
   */
  singleCoffApply(selectedRow: any) {
    /** reset @property {any[]} selectedRowData */
    this.selectedRowData = [];
    selectedRow.selected = true;
    this.sumOfSelectedDatesHour = 0;
    console.log('half day', this.isHalfSelected)
    this.selectedRowData = this.reservedCoffData.filter((coffData: any) => coffData.selected === true);
    this.sumOfSelectedDatesHour = selectedRow.hours;
    this.openAbsentDaysDialogModal();
  }

  /**
   * change the required hours based on the @property {*} isHalfSelected
   * update the value of @property {*} requiredHours
   * @memberof TraineeCoffComponent
   */
  halfOrFullDayCheck() {
    this.isHalfSelected
      ? (this.requiredHours = this.requiredCoffHours?.halfdayHours || 4)
      : (this.requiredHours = this.requiredCoffHours?.fullDayHours || 8);
  }

  /**
   * is row need to be disabled or not
   * @param {*} row
   * @return {*} {boolean}
   * @memberof TraineeCoffComponent
   */
  isRowCheckBoxDisabled(row: any): boolean {
    if (row.isDisabled) {
      return true;
    } else {
      return !this.isMergeDateSelected;
    }
  }

  /**
   * boolean state of apply button enable/disable
   * @return {*}
   * @memberof TraineeCoffComponent
   */
  isApplyBtnDisabled(): boolean {
    if (this.sumOfSelectedDatesHour >= this.requiredHours) {
      return false;
    } else {
      return true;
    }
  }

  toString(number: any) {
    return String(number);
  }
}
