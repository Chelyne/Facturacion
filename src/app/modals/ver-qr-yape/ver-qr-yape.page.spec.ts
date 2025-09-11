import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';

import { VerQrYapePage } from './ver-qr-yape.page';

describe('VerQrYapePage', () => {
  let component: VerQrYapePage;
  let fixture: ComponentFixture<VerQrYapePage>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ VerQrYapePage ],
      imports: [IonicModule.forRoot()]
    }).compileComponents();

    fixture = TestBed.createComponent(VerQrYapePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
