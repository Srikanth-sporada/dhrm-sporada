import {
  Component,
  OnInit,
  ChangeDetectorRef,
  ViewChildren,
  QueryList,
  ElementRef,
  HostListener,
} from "@angular/core";
import { ApiService } from "src/app/home/api.service";
import * as XLSX from "xlsx-js-style";
import { MessageService } from "primeng/api";
import { LoaderserviceService } from "src/app/loaderservice.service";
import moment from "moment";
import { environment } from "src/environments/environment.prod";
import { Utility } from "src/app/utils/utils";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { ConfirmationComponent } from "src/app/confirmation/confirmation.component";
import { RejectionReasonComponent } from "src/app/rejection-reason/rejection-reason.component";

@Component({
  selector: "app-manager-ot-coff-requests",
  templateUrl: "./manager-ot-coff-requests.component.html",
  styleUrls: ["./manager-ot-coff-requests.component.css"],
})
export class ManagerOtCoffRequestsComponent implements OnInit {
  data: any = [];
  filterDate: any = "";
  lines: any = [];
  selectedLine: any = "All";
  userEnteredGenID: any = "";
  loading: boolean = false;
  all: any;
  userDetails: any = "";
  excessHourData: any = [];
  selectAll: boolean = false;
  activeTabIndex: number = 0;
  selectedType: string = "RFO";
  bulkApproveData: any = [];
  coffLimits: any = [];
  startCount: number = 0;
  paginationRowLimit: number = environment?.paginationRowLimit;
  paginationRowsPerPage: any[] = environment?.paginationRowsPerPage || [10, 25, 50];
  endCount: number = Number(this.paginationRowsPerPage[0]);
  plantCode: any = sessionStorage.getItem("plantcode");
  userName: any = sessionStorage.getItem("user_name");
  isApiCalled: boolean = false;
  rejectData: any = [];

  @ViewChildren("rowRef") rows!: QueryList<ElementRef>;

  constructor(
    private apiService: ApiService,
    private messageService: MessageService,
    public loader: LoaderserviceService,
    public utlis: Utility,
    private modalService: NgbModal,
    private cd: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const details = sessionStorage.getItem("all");
    if (details != null) {
      this.all = JSON.parse(details);
      this.userDetails =
        this.all.Emp_Name.toUpperCase() +
        `(${this.all.User_Name})` +
        "-" +
        this.all.dept_name +
        "-" +
        this.all.plant_name;
      this.selectedLine = String(this.all.line_code);
    }

    this.getLineByDepartment();
    this.getData();
    /** if Tab IF OT call workedDateLimits API */
    if(this.selectedType === 'RFO'){
      this.getWorkedDateLimits();
    }
  }

  /**
   * Switch between OT Requests (RFO) and COFF Requests (RFC) tabs
   */
  onTabChange(event: any): void {
    this.activeTabIndex = event.index;
    this.selectedType = event.index === 0 ? "RFO" : "RFC";
    this.clear();
    this.getData();
  }

  logPageEvent(event: any): void {
    const page = event.first / event.rows + 1;
    const limit = event.rows;
    this.startCount = event.first;
    this.endCount = page * limit;
    this.clearSelectionOnly();
  }

  @HostListener("document:keydown", ["$event"])
  keyboardBulkApproveHandler(event: KeyboardEvent): void {
    /** Bulk approval: Shift + Enter */
    if (event.shiftKey && event.key === "Enter" && !this.isApiCalled) {
      event.preventDefault();
      if ([...this.bulkApproveData].some((item: any) => item.selected === true)) {
        this.bulkApprove();
      } else {
        this.messageService.add({
          severity: "warn",
          summary: "Nothing selected for approval",
        });
      }
    }

    /** Clear filters and selection: Ctrl + X */
    if (event.ctrlKey && (event.key === "x" || event.key === "X")) {
      this.clear();
    }

    /** Select all paginated rows: Shift + A */
    if (event.shiftKey && (event.key === "a" || event.key === "A")) {
      this.selectAll = !this.selectAll;
      this.handelSelectAll(true);
    }
  }

  /**
   * Fetch COFF limits for validFrom and validTo date calculations
   */
  getWorkedDateLimits(): void {
    if (!this.all?.plant_code) {
      return;
    }
    this.apiService.getCoffLimits(this.all.plant_code).subscribe({
      next: (response: any) => {
        if (response.status === "success") {
          if (response.data.length === 0) {
            this.messageService.add({
              severity: "warn",
              summary: `COFF limits not found for: ${this.plantCode}`,
            });
          } else {
            this.coffLimits = response.data[0];
          }
        } else {
          this.messageService.add({
            severity: "error",
            summary: response?.message || "Oops! something went wrong",
          });
        }
      },
      error: (error: any) => {
        this.messageService.add({
          severity: "error",
          summary: error?.error?.message || "Failed to load COFF limits",
        });
      },
    });
  }

  /**
   * Fetch lines by department
   */
  getLineByDepartment(): void {
    this.apiService.getlineBydept().subscribe({
      next: (response: any) => {
        this.lines = response || [];
        this.lines.unshift({ Line_Name: "All" });
      },
      error: (error: any) => {
        this.messageService.add({ severity: "error", summary: error.message });
      },
    });
  }

  /**
   * Fetch OT or COFF request data based on active tab
   */
  getData(): void {
    if (!this.all?.empl_slno) {
      return;
    }

    if (this.selectedType == 'RFO') {
      this.getTraineeOTRequests(); 
    } else {
      this.getTraineeCOFFRequests();
    }
  }
/**
 * GET trainee raised OT requests
 * @memberof ManagerOtCoffRequestsComponent
 */
getTraineeOTRequests(){
    this.apiService.getManagerOtRequests(this.all.empl_slno, this.all.plant_code).subscribe({
        next: (response: any) => {
          const mappedDataArr = response.data.map((element: any) => this.mapRequestRow(element));
          this.data = this.cleanCircularReferences(mappedDataArr);
          this.excessHourData = this.data;
          this.cd.detectChanges();
        },
        error: (error: any) => {
          this.data = [];
          this.excessHourData = [];
          this.messageService.add({
            severity: "error",
            summary: error?.error?.message || "Failed to fetch OT requests",
          });
        },
      });
  }

  /**
   * GET trainee raised COFF requests
   * @memberof ManagerOtCoffRequestsComponent
   */
  getTraineeCOFFRequests() {
    this.apiService.getManagerCoffRequests(this.all.empl_slno, this.all.plant_code).subscribe({
      next: (response: any) => {
        const mappedDataArr = (response.data || []).map((element: any) => this.mapRequestRow(element));
        this.data = this.cleanCircularReferences(mappedDataArr);
        this.excessHourData = this.data;
        this.cd.detectChanges();
      },
      error: (error: any) => {
        this.data = [];
        this.excessHourData = [];
        this.messageService.add({
          severity: "error",
          summary: error?.error?.message || "Failed to fetch COFF requests",
        });
      },
    });
  }
  /**
   * Normalize API response fields to match table headers and filter pipes
   */
  private mapRequestRow(element:any): any {
    return {
      ...element,
      rejectReason: null,
      selected: false,
    };
  }

  /**
   * Build approval payload for a single request item
   */
  private buildApprovePayload(item: any) {
    return {
      id: item.id,
      plant: this.plantCode,
      emp_id: item.aplnSlno,
      date: item.workedDate,
      hours: item.requestedHours,
      flag: item.reservationFlag,
      approved_by: this.userName,
      reason: item.requestReason || "NO REASON PROVIDE BY TRAINEE",
      shift_id: item.shiftId,
      type: item.otType,
      rejectReason: item.rejectReason,
      currentPayrollEndDate: item.payrollEndDate,
      validFrom: moment(item.workedDate).subtract(this.coffLimits.startLimit, "day").format("YYYY-MM-DD"),
      validTo: moment(item.workedDate).add(this.coffLimits.endLimit, "day").format("YYYY-MM-DD"),
      isTrainee: true,
    };
  }

  private buildPayroladForCOff(item: any) {
    return {
      id: item.id,
      requestId:item.requestId,
      aplnSlno:item.aplnSlno,
      workedDate:item.workedDate,
      coffDate:item.coffDate,
    };
  }
  /**
   * Single row approval
   */
  approve(item: any): void {
    this.loading = true;
    this.isApiCalled = true;
    if(this.activeTabIndex = 0){
      this.approveTraineeSingleOtRequests(item);
    }else if(this.activeTabIndex = 1){
      this.approveTraineeSingleCoffRequests(item);
    }else{
      console.log('no api found for this tab.')
      return
    }
  }
  
  /**
   * single trainee request approve for Overtime requests
   * @param {*} item
   * @memberof ManagerOtCoffRequestsComponent
   */
  approveTraineeSingleOtRequests(item:any){
    const data = this.buildApprovePayload(item);
    console.log('SINGLE OT DATA:', data)
    this.apiService.approveTraineeOtRequest([data]).subscribe({
      next: (response: any) => {
        if (response?.status === "completed") {
          this.openBulkStatusModal(response);
          this.loading = false;
          this.isApiCalled = false;
        } else {
          this.isApiCalled = false;
          this.loading = false;
          this.messageService.add({
            severity: "error",
            summary: "Oops! Something went wrong.",
          });
        }
      },
      error: (error: any) => {
        this.messageService.add({
          severity: "error",
          summary: error?.error?.message || "Approval failed",
        });
        this.loading = false;
        this.isApiCalled = false;
      },
    });
  }

   /**
   * single trainee request approve for COFF requests
   * @param {*} item
   * @memberof ManagerOtCoffRequestsComponent
   */
  approveTraineeSingleCoffRequests(item:any){
    console.log('RAW DATA:', item)
    const data = this.buildPayroladForCOff(item);
    console.log('SINGLE COFF DATA:', data);
    /** approve API call */
     this.apiService.approveTraineeCoffRequest([data]).subscribe({
      next: (response: any) => {
        if (response?.status === "completed") {
          this.openBulkStatusModal(response);
          this.loading = false;
          this.isApiCalled = false;
        } else {
          this.isApiCalled = false;
          this.loading = false;
          this.messageService.add({
            severity: "error",
            summary: "Oops! Something went wrong.",
          });
        }
      },
      error: (error: any) => {
        this.messageService.add({
          severity: "error",
          summary: error?.error?.message || "Approval failed",
        });
        this.loading = false;
        this.isApiCalled = false;
      },
    });
  }
  /**
   * Bulk approve selected rows (bulk reject is intentionally not supported)
   * based on selected tab it will call respective API, approval and rejection this component work like that
   */
  bulkApprove(): void {
    this.isApiCalled = true;
    if(this.activeTabIndex == 0){
      this.approveOtRequestsBulk();
    }else if(this.activeTabIndex == 1){
       this.approveCoffRequestsBulk();
    }else{
      console.log('no api configured for active index');
      return;
    }
    
  }
  
  /**
   * bulk approve trainee OT requests
   * @return {*} 
   * 
   * @memberof ManagerOtCoffRequestsComponent
   */
  approveOtRequestsBulk():any{
    const mappedData = this.bulkApproveData.filter((bulkData: any) => bulkData.selected).map((bulkData: any) => this.buildApprovePayload(bulkData));

    if (mappedData.length === 0) {
      this.isApiCalled = false;
      this.messageService.add({
        severity: "warn",
        summary: "Nothing selected for approval",
      });
      return;
    }
    console.log('BULK DATA:', mappedData)
    this.apiService.approveTraineeOtRequest(mappedData).subscribe({
      next: (response: any) => {
        if (response.status === "completed") {
          this.openBulkStatusModal(response);
          this.bulkApproveData = [];
        } else {
          this.isApiCalled = false;
          this.messageService.add({
            severity: "error",
            summary: response?.message || "Oops! Something went wrong.",
          });
          this.bulkApproveData = [];
        }
      },
      error: (error: any) => {
        this.isApiCalled = false;
        this.messageService.add({
          severity: "error",
          summary: error?.error?.message || "Bulk approval failed",
        });
        this.bulkApproveData = [];
      },
    });
  }

   /**
   * bulk approve trainee COFF requests
   * @return {*} 
   * @memberof ManagerOtCoffRequestsComponent
   */
  approveCoffRequestsBulk():any{
    const mappedData = this.bulkApproveData.filter((bulkData: any) => bulkData.selected).map((bulkData: any) => this.buildPayroladForCOff(bulkData));

    if (mappedData.length === 0) {
      this.isApiCalled = false;
      this.messageService.add({
        severity: "warn",
        summary: "Nothing selected for approval",
      });
      return;
    }
    console.log('BULK DATA:', mappedData);

     this.apiService.approveTraineeCoffRequest(mappedData).subscribe({
      next: (response: any) => {
        if (response.status === "completed") {
          this.openBulkStatusModal(response);
          this.bulkApproveData = [];
        } else {
          this.isApiCalled = false;
          this.messageService.add({
            severity: "error",
            summary: response?.message || "Oops! Something went wrong.",
          });
          this.bulkApproveData = [];
        }
      },
      error: (error: any) => {
        this.isApiCalled = false;
        this.messageService.add({
          severity: "error",
          summary: error?.error?.message || "Bulk approval failed",
        });
        this.bulkApproveData = [];
      },
    });
  }
  /**
   * Single row rejection via modal
   * @property {any} rejectTraineeOtRequest
   * @property {any} rejectTraineeCoffRequests
   */
  openRejectionModal(rowData: any): void {
    this.rejectData = [];
    const rejectionModalRef = this.modalService.open(RejectionReasonComponent, {
      centered: true,
    });

    rejectionModalRef.closed.subscribe((data: any) => {
      if (data?.rejectReason) {
        this.rejectData = [
          {
            id: this.activeTabIndex == 0 ? rowData.id : rowData.requestId,
            emp_id: rowData.aplnSlno,
            date: rowData.workedDate,
            flag: rowData.reservationFlag,
            rejectReason: data.rejectReason,
          },
        ];
       console.log('REJ DATA:', this.rejectData)
       if(this.activeTabIndex == 0){
        this.rejectTraineeOtRequest()
       }else if(this.activeTabIndex == 1){
        this.rejectTraineeCoffRequests();
       }else{
        console.log(' api not configured for selected tab')
       }
      } else {
        this.messageService.add({
          severity: "warn",
          summary: "Popup closed with no reason",
        });
      }
    });
  }

  /**
   * manager trainee OT request reject API
   * @memberof ManagerOtCoffRequestsComponent
   */
  rejectTraineeOtRequest(){
    this.apiService.rejectTraineeOtRequestSingle(this.rejectData).subscribe({
          next: (response: any) => {
            if (response.status === "completed") {
              this.openBulkStatusModal(response);
            } else {
              this.messageService.add({
                severity: "error",
                summary: "Oops! something went wrong",
              });
            }
          },
          error: (error: any) => {
            this.messageService.add({
              severity: "error",
              summary: error.error?.message || "Oops! something went wrong",
            });
          },
    });
  }

  /**
   * manager trainee coff requests reject API
   * @memberof ManagerOtCoffRequestsComponent
   */
  rejectTraineeCoffRequests(){
    this.apiService.rejectTraineeCoffRequestSingle(this.rejectData).subscribe({
          next: (response: any) => {
            if (response.status === "completed") {
              this.openBulkStatusModal(response);
            } else {
              this.messageService.add({
                severity: "error",
                summary: "Oops! something went wrong",
              });
            }
          },
          error: (error: any) => {
            this.messageService.add({
              severity: "error",
              summary: error.error?.message || "Oops! something went wrong",
            });
          },
    });
  }

  /**
   * Export Excel report
   */
  exportexcel(): void {
    this.apiService.getExcessHours_Report().subscribe((response: any) => {
      if (response.status === "failed") {
        this.messageService.add({ severity: "warn", summary: response?.message });
      } else {
        const sheetsData = response.data;
        const sheetNames = [
          "Trainee OT Summary",
          "Trainee OT Details",
          "Operator OT Summary",
          "Operator OT Details",
        ];

        const wb = XLSX.utils.book_new();
        const headerStyle = {
          font: { bold: true, color: { rgb: "000000" } },
          fill: { fgColor: { rgb: "FFFF00" } },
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
            const cleanedData = data.map(({ apln_slno, ...rest }) => rest);
            const headers = Object.keys(cleanedData[0]).map((header) =>
              header.replace(/_/g, " ")
            );
            const ws = XLSX.utils.json_to_sheet(data);
            XLSX.utils.sheet_add_aoa(ws, [headers], { origin: "A1" });

            headers.forEach((header, colIndex) => {
              const cellAddress = XLSX.utils.encode_cell({ r: 0, c: colIndex });
              if (!ws[cellAddress]) ws[cellAddress] = {};
              ws[cellAddress].v = header;
              ws[cellAddress].s = headerStyle;
            });

            XLSX.utils.book_append_sheet(wb, ws, sheetNames[index]);
          }
        });

        XLSX.writeFile(wb, "OT_COFF_Requests_Report.xlsx");
        this.messageService.add({
          severity: "info",
          summary: "Data Exported!",
        });
      }
    });
  }

  /**
   * Filter requests by Gen ID
   */
  filterByGenID(): void {
    this.userEnteredGenID = (this.userEnteredGenID || "").trim();
    if (!this.userEnteredGenID) {
      this.data = this.excessHourData;
      return;
    }
    const filteredData = this.excessHourData.filter((item: any) =>
      String(item.genId || "").includes(this.userEnteredGenID)
    );
    this.data = filteredData;
  }

  clearSelectionOnly(): void {
    this.bulkApproveData = [];
    this.data.forEach((item: any) => (item.selected = false));
    this.selectAll = false;
  }

  /**
   * Clear filters and selections
   */
  clear(): void {
    this.filterDate = "";
    this.selectedLine = "All";
    this.userEnteredGenID = "";
    this.data = this.excessHourData;
    this.clearSelectionOnly();
  }

  /**
   * Select/deselect all visible rows on current page
   */
  handelSelectAll(isSelectAll?: boolean): void {
    let filteredData: any[] = [];
    const pagedLimitData = this.data.slice(this.startCount, this.endCount);
    const formattedDate: any =
      this.filterDate === "" || !this.filterDate
        ? ""
        : moment(this.filterDate).format("YYYY-MM-DD");

    if (this.selectAll) {
      if (formattedDate && this.selectedLine !== "All" && this.selectedLine !== null) {
        filteredData = pagedLimitData.filter(
          (item: any) =>
            item.workedDate === formattedDate && item.Line_Name === this.selectedLine
        );
      } else if (formattedDate) {
        filteredData = pagedLimitData.filter(
          (item: any) => item.workedDate === formattedDate
        );
      } else if (this.selectedLine !== "All" && this.selectedLine !== null) {
        filteredData = pagedLimitData.filter(
          (item: any) => item.Line_Name === this.selectedLine
        );
      } else {
        filteredData = pagedLimitData;
      }

      if (isSelectAll) {
        filteredData.forEach((item: any) => {
          item.selected = item.expired !== 1;
        });
        this.bulkApproveData = filteredData
          .filter((item: any) => item.selected)
          .map((item: any) => ({ ...item, selected: true }));
      } else {
        filteredData.forEach((item: any) => {
          item.selected = false;
        });
        this.bulkApproveData = [];
      }
    } else {
      this.clearSelectionOnly();
    }
  }

  /**
   * Handle single row checkbox toggle for bulk approval
   */
  handleSingleSelect(event: any, row: any): void {
    if (event.checked) {
      const exists = this.bulkApproveData.some(
        (item: any) => item.id === row.id
      );
      if (!exists) {
        this.bulkApproveData.push(row);
      }
    } else {
      const indexOfElemToRemove = this.bulkApproveData.findIndex(
        (item: any) => item.id === row.id
      );
      if (indexOfElemToRemove !== -1) {
        this.bulkApproveData.splice(indexOfElemToRemove, 1);
      }
      this.selectAll = false;
    }
  }

  handleUserActionIfSelectedAllSelected(): void {
    if (this.selectAll) {
      this.handelSelectAll(true);
    }
  }

  convertToString(value: any): string {
    return !value ? "0" : String(value);
  }

  toNumber(value: string | number): number {
    return Number(value);
  }

  downloadFailedData(apiResponse: any): void {
    if (apiResponse.failedCount === 0) {
      this.messageService.add({
        severity: "warn",
        summary: "There no failed Data to download!",
      });
      return;
    }
    const failedData = apiResponse.results.filter(
      (item: any) => item.status === "failed"
    );
    this.utlis.jsonToExcellExport(failedData, this.plantCode, "OT_FAILED_DATA");
  }

  openBulkStatusModal(apiResponse: any): void {
    if (apiResponse[0]?.status === "failed") {
      this.messageService.add({
        severity: "warn",
        summary: apiResponse[0]?.message,
      });
    }
    this.isApiCalled = false;
    const confirmModalRef = this.modalService.open(ConfirmationComponent, {
      centered: true,
    });
    confirmModalRef.componentInstance.confirmFunction = () =>
      this.downloadFailedData(apiResponse);
    confirmModalRef.componentInstance.confirmText = `${apiResponse.successCount} of ${apiResponse.totalCount} SUCCESS and ${apiResponse.failedCount} of ${apiResponse.totalCount} FAILED. Click YES to download failed data.`;

    confirmModalRef.closed.subscribe(() => {
      this.clear();
      this.getData();
    });
  }

  cleanCircularReferences(data: any[]): any[] {
    const seen = new WeakSet();
    const serialized = JSON.stringify(data, (key, value) => {
      if (typeof value === "object" && value !== null) {
        if (seen.has(value)) {
          return;
        }
        seen.add(value);
      }
      return value;
    });
    return JSON.parse(serialized);
  }
}
