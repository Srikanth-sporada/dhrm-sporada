import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ManagerExcessHourRequestsComponent } from './manager-excess-hour-requests.component';

describe('ManagerExcessHourRequestsComponent', () => {
  let component: ManagerExcessHourRequestsComponent;
  let fixture: ComponentFixture<ManagerExcessHourRequestsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ManagerExcessHourRequestsComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ManagerExcessHourRequestsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
