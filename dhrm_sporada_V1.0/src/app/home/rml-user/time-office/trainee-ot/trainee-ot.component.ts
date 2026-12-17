import { Component, OnInit } from '@angular/core';
import { MessageService } from 'primeng/api';
import { ApiService } from 'src/app/home/api.service';
import { LoaderserviceService } from 'src/app/loaderservice.service';
import { environment } from 'src/environments/environment.prod';

@Component({
  selector: 'app-trainee-ot',
  templateUrl: './trainee-ot.component.html',
  styleUrls: ['./trainee-ot.component.css']
})
export class TraineeOtComponent implements OnInit {
  data: any[] = [];
  loading: boolean = false;
  all: any;
  aplnSlno: any = sessionStorage.getItem('apln_slno');
  userDetails: string = '';
  paginationRowsPerPage: any[] = environment.paginationRowsPerPage ;

  constructor(
    private apiService: ApiService,
    private messageService: MessageService,
    public loader: LoaderserviceService
  ) {}

  ngOnInit(): void {
    const details = sessionStorage.getItem('all');
    if (details != null) {
      this.all = JSON.parse(details);
      this.userDetails = `${this.all.fullname} | ${this.all.gen_id} | ${this.all.apprentice_type}`;
    }
    this.aplnSlno = this.aplnSlno || this.all?.apln_slno;
     this.getTraineeApprovedOt();
  }


  getTraineeApprovedOt(page?: string | number, limit?: string | number): void {
    if (!this.aplnSlno) {
      return;
    }
    this.loading = true;
    this.apiService.getTraineeApprovedOt(this.aplnSlno, page, limit).subscribe({
      next: (response: any) => {
        if (response.status || response.status == 'success') {
          this.data = response.data;
          this.loading = false;
        } 
        else if(response.totalCount == 0 || !response.totalCount){
          this.messageService.add({severity:'warn', summary:'You don\'t have any approved OT requests'}) ;
          this.loading = false;
        }
        else {
          this.data = [];
          if (response?.message) {
            this.messageService.add({severity: 'warn',summary: response.message});
          }
        }
      },
      error: (error: any) => {
        this.loading = false;
        console.error('GET TRAINEE APPROVED OT ERROR:', error);
        this.messageService.add({
          severity: 'error',
          summary: error?.error?.message || error?.message || 'Failed to load approved OT data'
        });
      }
    });
  }

  raiseRequest(row: any): void {
    if (!row || this.loading) {
      return;
    }
    this.loading = true;
    const data = {
      id: row.id,
      apln_slno: row.apln_slno,
      worked_date: row.worked_date,
    }
    this.apiService.raiseTraineeOtRequest(data).subscribe({
      next: (response: any) => {
        this.loading = false;
        if (!response?.status && response.status !== 'success') {
          this.messageService.add({severity: 'warn',summary: response?.message || 'Failed to submit OT request'});
          return;
        }else{
           this.messageService.add({severity: 'info',summary: response?.message || 'OT request submitted successfully'})
           this.getTraineeApprovedOt();
        }
      },
      error: (error: any) => {
        this.loading = false;
        console.error('RAISE TRAINEE OT REQUEST ERROR:', error);
        this.messageService.add({
          severity: 'error',
          summary: error?.error?.message || error?.message || 'Failed to submit OT request'
        });
      }
    });
  }

  toNumber(value: string | number): number {
    return Number(value);
  }
}
