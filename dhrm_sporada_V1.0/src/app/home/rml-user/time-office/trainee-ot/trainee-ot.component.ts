import { Component, OnInit } from '@angular/core';
import { MessageService } from 'primeng/api';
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
  userDetails: string = '';
  paginationRowsPerPage: any[] = environment?.paginationRowsPerPage || [10, 25, 50];

  constructor(
    private messageService: MessageService,
    public loader: LoaderserviceService
  ) {}

  ngOnInit(): void {
    const details = sessionStorage.getItem('all');
    if (details != null) {
      this.all = JSON.parse(details);
      this.userDetails = `${this.all.fullname} | ${this.all.gen_id} | ${this.all.apprentice_type}`;
    }
  }

  raiseRequest(row: any): void {
    if (!row || row.requestedHour == null || row.requestedHour <= 0) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Please enter valid requested hours'
      });
      return;
    }
    // Placeholder for API integration
    this.messageService.add({
      severity: 'info',
      summary: 'OT request submitted'
    });
  }

  toNumber(value: string | number): number {
    return Number(value);
  }
}
