import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';

import { TraspasosPage } from './traspasos.page';

describe('TraspasosPage', () => {
  let component: TraspasosPage;
  let fixture: ComponentFixture<TraspasosPage>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ TraspasosPage ],
      imports: [IonicModule.forRoot()]
    }).compileComponents();

    fixture = TestBed.createComponent(TraspasosPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
