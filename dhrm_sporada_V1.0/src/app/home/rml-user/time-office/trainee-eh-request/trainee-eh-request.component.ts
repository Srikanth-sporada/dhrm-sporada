import { Component, OnInit,ChangeDetectionStrategy,ChangeDetectorRef,ViewChildren,QueryList,ElementRef} from '@angular/core';
import { ApiService } from "src/app/home/api.service";
import * as XLSX from "xlsx-js-style";
import { MessageService } from "primeng/api";
import { LoaderserviceService } from "src/app/loaderservice.service";
import moment from "moment";
import { environment } from "src/environments/environment.prod";
import { Utility } from "src/app/utils/utils";
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmationComponent } from 'src/app/confirmation/confirmation.component';
import { AttendanceApiService } from '../attendance-api.service';

@Component({
  selector: 'app-trainee-eh-request',
  templateUrl: './trainee-eh-request.component.html',
  styleUrls: ['./trainee-eh-request.component.css']
})
export class TraineeEhRequestComponent implements OnInit {

   data: any = [];
   filterDate: any = "";
   fromDate:Date = moment().subtract(120,'days').toDate();
   toDate:Date = moment().toDate();
   toMaxDate:Date = moment().toDate();
   bulkSelectReservationFlag:boolean = false;
   userEnteredGenID: any;
   loading: any = false;
   max_hrs: any;
   all: any;
   userDetails: any;
   excessHourData: any;
   selectAll:boolean=  false;
   reservationFlags:any = [{lable:'COFF',flag:'RFC'},{lable:'OT',flag:'RFO'}]
   bulkApproveData:any = [];
   coffLimits:any = [];
   setActualEH:boolean =  environment?.setActualEH;
   startCount:number = 0; // init page number
   paginationRowLimit:number = environment?.paginationRowLimit;
   paginationRowsPerPage:any[] = environment?.paginationRowsPerPage;
   endCount:number = Number(this.paginationRowsPerPage[0])// init end count
   successDataCount:number = 0;
   failedDataCount:number = 0;
   plantCode:any = sessionStorage.getItem("plantcode");
   aplnSlno:any = sessionStorage.getItem("apln_slno");
   isApiCalled:boolean = false;
   /** primeng data table ref */
   @ViewChildren('rowRef') rows!: QueryList<ElementRef>;
 
   constructor(
     private apiService: ApiService,
     private attendanceApiService:AttendanceApiService,
     private messageService: MessageService,
     public loader: LoaderserviceService,
     public utlis:Utility,
     private modalService:NgbModal,
     private cd:ChangeDetectorRef,
   ) {}
 
   ngOnInit() {
     /** logged in user data */
     let details = sessionStorage.getItem("all");
     if (details != null) {
       this.all = JSON.parse(details);
       this.userDetails = `${this.all.fullname} | ${this.all.gen_id} | ${this.all.apprentice_type}`;
     }
      /** get allowed OT hours */
     this.getAllowedOtHours();
     /** get EH data */
     this.getData();
     console.log('curent page number',this.startCount)
    
   }
 
   logPageEvent(event:any){
     console.clear();
     console.log('PAGINATION',event);
      const page = event.first / event.rows + 1; // current page (1-based)
      const limit = event.rows;
      this.startCount = event.first;
      this.endCount = page * limit;
      console.log('start count',this.startCount);
      console.log('end count:', this.endCount);
      console.log('PAGE:',page);
      console.log('LIMIT:',limit);
   }
   /**
    * get Allowed OT hours
    * @property {*} max_hrs allowed ot hours day
    */
   getAllowedOtHours(){
      this.apiService.getAllowedOtHours().subscribe({
       next: (response: any) => {
         if (response.status == "success") {
           console.log('ALLOWED OT HRS:', response.data);
           this.max_hrs = response.data.day;
         } else {
           this.messageService.add({
             severity: "warn",
             summary: response.message,
           });
         }
       },
       error: (error) => {
         console.error('GET ALLOWED OT HOURS API ERROR',error);
         this.messageService.add({ severity: "error", summary: error.message });
       }
      });
   }
 
  
  
   /**
    * get EH data
    * @property {*} data mapped with approverHr & reason
    */
   getData(page?:string|number , limit?:string|number) {
     const data = {
      fromDate:moment(this.fromDate).format('YYYY-MM-DD'),
      toDate: moment(this.toDate).format('YYYY-MM-DD'),
      aplnSlno: sessionStorage.getItem('apln_slno'),
      page:null,
      limit:null
     }
     this.attendanceApiService.getExcessHourForTrainee(data).subscribe({
       next: (response: any) => {
           console.log('EH DATA:',response.data);
           /** map with approvedHr, reason, selected props */
           response.data[0].map((element: any) => {
             return { ...element, requestedHour: null, reason: "", flag:null };
           });
           this.data = this.cleanCircularReferences(response?.data[0]) // cleaning circular references
           /** excess hour data copy for filters */
           this.excessHourData = this.data;
           console.log('MAPPED EH DATA:',this.data);
           /** change detection */
            this.cd.detectChanges();
       },
       error: (error) => {
         console.error('ERROR:',error);
         this.messageService.add({ severity: "error", summary: error?.error.message });
       }
     });
   }
 
   /**
    * get Max hours for show message
    * @property {*} max_hrs
    * @param type  EH data
    *  */ 
   getMaxHours(type: any) {
     if (type === "W" || type === "N" || type === "F") {
       return 12; // 12 default value
     } else if (type === "R") {
       return this.max_hrs;
     } else {
       return this.max_hrs;
     }
   }
 
   /** 
    * request eh
    * @property {boolean} loading
    * @var data request data
    * @param item trainee EH data
    */
   raiseRequest(item: any) {
     this.loading = true;
 
     let data = {
       plantCode: this.plantCode,
       aplnSlno: this.aplnSlno,
       workedDate: item.att_date,
       actualHour:item.expect_othr,
       requestedHour: item.requestedHour,
       reservationFlag:item.flag,
       status: 'PENDING',
       reportingTo:item.reportingTo,
       requestReason: item.reason,
       shift_id: item.shift,
       type: item.type,
       currentPayrollEndDate:item.currentPayrollEndDate,
     };
 
     console.log('APPROVE DATA:',data);
     console.log('approved data raw', item)
    /** Eh request API */
    this.attendanceApiService.reserveExcessHour(data).subscribe({
      next: (response:any) => {
        if(response.status == 'success'){
          this.messageService.add({severity:'info',summary:response.message});
          this.loading = false;
          this.getData();
        }else{
          this.messageService.add({severity:'warn',summary:response.message});
          this.loading = false;
        }
      },
      error: (error:any) => {
        console.error('REQUEST API ERROR', error.error.message);
        this.loading = false;
        this.messageService.add({severity:'error',summary:error.error.message})
      }
    })
   }
 
   /** 
    * Export Excell sheet EH data
    * @var sheetsData
    * @var sheetNames
    * @var wb
    * @var headerStyles
    * @var ws
    */
   exportexcel() {
     this.apiService.getExcessHours_Report().subscribe((response: any) => {
       if (response.status == "failed") {
         // alert(response.message);
         this.messageService.add({severity:'warn', summary:response?.message});
       } else {
         let sheetsData = response.data;
         let sheetNames = [
           "Trainee OT Summary",
           "Trainee OT Details",
           "Operator OT Summary",
           "Operator OT Details",
         ];
 
         let wb = XLSX.utils.book_new();
 
         // Define header style
         const headerStyle = {
           font: { bold: true, color: { rgb: "000000" } }, // Black text
           fill: { fgColor: { rgb: "FFFF00" } }, // Yellow background
           alignment: { horizontal: "center", vertical: "center" },
           border: {
             top: { style: "thin", color: { rgb: "000000" } },
             bottom: { style: "thin", color: { rgb: "000000" } },
             left: { style: "thin", color: { rgb: "000000" } },
             right: { style: "thin", color: { rgb: "000000" } },
           },
         };
 
         sheetsData.forEach((data: any[], index: number) => {
           if (data.length > 0) {
             // Remove "apln_slno" from data
             let cleanedData = data.map(({ apln_slno, ...rest }) => rest);
 
             // Get headers and format them
             let headers = Object.keys(cleanedData[0]).map((header) =>
               header.replace(/_/g, " ")
             );
 
             // Convert cleaned data to worksheet (start from A2, since headers will go in A1)
             let ws = XLSX.utils.json_to_sheet(data);
 
             // Add formatted headers at the top
             XLSX.utils.sheet_add_aoa(ws, [headers], { origin: "A1" });
 
             // Apply styles to header row
             headers.forEach((header, colIndex) => {
               const cellAddress = XLSX.utils.encode_cell({ r: 0, c: colIndex }); // Row 0 (A1, B1, etc.)
               if (!ws[cellAddress]) ws[cellAddress] = {}; // Ensure cell exists
               ws[cellAddress].v = header; // Set formatted header text
               ws[cellAddress].s = headerStyle; // Apply styling
             });
 
             // Append worksheet to workbook
             XLSX.utils.book_append_sheet(wb, ws, sheetNames[index]);
           }
         });
 
         // Write file and trigger download
         XLSX.writeFile(wb, "Excess_Hours_Report.xlsx");
         this.messageService.add({
           severity: "info",
           summary: "Data Exported!",
         });
       }
     });
   }

   /** convert to number to string */
   toNumber(string:string|number){
     return Number(string);
   }
 
     /** remove circular references */
   cleanCircularReferences(data: any[]): any[] {
   const seen = new WeakSet();
   const serialized = JSON.stringify(data, (key, value) => {
     if (typeof value === 'object' && value !== null) {
       if (seen.has(value)) {
         return; // Strips out the circular reference property entirely
       }
       seen.add(value);
     }
     return value;
   });
   return JSON.parse(serialized);
   }
}
