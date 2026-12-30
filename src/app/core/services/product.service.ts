import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable, catchError, throwError } from "rxjs";
import { environment } from "@environment/environments";
import { SecurityAuthService } from "@core/services/auth.service";
import { Product } from "@/app/models/product.model";
import { map } from 'rxjs/operators';
@Injectable({
  providedIn: "root",
})
export class ProductService {
  private apiUrl = `${environment.apiUrl}/products`;

  constructor(
    private http: HttpClient,
    private authService: SecurityAuthService
  ) { }

  getProductList(): Observable<any> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders().set("Authorization", `Bearer ${token}`);

    return this.http.get(`${this.apiUrl}`, { headers }).pipe(
      catchError((error) => {
        console.error("Error al obtener lista:", error);
        return throwError(() => error);
      })
    );
  }

  /** JL Originals para el panel: incluye los inactivos. */
  getAdminProductListJLO(): Observable<Product[]> {
    return this.getProductList().pipe(
      map((products: Product[]) =>
        products.filter((product) => Number(product.type) === 7)
      )
    );
  }

  updateProduct(id: number, data: any): Observable<any> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders().set("Authorization", `Bearer ${token}`);

    return this.http.put(`${this.apiUrl}/${id}`, data, { headers }).pipe(
      catchError((error) => {
        console.error("Error al actualizar la miembro evento:", error);
        return throwError(() => error);
      })
    );
  }

  postProduct(data: any): Observable<any> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders()
      .set("Authorization", `Bearer ${token}`)
      .set("Content-Type", "application/json");

    return this.http.post(`${this.apiUrl}`, data, { headers }).pipe(
      catchError((error) => {
        console.error("Error al registrar una nuevo producto:", error);
        return throwError(() => error);
      })
    );
  }

  deleteProduct(id: number): Observable<any> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders().set("Authorization", `Bearer ${token}`);

    return this.http.delete(`${this.apiUrl}/${id}`, { headers }).pipe(
      catchError((error) => {
        console.error("Error al eliminar producto:", error);
        return throwError(() => error);
      })
    );
  }



  getPublicProductList(): Observable<Product[]> {
    return this.http.get<Product[]>(
      `${this.apiUrl}/public-products`
    ).pipe(
      map(products =>
        products.filter(product => Number(product.type) !== 7)
      ),
      catchError(error => {
        console.error("Error al obtener productos:", error);
        return throwError(() => error);
      })
    );
  }

  getPublicProductListJLO(): Observable<Product[]> {
    return this.http.get<Product[]>(
      `${this.apiUrl}/public-products-jlo`
    ).pipe(
      map(products => products.filter(product => product.status)),
      catchError(error => {
        console.error("Error al obtener productos JLO:", error);
        return throwError(() => error);
      })
    );
  }


}
