import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ManagerOtCoffRequestsComponent } from './manager-ot-coff-requests.component';

describe('ManagerOtCoffRequestsComponent', () => {
  let component: ManagerOtCoffRequestsComponent;
  let fixture: ComponentFixture<ManagerOtCoffRequestsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ManagerOtCoffRequestsComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ManagerOtCoffRequestsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
