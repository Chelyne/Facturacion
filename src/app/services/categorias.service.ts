import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class CategoriasService {
  constructor(private http: HttpClient) { }
  getData() {
    return this.http.get('../../assets/data/tooby.json');
  }
  getCategorias() {
    return this.http.get('../../assets/data/categorias.jon');
  }
}
