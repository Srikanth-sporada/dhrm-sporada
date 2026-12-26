import { Component, Inject, OnInit } from "@angular/core";
import {
  MatDialog,
  MAT_DIALOG_DATA,
  MatDialogRef,
  MatDialogModule,
} from "@angular/material/dialog";
import { ApiService } from "src/app/home/api.service";
import { AttendanceApiService } from "src/app/home/rml-user/time-office/attendance-api.service";
import { ToastComponent } from "src/app/new-contractor-mod/toast/toast.component";
import { MessageService } from "primeng/api";
import { LoaderserviceService } from "src/app/loaderservice.service";

@Component({
  selector: "app-coffpopup",
  templateUrl: "./coffpopup.component.html",
  styleUrls: ["./coffpopup.component.css"],
})
export class CoffotpopupComponent implements OnInit {
  absentData: any = [];
  selectAll: any = false;
  sum: any = 0;
  loading: any = true;
  gen_id: any = sessionStorage.getItem("gen_id");
  user: any = sessionStorage.getItem("user");
  plant: any = sessionStorage.getItem("plantcode");
  applyshow: boolean = false;
  agreed: boolean = false;
  managerHeaderText:string  = '';
  constructor(
    private dailogRef: MatDialogRef<CoffotpopupComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private apiService: ApiService,
    private attendanceApiService: AttendanceApiService,
    private dialog: MatDialog,
    private messageService: MessageService,
    public loader:LoaderserviceService,
  ) {}
  ngOnInit() {
     console.log(this.data)
     this.managerHeaderText = `Apply Comp-Off For: ${this.data.genId}`
    // console.log(this.user)
    // console.log(this.data.apprentice_type ==="OPERATOR" && this.user ==="ars")

    this.showbutton();
    /** get absent days */
    this.getAbsentDays();
  }
  
  getAbsentDays(){
    if (this.data.apprentice_type === "OPERATOR" && this.user === "ars") {
      this.apiService.getAbsentDays_Optr(this.data.emp_id || this.data.aplnSlno).subscribe({
        next: (response: any) => {
          this.loading = true;
          if (response.status == "failed") {
            this.messageService.add({
              severity: "warn",
              summary: response.message,
            });
            // alert(response.message)
          } else {
            this.absentData = response.data.map((element: any) => {
              return { ...element, selected: false };
            });
            this.loading = false;
            console.log(this.absentData);
          }
        },
        error: (error) => {
          console.log(error);
          this.loading = false;
          this.messageService.add({
            severity: "error",
            summary: error.message,
          });
        },
      });
    } else {
      this.apiService.getAbsentDays(this.data.emp_id || this.data.aplnSlno, this.data.isHalfDay).subscribe({
        next: (response: any) => {
          this.loading = true;
          if (response.status == "failed") {
            // alert(response.message)
            this.messageService.add({severity: "warn",summary: response.message,});
            this.loading = false;
          } else {
            if(response.data.length == 0){
              this.messageService.add({severity:'warn',summary:`${this.data.isHalfDay ? 'Half Day' : 'Full day'} absent days not found`})
            }else{
              this.absentData = response.data.map((element: any) => {return { ...element, selected: false, isDisabled:null }});
              console.log(this.absentData);
              this.loading = false;
            }
          }
        },
        error: (error) => {
          console.log('GET ABSENT DAYS API ERROR:',error);
          this.messageService.add({
            severity: "error",
            summary: error.message,
          });
          this.loading = false;
        },
      });
    }
  }

  checkItems(element: any) {
    let count = 0;
    for (let element of this.absentData) {
      if (element.selected == true) {
        count++;
      }
    }
    if (count == this.absentData.length) {
      this.selectAll = true;
    }
    if (count < this.absentData.length) {
      this.selectAll = false;
    }
    let selectedItems = this.absentData.filter((element: any) => {
      return element.selected;
    });
    this.sum = selectedItems.reduce((acc: any, element: any) => {
      console.log("acc+element.hrs_req", acc + element.hrs_req);

      return acc + element.hrs_req;
    }, 0);
  }
  
  /**
   * enable or disable non selected absent days row
   * based on the event property
   * @param {*} event
   * @param {*} data
   * @memberof CoffotpopupComponent
   */
  onAbsentDaySelect(event:any, data:any){
    console.log(event,data);

   this.absentData.map((data:any) => {
    if(!data.selected){
      data.isDisabled = event.checked;
    }
    return data;
   });

  };
  
  /** check wether any one absent data is selected */
  isApproveDisabled(){
    if(this.absentData.length == 0 ){
      return true;
    }else{
      return this.absentData.some((data:any) => data.selected == true)
    }
  }
  
  /**
   *
   * @property {*} data
   * @memberof CoffotpopupComponent
   */
  applyCoffForTrainee(){
    /** based on component @property {any} data call API */
    if(this.data.isTraineeModule){
      this.requestCoffTrainee();
    }else{
      this.applyCoffByManager();
    }
  }

  /**
   * API call function for manager COFF application for trainee
   * @memberof CoffotpopupComponent
   */
  applyCoffByManager(){
    const selectedCoffData = this.absentData.filter((data:any) => data.selected == true);
    const apiData = {...this.data, coffData: selectedCoffData[0]};
    console.log('COFF APPLY API DATA', apiData);
    this.loading = true;

    this.apiService.applyCoffByManager(apiData).subscribe({
      next: (response:any) => {
        if(response.status == 'success'){
          this.messageService.add({severity:'info',summary:response.message});
          this.loading = false;
          this.dailogRef.close();
        }else{
          this.messageService.add({severity:'error',summary:response.message});
          this.loading = false;
          this.dailogRef.close();
        }
      },
      error: (error:any) => {
        console.log('APPLY COFF MANAGER API ERROR:',error);
        this.messageService.add({severity:'error', summary:error.error.message});
        this.loading = false;
        this.dailogRef.close();
      }
    })
  }

  /**
   * API call function for trainee COFF request
   * @memberof CoffotpopupComponent
   */
  requestCoffTrainee(){
    const selectedCoffData = this.absentData.filter((data:any) => data.selected == true);
    const apiData = {...this.data, coffData: selectedCoffData[0]};
    console.log('COFF APPLY API DATA', apiData);
    this.loading = true;
    const data = {
      requestId: this.data.selectedReservedCoffDates[0].requestId,
      apln_slno: this.data.aplnSlno,
      worked_date: this.data.selectedReservedCoffDates[0].workedDate,
      coff_date: selectedCoffData[0].absent_days,
      isHalfDayCoff:this.data.isHalfDayCoff
    }
    console.log(data)
    this.attendanceApiService.raiseCoffRequest(data).subscribe({
      next: (response:any) => {
        if(response.status == 'success' || response.status){
          this.messageService.add({severity:'info',summary:response.message});
          this.loading = false;
          this.dailogRef.close();
        }else{
          this.messageService.add({severity:'error',summary:response.message});
          this.loading = false;
          this.dailogRef.close();
        }
      },
      error: (error:any) => {
        console.log('RAISE TRAINEE COFF API ERROR:',error);
        this.messageService.add({severity:'error', summary:error.error?.message || error.message});
        this.loading = false;
        this.dailogRef.close();
      }
    })
  }

  handelSelectAll() {
    if (this.selectAll) {
      this.absentData = this.absentData.map((element: any) => {
        return { ...element, selected: true };
      });
    } else {
      this.absentData = this.absentData.map((element: any) => {
        return { ...element, selected: false };
      });
    }
  }

  approve() {
    let selectedItems = this.absentData.filter((element: any) => {
      return element.selected;
    });
    if (selectedItems.length == 0) {
      // alert("Please select atleast one item");
      this.messageService.add({
        severity: "warn",
        summary: "Please select atleast one item.",
      });
      return;
    }
    let data = {
      data: selectedItems,
      apln_slno: this.data.emp_id,
      gen_id: this.data.gen_id,
      sup_id: sessionStorage.getItem("user_name"),
    };
    this.loading = true;
    this.apiService.approveCoff(data).subscribe(
      (response: any) => {
        if (response.status == "success") {
          // alert(response.message);
          this.messageService.add({
            severity: "info",
            summary: response.message,
          });
          this.dailogRef.close();
        } else {
          // alert(response.message);
          this.messageService.add({
            severity: "warn",
            summary: response.message,
          });
          this.dailogRef.close();
        }
        this.loading = false;
      },
      (error) => {
        console.log(error);
        this.messageService.add({ severity: "error", summary: error.message });
      },
    );
  }

  // -----------operator Coff

  showbutton() {
    if (this.data.apprentice_type === "OPERATOR" && this.user === "ars") {
      this.applyshow = true;
    } else {
      this.applyshow = false;
    }
  }

  openAlertDialog(message: string, icon: string): void {
    this.dialog.open(ToastComponent, {
      data: {
        icon: icon,
        message: message,
      },
    });
  }

  apply_Operator_Coff() {
    let selectedItems = this.absentData.filter((element: any) => {
      return element.selected;
    });
    if (selectedItems.length == 0) {
      this.openAlertDialog("Please select atleast one item", "error");
      // alert("Please select atleast one item")
      return;
    }
    if (this.agreed == false) {
      this.openAlertDialog("Select Electronic Form Consent", "error");
      // alert("Please select atleast one item")
      return;
    }
    let data = {
      data: selectedItems,
      plant: this.plant,
      apln_slno: this.data.emp_id,
      gen_id: this.data.gen_id,
      // sup_id:sessionStorage.getItem('user_name')
    };
    this.loading = true;

    console.log(data);

    this.apiService.applyCoffByOptr(data).subscribe(
      (res: any) => {
        this.openAlertDialog(res, "check");
        this.dailogRef.close();
      },
      (error: any) => {
        if (error.status === 400) {
          this.openAlertDialog(`${error.error}`, "error");
          this.dailogRef.close();
        } else {
          this.openAlertDialog("Error in connection", "error");
          this.dailogRef.close();
        }
      },
    );
  }

  /**
   * close modal
   */
  close() {
    this.dailogRef.close();
  }

}
