import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';

import { ModalEditarItemTraspasoPage } from './modal-editar-item-traspaso.page';

describe('ModalEditarItemTraspasoPage', () => {
  let component: ModalEditarItemTraspasoPage;
  let fixture: ComponentFixture<ModalEditarItemTraspasoPage>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ModalEditarItemTraspasoPage ],
      imports: [IonicModule.forRoot()]
    }).compileComponents();

    fixture = TestBed.createComponent(ModalEditarItemTraspasoPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
