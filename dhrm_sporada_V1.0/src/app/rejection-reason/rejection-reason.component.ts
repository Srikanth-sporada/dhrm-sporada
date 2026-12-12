import { Component, OnInit, HostListener } from '@angular/core';
import { NgbModal, NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-rejection-reason',
  templateUrl: './rejection-reason.component.html',
  styleUrls: ['./rejection-reason.component.css']
})
export class RejectionReasonComponent implements OnInit {
  rejectReson:string = '';
  constructor(public activeModal:NgbActiveModal) { }
  
  ngOnInit(): void {
    console.log('rejection modal opened.');
  }

  reject(){
    this.activeModal.close({rejectReason:this.rejectReson})
  }
  
  isBtnDisabled():boolean{
    return this.rejectReson == '' || this.rejectReson.length < 10;
  }
  @HostListener('document:keydown', ['$event'])
  closeModal(event:KeyboardEvent){
   console.group('event',event)
   if(event.key === 'Enter' && this.rejectReson && this.rejectReson.length > 10){
    this.reject();
   }
  }
}
