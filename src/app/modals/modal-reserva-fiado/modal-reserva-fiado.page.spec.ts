import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';

import { ModalReservaFiadoPage } from './modal-reserva-fiado.page';

describe('ModalReservaFiadoPage', () => {
  let component: ModalReservaFiadoPage;
  let fixture: ComponentFixture<ModalReservaFiadoPage>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ModalReservaFiadoPage ],
      imports: [IonicModule.forRoot()]
    }).compileComponents();

    fixture = TestBed.createComponent(ModalReservaFiadoPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
