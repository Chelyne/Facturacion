import { Component, OnInit } from '@angular/core';
import { MenuController} from '@ionic/angular';
import { DataBaseService } from 'src/app/services/data-base.service';
import { formatearDateTime } from 'src/app/global/funciones-globales';

@Component({
  selector: 'app-historial-clinico',
  templateUrl: './historial-clinico.page.html',
  styleUrls: ['./historial-clinico.page.scss'],
})
export class HistorialClinicoPage implements OnInit {
  // textoBuscar = '';
  sinDatos: boolean;
  dataPaciente;
  constructor(
    private menuCtrl: MenuController,
    private dataApi: DataBaseService,
    ) {}

  ngOnInit() {
    this.menuCtrl.enable(true);
  }
   buscarPaciente(event) {
    const texto = event.target.value;
    // this.textoBuscar = texto;
    // console.log(this.textoBuscar);
    // buscar en base de datos
    this.getDataPaciente(texto);

  }
  getDataPaciente(dniPaciente: string) {
    this.dataPaciente = [];
    this.dataApi.obtenerHistorialPaciente(dniPaciente).subscribe( data => {
      console.log(data);
      if (data.length) {
        this.dataPaciente = data;
        this.sinDatos = false;
        // console.log(this.dataProducto);
      } else {
        this.sinDatos = true;
      }
    });
  }

}
