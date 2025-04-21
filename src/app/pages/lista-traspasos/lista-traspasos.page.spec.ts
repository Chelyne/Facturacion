import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';

import { ListaTraspasosPage } from './lista-traspasos.page';

describe('ListaTraspasosPage', () => {
  let component: ListaTraspasosPage;
  let fixture: ComponentFixture<ListaTraspasosPage>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ListaTraspasosPage ],
      imports: [IonicModule.forRoot()]
    }).compileComponents();

    fixture = TestBed.createComponent(ListaTraspasosPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
