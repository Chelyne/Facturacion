import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';

import { ModalVerDetalleHistorialPage } from './modal-ver-detalle-historial.page';

describe('ModalVerDetalleHistorialPage', () => {
  let component: ModalVerDetalleHistorialPage;
  let fixture: ComponentFixture<ModalVerDetalleHistorialPage>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ModalVerDetalleHistorialPage ],
      imports: [IonicModule.forRoot()]
    }).compileComponents();

    fixture = TestBed.createComponent(ModalVerDetalleHistorialPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
