import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';

import { ModalMultifocalPage } from './modal-multifocal.page';

describe('ModalMultifocalPage', () => {
  let component: ModalMultifocalPage;
  let fixture: ComponentFixture<ModalMultifocalPage>;

  beforeEach(async(() => {
    TestBed.configureTestingModule({
      declarations: [ ModalMultifocalPage ],
      imports: [IonicModule.forRoot()]
    }).compileComponents();

    fixture = TestBed.createComponent(ModalMultifocalPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
