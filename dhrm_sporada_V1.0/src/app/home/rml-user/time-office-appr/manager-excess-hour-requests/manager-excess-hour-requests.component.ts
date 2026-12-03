import { Component, OnInit, ChangeDetectionStrategy,ChangeDetectorRef,ViewChildren,QueryList,ElementRef} from "@angular/core";
import { ApiService } from "src/app/home/api.service";
import * as XLSX from "xlsx-js-style";
import { MessageService } from "primeng/api";
import { LoaderserviceService } from "src/app/loaderservice.service";
import moment, { months } from "moment";
import { environment } from "src/environments/environment.prod";
import { Utility } from "src/app/utils/utils";
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ConfirmationComponent } from 'src/app/confirmation/confirmation.component';

@Component({
  selector: 'app-manager-excess-hour-requests',
  templateUrl: './manager-excess-hour-requests.component.html',
  styleUrls: ['./manager-excess-hour-requests.component.css']
})
export class ManagerExcessHourRequestsComponent implements OnInit {

 data: any = [];
   filterDate: any = "";
   fromDate:Date = moment().subtract(120,'days').toDate();
   toDate:Date = moment().toDate();
   toMaxDate:Date = moment().toDate();
   lines: any;
   selectedLine: any = "All";
   bulkSelectReservationFlag:boolean = false;
   coffExpiry:number = 1;
   userEnteredGenID: any;
   loading: any = false;
   max_hrs: any;
   all: any;
   userDetails: any;
   excessHourData: any;
   selectAll:boolean=  false;
   reservationFlags:any = [{lable:'All', flag:null},{lable:'COFF',flag:'RFC'},{lable:'OT',flag:'RFO'}]
   selectedType:string|null = null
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
   userName:any = sessionStorage.getItem("user_name");
   isApiCalled:boolean = false;
   /** primeng data table ref */
   @ViewChildren('rowRef') rows!: QueryList<ElementRef>;
 
   constructor(
     private apiService: ApiService,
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
       this.userDetails =
         this.all.Emp_Name.toUpperCase() +
         `(${this.all.User_Name})` +
         "-" +
         this.all.dept_name +
         "-" +
         this.all.plant_name;
         /** set logged in user line */
         this.selectedLine = String(this.all.line_code);
         console.log('LINE',this.selectedLine)
     }
      /** get allowed OT hours */
     this.getAllowedOtHours();
     /** get lines by dept */
     this.getLineByDepartment();
     /** get EH data */
     this.getData();
     this.getWorkedDateLimits()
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
 
      this.clear();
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
    * coff limits for valid from and to calculations
    * @memberof ExcesshrApproveComponent
    */
   getWorkedDateLimits(){
     this.apiService.getCoffLimits(this.all.plant_code).subscribe({
       next: (response:any) => {
         if(response.status == 'success'){
           if(response.data.length == 0){
             this.messageService.add({severity:'warn',summary:`COFF limits not found for: ${this.plantCode}`})
           }else{
             this.coffLimits = response.data[0];
           }
         }else{
           this.messageService.add({severity:'error', summary:response?.message || 'Oops! something went wrong'})
         }
       },
       error:(error:any) => {
         console.log('GET COFF LIMIT API ERROR:',error);
         this.messageService.add({severity:'error',summary:error.error.message})
       }
     })
   }
   /**
    * get line by department
    * @property {*} lines 
    */
   getLineByDepartment(){
     this.apiService.getlineBydept().subscribe(
       (response: any) => {
         this.lines = response;
         this.lines.unshift({ Line_Name: "All" });
         console.log(response);
       },
       (error) => {
         console.error('ERROR:',error);
         this.messageService.add({ severity: "error", summary: error.message });
       }
     );
   }
   /**
    * get EH data
    * @property {*} data mapped with approverHr & reason
    */
   getData(page?:string|number , limit?:string|number) {
    const data = {
      empId:this.all.empl_slno,
      flag: this.selectedType
    }
     this.apiService.getTraineeExcessHoursRequests(data).subscribe({
       next: (response: any) => {
           console.log('EHR DATA:',response.data);
           /** map with approvedHr, reason, selected props */
           response.data.map((element: any) => {
             return [{...element, rejectReason:null, selected:false }];
           });
           this.data = this.cleanCircularReferences(response.data) // cleaning circular references
           /** excess hour data copy for filters */
           this.excessHourData = this.data;
           console.log('MAPPED EHR DATA:',this.data);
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
    * approve EH 
    * @property {boolean} loading
    * @var data approve data
    * @param item trainee EH data
    */
   approve(item: any) {
     this.loading = true;
 
     let data = {
       plant: this.plantCode,
       emp_id: item.cemp_id,
       date: item.att_date,
       hours: item.approvedHr,
       flag:item.flag,
       approved_by: this.userName,
       reason: item.reason,
       shift_id: item.shift,
       type: item.type,
       // new props
       currentPayrollEndDate:moment(item.lastBillDate).add(1,'month').format('YYYY-MM-DD'),
       //validFrom: item.currentPayrollDate,
       //validTo: moment(item.lastBillDate).add(this.coffExpiry,'month').format('YYYY-MM-DD'),
       validFrom: moment(item.att_date).subtract(this.coffLimits.startLimit,'day').format('YYYY-MM-DD'),
       validTo: moment(item.att_date).add(this.coffLimits.endLimit,'day').format('YYYY-MM-DD'),
       isTrainee:false,
     };
 
     console.log('APPROVE DATA:',data);
     /** EH approval API */
     this.apiService.approveExcessHr([data]).subscribe({
       next: (response: any) => {
         if(response?.status == 'completed'){
           this.findBulkApprovedFailedData(response?.results || []);
           this.findBulkApprovedSuccessData(response?.results || []);
            /** this opens and sets apicall button state false */
           this.openBulkStatusModal(response?.results || []);
           this.loading = false;
           this.isApiCalled = false;
         }else{
           this.isApiCalled = false;
           this.messageService.add({severity:'error',summary:'Oops! Something went wrong.'});
           this.loading = false;
         }
       },
       error: (error) => {
         console.error('ERROR:',error);
         this.messageService.add({ severity: "error", summary: error?.error?.message });
         this.loading = false;
         this.isApiCalled = false;
       }
     });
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
 
   /**
    * filter excess hours by gen id
    * @var filteredEhData
    * @property {*} data actual EH data
    * @property {*} excessHourData copy data
    *  */
 
   filterExcessHourByGenID() {
     this.userEnteredGenID = this.userEnteredGenID.trim();
     const filteredEhData = this.excessHourData.filter((trainee: any) => trainee.genId.includes(this.userEnteredGenID));
     console.log('GEN ID FILTER DATA:',filteredEhData)
     if (filteredEhData.length) {
       this.data = filteredEhData;
     } else {
       this.data = this.excessHourData;
     }
   }
 
   /** 
    * clear selected filter and selected data
    * set all filter date to default
    * user deselects bull the autofiled values
    */
   clear(){
      this.filterDate = '';
      this.selectedLine = 'All';
      this.userEnteredGenID = '';
      this.bulkApproveData = [];
      this.data.forEach((ehData:any) => {
       ehData.selected = false;
       ehData.reason = '';
       ehData.approvedHr = null;
       ehData.flag = null;
      });
      this.selectAll = false;
   }
 
   /** 
    * select all based on filter to bulk approve EH
    * here data is filter using ng pipe filtered data in @property {*} data
    * @property {boolean} selectAll check box ng modal
    * @param isSelectAll -- handle if @property {boolean} selectAll is selected based on this prop map filtered data
    */
   handelSelectAll(isSelectAll?:boolean) {
     /** actual hours here checked expect_othr is > ot per day limit
     */
    console.log('BULK SELECTED:',this.selectAll);
   /** filtered EH data based on the use applied filters @var filteredEHData */
    let filteredEHData:any = [];
   /** slice array based on the rendered table row for bulk select */
    const pagedLimitData = [...this.data].slice(this.startCount, this.endCount);
    console.log('PAGED LIMIT:', pagedLimitData);
   /** format js date object to YYYY-MM-DD @var formattedDate */
    const formattedDate:any = this.filterDate == '' ? '' : moment(this.filterDate).format('YYYY-MM-DD');
    console.log(formattedDate,this.selectedLine,this.filterDate)
     if(this.selectAll){
       /** check if data & line filter applied */
       if(formattedDate && this.selectedLine !== 'All' && this.selectedLine !== null){
         /** filter user applied filter. check only expired */
         filteredEHData = pagedLimitData.filter((ehData:any) => {
           if(ehData.att_date == formattedDate && ehData.Line_Name == this.selectedLine && ehData.expired == 0){
             return ehData;
           }
         })
       }
       /** checking if date filter applied */
       else if(formattedDate ){
         filteredEHData = pagedLimitData.filter((ehData:any) => {
           if(ehData.att_date == formattedDate && ehData.expired == 0){
             return ehData;
           }
         })
       }
       /** checking if line filter applied */
       else if(this.selectedLine !== 'All' && this.selectedLine !== null){
        filteredEHData = pagedLimitData.filter((ehData:any) => {
           if(ehData.Line_Name == this.selectedLine && ehData.expired == 0){
             return ehData;
           }
         })
       }else{
         /** set not expired data EH data */
         filteredEHData = pagedLimitData.filter((ehData:any) => ehData.expired == 0);
       }
       /** mapping filtered data  */
       console.log('FILTERED DATA:',filteredEHData)
       if(isSelectAll){
         this.bulkApproveData = filteredEHData.map((ehData:any) => {
         let approvedEH:number;
         /** set approvedHr based on user value @property {boolean} setActualEH */
         if(this.setActualEH){
           approvedEH = ehData.expect_othr
         }else{
           /** check max_hrs  */
            // approvedEH = ehData.expect_othr > this.max_hrs  ? this.max_hrs : ehData.expect_othr;
             approvedEH = ehData.expect_othr > this.getMaxHours(ehData?.type)  ? this.getMaxHours(ehData?.type) : ehData.expect_othr;
         }
         /** set approved Hour and reason */
         ehData.approvedHr = approvedEH;
         ehData.reason = `BULK EH APPROVED:${ehData.gen_id}`;
         ehData.selected = true;
         ehData.flag = this.bulkSelectReservationFlag ? 'RFO' : 'RFC';
         return ehData;
       });
        console.log('BULK DATA:',this.bulkApproveData);
       }
       /** if user de select all filter only selected */
       else{
         this.bulkApproveData =  this.bulkApproveData.filter((ehData:any) => ehData.selected == true)
         console.log('DE SELECT',this.bulkApproveData)
       }
     
     } else{
       /** clear all data */
       this.clear();
     }
   }
   /**
    * handle single select for bulk EH approval
    */
   handleSingleSelect(event:any,data:any){
     /** check if select all is selected */
       if(this.selectAll){
         /** check if event  */
         if(event.checked){
           let approvedEH:number;
           /** set approvedHr based on user value */
           if(this.setActualEH){
             approvedEH = data.expect_othr
           }else{
             // approvedEH = data.expect_othr > this.max_hrs  ? this.max_hrs : data.expect_othr;
             approvedEH = data.expect_othr > this.getMaxHours(data?.type)  ? this.getMaxHours(data?.type) : data.expect_othr;
           }
           /** set approved hour and reason */
           data.approvedHr = approvedEH;
           data.reason = `BULK EH APPROVED:${data.gen_id}`;
           data.flag = this.bulkSelectReservationFlag ? 'RFO' : 'RFC';
           const mappedData = {...data,approvedHr:approvedEH,reason:`BULK EH APPROVED:${data.gen_id}`}
           console.log('SELECTED DATA:',data);
           /** remove selected data from @property {*} bulkApproveData */
           const filteredEhData = this.bulkApproveData.filter((ehData:any) => ehData.gen_id != data.gen_id && ehData.att_date != data.att_date);
           console.log('REMOVED DATA:',filteredEhData);
           /** push selected data */
           filteredEhData.push(data);
           /** push newely mapped data to @property {*} bulkApproveData */
           this.bulkApproveData.push(data);
           console.log('ALL BULK DATA:',this.bulkApproveData);
         }
         /** check if unchecked */
         else{
           /** set approved hour and reason to default if user unchecked */
           data.approvedHr = null;
           data.reason = "";
           data.flag = null;
           /** find selected element index */
           const indexOfElemToRemove = this.bulkApproveData.findIndex((item:any) => item.gen_id == data.gen_id && item.att_date == data.att_date);
           console.log('INDEX',indexOfElemToRemove)
           /** remove unselected array */
           if (indexOfElemToRemove !== -1) {
             this.bulkApproveData.splice(indexOfElemToRemove,1)
           }
           console.log('BULK REMOVED DATA',this.bulkApproveData);
         }
       }
       /** if select all is unchecked */
       else{
         /** check if checked */
         if(event.checked){
         let approvedEH:number;
         /** set approvedHr based on user value */
         if(this.setActualEH){
           approvedEH = data.expect_othr
         }else{
            // approvedEH = data.expect_othr > this.max_hrs  ? this.max_hrs : data.expect_othr;
            approvedEH =  data.expect_othr > this.getMaxHours(data?.type)  ? this.getMaxHours(data?.type) : data.expect_othr;
         }
         /** set approved hour and reason */
         data.approvedHr = approvedEH;
         data.reason = `BULK EH APPROVED:${data.gen_id}`;
         data.flag = this.bulkSelectReservationFlag ? 'RFO' : 'RFC';
       const mappedData = {...data,approvedHr:approvedEH,reason:`BULK EH APPROVED:${data.gen_id}`}
       console.log('MAPPED DATA SINGLE:',data);
       /** find selected data from @property {*} data */
       const filteredEhData = this.data.filter((ehData:any) => {
         if(ehData.gen_id == data.gen_id && ehData.att_date == data.att_date){
           return ehData;
         }
       });
       console.log('FILTERED DATA SINGLE:',filteredEhData)
       /** push newely mapped data to @var filteredEhData */
       filteredEhData.push(data);
       this.bulkApproveData.push(data);
       console.log('SINGLE BULK DATA:',this.bulkApproveData)
       }
       /** check if checked */
       else{
         /** set approved hour and reason to default if user unchecked */
         data.approvedHr = null;
         data.reason = "";
         data.flag = null;
         /** remove unselected array */
         const indexOfElemToRemove = this.bulkApproveData.findIndex((item:any) => item.gen_id == data.gen_id && item.att_date == data.att_date)
         /** splice element */
         if (indexOfElemToRemove !== -1) {
           this.bulkApproveData.splice(indexOfElemToRemove,1);
         }
         console.log('SINGLE REMOVED DATA:',this.bulkApproveData);
       }
       }
   }
 
   /** bulk approve EH  */
   bulkApproveEH(){
     console.log('BULK APPROVE EH DATA:',this.bulkApproveData);
     /** set isAPIcalled true */
     this.isApiCalled = true;
     /** mapp selected bulk data for API */
     const mappedData:any = [];
     this.bulkApproveData.forEach((bulkData:any) => {
       /** format only not expired excess hour data */
       if(bulkData.expired == 0){
          const apiDataFormat = {
             plant: this.plantCode,
             emp_id: bulkData.cemp_id,
             date: bulkData.att_date,
             hours: bulkData.approvedHr,
             flag: bulkData.flag, // default flag RFC || RFO 
             approved_by: this.userName,
             reason: bulkData.reason,
             shift_id: bulkData.shift,
             type: bulkData.type,
             // new props
             currentPayrollEndDate:moment(bulkData.lastBillDate).add(1,'month').format('YYYY-MM-DD'),
             //validFrom: bulkData.currentPayrollDate,
             //validTo: moment(bulkData.lastBillDate).add(this.coffExpiry,'month').format('YYYY-MM-DD'),
             validFrom: moment(bulkData.att_date).subtract(this.coffLimits.startLimit,'day').format('YYYY-MM-DD'),
             validTo: moment(bulkData.att_date).add(this.coffLimits.endLimit,'day').format('YYYY-MM-DD'),
             isTrainee:false,
           }
       /** push formatted data */
       mappedData.push(apiDataFormat);
       }
     });
     /** bulk approve API call */
     this.apiService.approveExcessHr(mappedData).subscribe({
        next: (response:any) => {
         if(response?.status == 'completed'){
             this.findBulkApprovedFailedData(response?.results || []);
             this.findBulkApprovedSuccessData(response?.results || []);
             /** this opens and sets apicall button state false */
             this.openBulkStatusModal(response?.results || []);
         }
        },
        error: (error:any) => {
         this.isApiCalled = false;
         console.log('ERROR:',error);
         this.messageService.add({severity:'error',summary:error?.error?.message});
        }
     });
     console.log('API FORMATTED DATA:',mappedData);
   }
 
   /** 
    * convert number to string
    * @param number
    *  */
   convertToString(number:any){
     if(!number){
       return '0'
     }else{
     return String(number);
     }
   }
 
   /**
    * handle if user changes filter after select all btn clicked.
    */
   handleUserActionIfSelectedAllSelected(){
     if(this.selectAll){
       this.handelSelectAll(true);
     }
   }
   /**
    * count success data count based on status
    * @property {*} succesuccessDataCount
    * @param apiResponse
    */
   findBulkApprovedSuccessData(apiResponse:any){
     apiResponse.forEach((data:any) => {
       if(data?.status == 'success'){
         this.successDataCount += 1;
       }
     })
   }
    /**
    * count success data count based on status
    *  @property {*} failedDataCount
    * @param apiResponse
    */
   findBulkApprovedFailedData(apiResponse:any){
     apiResponse.forEach((data:any) => {
       if(data?.status == 'failed'){
         this.failedDataCount += 1;
       }
     })
   }
   /**
    * download failed data as excell sheet
    */
   downloadFailedData(apiResponse:any){
     if(this.failedDataCount == 0){
       this.messageService.add({severity:'warn',summary:'There no failed Data to download!'})
      return
     }
     /** filter failed data */
     const failedData = apiResponse.filter((data:any) => {
       if(data?.status == 'failed'){
         return data;
       }
     });
     /** download failed data */
     this.utlis.jsonToExcellExport(failedData,this.plantCode,'EH_FAILED_DATA')
   }
 
   /** 
    * open modal
    * @param apiResponse
    * @property {boolean} isApiCalled
    */
   openBulkStatusModal(apiResponse:any){
     /** handle ot limit exceed  */
     if(apiResponse[0]?.status === 'failed'){
        this.messageService.add({severity:'warn',summary:apiResponse[0]?.message})
     }
     /** set api call false */
     this.isApiCalled = false;
     const confirmModalRef = this.modalService.open(ConfirmationComponent, {centered:true});
     confirmModalRef.componentInstance.confirmFunction = () => this.downloadFailedData(apiResponse);
     /** modal text */
     confirmModalRef.componentInstance.confirmText = `${this.successDataCount} of ${this.bulkApproveData.length} SUCCESS and ${this.failedDataCount} of ${this.bulkApproveData.length} FAILED. Click YES to download failed data.`
     console.log('modal opened...');
     /** set success and failed count to default */
     confirmModalRef.closed.subscribe(() => {
       this.successDataCount = 0;
       this.failedDataCount = 0;
       /** clear data & get excess hour data */
       this.clear();
       /** get data after modal closed */
       this.getData();
     })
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
