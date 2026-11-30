import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TraineeEhRequestComponent } from './trainee-eh-request.component';

describe('TraineeEhRequestComponent', () => {
  let component: TraineeEhRequestComponent;
  let fixture: ComponentFixture<TraineeEhRequestComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TraineeEhRequestComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TraineeEhRequestComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
