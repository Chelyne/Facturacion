import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';

import { ModalDetallesTraspasoPage } from './modal-detalles-traspaso.page';

describe('ModalDetallesTraspasoPage', () => {
  let component: ModalDetallesTraspasoPage;
  let fixture: ComponentFixture<ModalDetallesTraspasoPage>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ModalDetallesTraspasoPage ],
      imports: [IonicModule.forRoot()]
    }).compileComponents();

    fixture = TestBed.createComponent(ModalDetallesTraspasoPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
