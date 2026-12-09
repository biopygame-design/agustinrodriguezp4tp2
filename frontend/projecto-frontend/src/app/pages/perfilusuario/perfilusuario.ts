
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { TarjetaPublicaciones } from '../../features/publicaciones/tarjeta.publicaciones/tarjeta-publicaciones';
import { AuthService } from '../../core/service/authservice/authservice';

@Component({
  selector: 'app-perfil-usuario',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    TarjetaPublicaciones
  ],
  templateUrl: './perfilusuario.html',
  styleUrl: './perfilusuario.css'
})
export class PerfilUsuarioComponent implements OnInit {

  private route = inject(ActivatedRoute);
  private http = inject(HttpClient);
  private authService = inject(AuthService);

  usuarioData = signal<any>(null);
  publicaciones = signal<any[]>([]);
  isLoading = signal<boolean>(true);

  idUsuarioActual = '';

  private apiUrl = 'https://agustinrodriguezp4tp2.onrender.com/api/publicaciones';

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');

      if (id) {
        this.cargarPerfil(id);
        this.registrarVisitaSiCorresponde(id);
      }
    });
  }

  registrarVisitaSiCorresponde(perfilVisitadoId: string): void {
    const usuario = this.authService.currentUserData();

    const visitanteId = usuario?._id || usuario?.id;

    // No registrar si no hay sesión o si visita su propio perfil.
    if (!visitanteId || visitanteId === perfilVisitadoId) {
      return;
    }

    const token = localStorage.getItem('token');

    if (!token) {
      return;
    }

    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`
    });

    this.http.post(
      `${this.apiUrl}/perfil/${perfilVisitadoId}/visita`,
      {},
      { headers }
    ).subscribe({
      next: response => {
        console.log('Visita registrada:', response);
      },
      error: error => {
        console.error('Error al registrar visita:', error);
      }
    });
  }

  cargarPerfil(id: string): void {
    this.idUsuarioActual = id;
    this.isLoading.set(true);

    this.http.get<any>(
      `${this.apiUrl}/perfil/${id}`
    ).subscribe({
      next: response => {
        this.usuarioData.set(response.usuario);
        this.publicaciones.set(response.publicaciones || []);
        this.isLoading.set(false);
      },
      error: error => {
        console.error('Error al cargar perfil:', error);
        this.usuarioData.set(null);
        this.publicaciones.set([]);
        this.isLoading.set(false);
      }
    });
  }
}
