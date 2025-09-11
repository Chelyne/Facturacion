import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';

import { ListaLunasPage } from './lista-lunas.page';

describe('ListaLunasPage', () => {
  let component: ListaLunasPage;
  let fixture: ComponentFixture<ListaLunasPage>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ListaLunasPage ],
      imports: [IonicModule.forRoot()]
    }).compileComponents();

    fixture = TestBed.createComponent(ListaLunasPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
