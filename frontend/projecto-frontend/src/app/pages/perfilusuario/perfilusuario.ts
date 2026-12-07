
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { TarjetaPublicaciones } from '../../features/publicaciones/tarjeta.publicaciones/tarjeta-publicaciones';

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

  usuarioData = signal<any>(null);
  publicaciones = signal<any[]>([]);
  isLoading = signal<boolean>(true);

  idUsuarioActual = '';

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');

      if (id) {
        this.cargarPerfil(id);
      }
    });
  }

  cargarPerfil(id: string): void {
    this.idUsuarioActual = id;
    this.isLoading.set(true);

    this.http.get<any>(
      `https://agustinrodriguezp4tp2.onrender.com/api/publicaciones/perfil/${id}`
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
