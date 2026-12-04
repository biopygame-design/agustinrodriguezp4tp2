
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { ImagenUrlPipe } from '../../pipes/imagen-url-pipe';

@Component({
  selector: 'app-perfil-usuario',
  standalone: true,
  imports: [CommonModule, RouterLink, ImagenUrlPipe],
  templateUrl: './perfil-usuario.html',
  styleUrl: './perfil-usuario.css'
})
export class PerfilUsuarioComponent implements OnInit {

  private route = inject(ActivatedRoute);
  private http = inject(HttpClient);

  usuarioData = signal<any>(null);
  publicaciones = signal<any[]>([]);
  isLoading = signal<boolean>(true);

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');

      if (id) {
        this.cargarPerfil(id);
      }
    });
  }

  cargarPerfil(id: string): void {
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
