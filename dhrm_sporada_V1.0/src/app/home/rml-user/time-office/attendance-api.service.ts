import { HttpClient,HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { stringify } from 'querystring';
import { sample } from 'rxjs/operators';
import { environment } from "src/environments/environment.prod";
@Injectable({
  providedIn: 'root'
})
export class AttendanceApiService {
  baseUrl:string = environment.path;

  constructor(private http:HttpClient) {}

   getExcessHourForTrainee(data:any) {
    console.log(data)
    if((data.page && data.limit)){
     return this.http.get(this.baseUrl + `/api/v1/requests/eh/trainee?aplnSlno=${data.aplnSlno}&from=${data.fromDate}&to=${data.toDate}&page=${data.page}&limit=${data.limit}`);
    }else{
     return this.http.get(this.baseUrl + `/api/v1/requests/eh/trainee/?aplnSlno=${data.aplnSlno}&from=${data.fromDate}&to=${data.toDate}`);
    }
  }
  
  reserveExcessHour(data:any){
    return this.http.post( this.baseUrl + '/api/v1/requests/eh/trainee/reserve',{data:data});
  }

  getTraineeCoff(aplnSlno: string | number, page?: string | number | null, limit?: string | number | null) {
    if (page != null && page !== '' && limit != null && limit !== '') {
      return this.http.get(this.baseUrl + `/api/v1/requests/eh/trainee/coff?aplnSlno=${aplnSlno}&page=${page}&limit=${limit}`);
    } else {
      return this.http.get(this.baseUrl + `/api/v1/requests/eh/trainee/coff?aplnSlno=${aplnSlno}`);
    }
  }

  raiseCoffRequest(data: any) {
    return this.http.post(this.baseUrl + '/api/v1/requests/eh/trainee/coff', { data: data });
  }

}