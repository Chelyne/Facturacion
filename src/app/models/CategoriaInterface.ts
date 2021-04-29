export interface CategoriaInterface {
    id?: string;
    img?: string;
    categoria?: string;
    letraCategoria?: string;
    correlacionCategoria?: number;
    fechaTimeRegistro?: string|{seconds?: number, nanoseconds?: number }|Date;
}
