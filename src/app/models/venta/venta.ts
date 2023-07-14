import { CDRInterface } from '../api-peru/cdr-interface';
import { ClienteInterface } from '../cliente-interface';
import { ItemDeVentaInterface } from './item-de-venta';
import { AdmiInterface } from '../AdmiInterface';


export interface VentaInterface {
    paginaAnterior?: string;
    idVenta?: string;
    fechaEmision?: string|{seconds?: number, nanoseconds?: number }|Date;
    tipoComprobante?: string;
    serieComprobante?: string;
    numeroComprobante?: string;
    cliente?: ClienteInterface;
    vendedor?: AdmiInterface;
    idListaProductos?: string;
    listaItemsDeVenta?: ItemDeVentaInterface[];
    enviado?: boolean; // true o false
    cdrStatus?: string; // ? NOTE: Este item esta en el cdr ya no se usa
    cdr?: CDRInterface;
    bolsa?: boolean;
    porCobrar?: boolean;
    canjeComprobante?: boolean;
    motivoCanje?: string;
    cantidadBolsa?: number;
    tipoPago?: string;
    totalPagarVenta?: number; /** importe obtenido en la venta */
    totalSinAdelanto?: number; /** cundo pagan una venta reservada */
    descuentoVenta?: number; /** diferencia MontoNeto - totalPagarVenta */
    montoNeto?: number; /** Sumatoria de totales de items de venta */
    igv?: number; /** totalPagarVenta - montoBase */
    montoBase?: number; /** 1.18*totalPagarVenta */
    estadoVenta?: 'registrado' | 'anulado' | 'enviado'; // string
    montoPagado?: number; /** Monto con el que pago el cliente */
    // cdrAnulado?: CDRInterface;
    // fechaDeAnulacion?: string|{seconds?: number, nanoseconds?: number }|Date;
    cdrAnulado?: CDRAnuladoInteface;
    idCajaChica?: string;
    extra?: {adelanto: number, id: string, evento: 'reservar' | 'fiar'};
    generado?: boolean;
    dataConsulta?: any;
    listaRegalo?: any[];
    usuarioDespacho?: any;
}

export interface CDRAnuladoInteface {
    cdr?: CDRInterface;
    fechaDeAnulacion?: string|{seconds?: number, nanoseconds?: number }|Date;
    serie?: string;
    correlacion?: number;
}



