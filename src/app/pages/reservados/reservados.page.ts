import { Component, OnInit } from '@angular/core';
import { MenuController, ModalController } from '@ionic/angular';
import { DataBaseService } from '../../services/data-base.service';
import { StorageService } from '../../services/storage.service';
import { ModalReservaFiadoPage } from '../../modals/modal-reserva-fiado/modal-reserva-fiado.page';
import { formatearDateTime } from '../../global/funciones-globales';
import { ConfirmarVentaService } from '../../services/confirmar-venta.service';
import { Router } from '@angular/router';
import { VentaInterface } from '../../models/venta/venta';
import { CajaChicaInterface } from '../../models/CajaChica';
import { GlobalService } from '../../global/global.service';

@Component({
  selector: 'app-reservados',
  templateUrl: './reservados.page.html',
  styleUrls: ['./reservados.page.scss'],
})
export class ReservadosPage implements OnInit {
  sede =  this.storage.datosAdmi.sede.toLocaleLowerCase();
  listaReservas = [];
  sinDatos;
  cajaChica = false;
  datosCaja: CajaChicaInterface;
  constructor(private menuCtrl: MenuController,
              private dataApi: DataBaseService,
              private storage: StorageService,
              private modalCtlr: ModalController,
              private confirmarVentaServ: ConfirmarVentaService,
              private router: Router,
              private servGlobal: GlobalService) {
    this.menuCtrl.enable(true);
   }

  ngOnInit() {
    this.consultaReservados();
  }

  ionViewDidEnter() {
    this.dataApi.validarCajaChicaVendedor('Aperturado', this.storage.datosAdmi.dni).then(data => {
      console.log('CAJA Chica, ', data);
      if (data && data.length) {
        this.cajaChica = true;
        this.datosCaja = data[0];
      } else {
        this.cajaChica = false;
      }
    });
  }

  consultaReservados() {
    this.dataApi.obtenerReservasFiados(this.sede, 'reservar').subscribe(datos => {
      console.log(datos);
      if (datos.length) {
        this.listaReservas = datos;
        this.formatearFechas();
        this.sinDatos = false;
      } else {
        this.sinDatos = true;
      }
    });
  }

  formatearFechas() {
    this.listaReservas.forEach(element => {
      element.fecha = formatearDateTime('DD/MM/YYYY HH:mm', element.fecha);
    });
  }

  async modalReservaFiado(datos: any){
    const modal =  await this.modalCtlr.create({
      component: ModalReservaFiadoPage,
      componentProps: {
        dataModal: {
          evento: 'reservar',
          cliente: datos.cliente,
          productos: datos.productos,
          adelanto: datos.adelanto,
          readonly: true
        }
      }
    });
    return await modal.present();
  }

  calcularTotalGeneral(array: []) {
    let totalGeneral = 0;
    array.forEach((producto: any) => {
      totalGeneral += producto.totalxprod;
    });
    return totalGeneral;
  }

  CrearItemDeVentas(item): any{
    return {
      cliente: item.cliente,
      listaItemsDeVenta: item.productos,
      montoNeto: this.calcularTotalGeneral(item.productos),
      extra: {
        adelanto: item.adelanto,
        id: item.id,
        evento: 'reservar'
      },
      idCajaChica: this.datosCaja.id
    };
  }

  irPagar(item: any) {
    if (this.cajaChica) {
      this.confirmarVentaServ.setVenta(this.CrearItemDeVentas(item));
      this.router.navigate(['/confirmar-venta']);
    } else {
      this.servGlobal.presentToast('Aperture su caja chica para realizar el pago.');
    }
  }

}
