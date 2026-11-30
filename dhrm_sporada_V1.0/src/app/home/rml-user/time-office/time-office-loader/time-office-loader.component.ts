import { Component, OnInit } from '@angular/core';
import { environment } from 'src/environments/environment.prod';

@Component({
  selector: 'app-time-office-loader',
  templateUrl: './time-office-loader.component.html',
  styleUrls: ['./time-office-loader.component.css']
})
export class TimeOfficeLoaderComponent implements OnInit {
   loaderLogoPath:any = environment?.loaderLogoPath
  constructor() { }

  ngOnInit(): void {
  }

}
