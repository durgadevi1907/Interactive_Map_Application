import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Mapview } from './mapview';

describe('Mapview', () => {
  let component: Mapview;
  let fixture: ComponentFixture<Mapview>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [Mapview]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Mapview);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
