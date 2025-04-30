import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';

import { DosFormasPagoPage } from './dos-formas-pago.page';

describe('DosFormasPagoPage', () => {
  let component: DosFormasPagoPage;
  let fixture: ComponentFixture<DosFormasPagoPage>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ DosFormasPagoPage ],
      imports: [IonicModule.forRoot()]
    }).compileComponents();

    fixture = TestBed.createComponent(DosFormasPagoPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
