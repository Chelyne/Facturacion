import { Component, OnInit } from '@angular/core';
import { MenuController } from '@ionic/angular';
import { AuthServiceService } from 'src/app/services/auth-service.service';
import { StorageService } from 'src/app/services/storage.service';

@Component({
  selector: 'app-servicio-suspendido',
  templateUrl: './servicio-suspendido.page.html',
  styleUrls: ['./servicio-suspendido.page.scss'],
})
export class ServicioSuspendidoPage implements OnInit {

  constructor( private authService: AuthServiceService,public storage: StorageService, private menuCtrl: MenuController,) { 
    this.menuCtrl.enable(false);
  }

  ngOnInit() {
  }
    cerrarSesion() {
    this.storage.borrarStorage();
    this.authService.logOut();
  }

}
