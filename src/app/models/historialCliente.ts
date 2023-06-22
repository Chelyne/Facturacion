export interface HistorialClienteInterface {
    dniCliente?: string;
    nombreCliente?: string;
    celularCliente?: string;
    fechaAtencion?: any;
    dniVendedor?: string;
    nombreVendedor?: string;
    montoNeto?: number;
    adelanto?: number;
    productos?: ProductosHistorialCliente[];
    dataConsulta?: {
        tipo?: string;
        luna?: string;
        montura?: string
        medida?: {
          esferaOD?: string;
          cilindroOD?: string;
          dipOD?: string
          ejeOD?: string;
          esferaOI?: string;
          cilindroOI?: string;
          dipOI?: string;
          ejeOI?: string;
          add?: string;
        },
        fechaEntrega?: string;

    };
    listaRegalo?: ProductosHistorialCliente[];
    nombreDespacho?: string;    
    tipoPago?: string;
}
export interface ProductosHistorialCliente{
    cantidad?: number;
    medida?: string;
    nombreProducto?: string;
    tipoProducto?: string;
    subCategoriaProducto?: string;
    totalxprod?: number;
    precio?: number;
    regalo?: boolean;
}
