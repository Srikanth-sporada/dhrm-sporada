import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TraineeCoffComponent } from './trainee-coff.component';

describe('TraineeCoffComponent', () => {
  let component: TraineeCoffComponent;
  let fixture: ComponentFixture<TraineeCoffComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ TraineeCoffComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TraineeCoffComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
