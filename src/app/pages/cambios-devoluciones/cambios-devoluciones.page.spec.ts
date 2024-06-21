import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';

import { CambiosDevolucionesPage } from './cambios-devoluciones.page';

describe('CambiosDevolucionesPage', () => {
  let component: CambiosDevolucionesPage;
  let fixture: ComponentFixture<CambiosDevolucionesPage>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ CambiosDevolucionesPage ],
      imports: [IonicModule.forRoot()]
    }).compileComponents();

    fixture = TestBed.createComponent(CambiosDevolucionesPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
