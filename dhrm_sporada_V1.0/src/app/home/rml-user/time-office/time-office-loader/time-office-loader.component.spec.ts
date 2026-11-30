import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TimeOfficeLoaderComponent } from './time-office-loader.component';

describe('TimeOfficeLoaderComponent', () => {
  let component: TimeOfficeLoaderComponent;
  let fixture: ComponentFixture<TimeOfficeLoaderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TimeOfficeLoaderComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TimeOfficeLoaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
