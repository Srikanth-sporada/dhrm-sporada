import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TraineeOtComponent } from './trainee-ot.component';

describe('TraineeOtComponent', () => {
  let component: TraineeOtComponent;
  let fixture: ComponentFixture<TraineeOtComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TraineeOtComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TraineeOtComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
