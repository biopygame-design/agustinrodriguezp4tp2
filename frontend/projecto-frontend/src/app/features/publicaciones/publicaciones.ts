
import {
  ChangeDetectorRef,
  Component,
  OnInit,
  AfterViewInit,
  OnDestroy,
  ElementRef,
  ViewChild,
  inject
} from '@angular/core';

import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/service/authservice/authservice';
import { PublicacionesService } from '../../core/service/publicacionservice/publicacionservice';
import { TarjetaPublicaciones } from './tarjeta.publicaciones/tarjeta-publicaciones';
import { Resaltar } from '../../shared/directives/resaltar';
import { AutoFocus } from '../../shared/directives/auto-focus';
import { SoloAdmin } from '../../shared/directives/solo-admin';

@Component({
  selector: 'app-publicaciones',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    TarjetaPublicaciones,
    Resaltar,
    AutoFocus,
    SoloAdmin
  ],
  templateUrl: './publicaciones.html',
  styleUrl: './publicaciones.css'
})
export class PublicacionesComponent
  implements OnInit, AfterViewInit, OnDestroy {

  @ViewChild('sentinel')
  sentinel!: ElementRef<HTMLDivElement>;

  authService = inject(AuthService);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private publicacionesService = inject(PublicacionesService);
  private cdr = inject(ChangeDetectorRef);

  posts: any[] = [];
  selectedFile: File | null = null;

  ordenActual: string = 'fecha';

  // Configuración del scroll infinito
  limit: number = 5;
  offset: number = 0;

  cargando: boolean = false;
  hayMasPublicaciones: boolean = true;

  private observer?: IntersectionObserver;

  postForm: FormGroup = this.fb.group({
    titulo: ['', [Validators.required]],
    descripcion: ['', [Validators.required]]
  });

  ngOnInit(): void {
    this.cargarPublicaciones();
  }

  ngAfterViewInit(): void {
    this.observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          this.cargarMasPublicaciones();
        }
      },
      {
        root: null,
        rootMargin: '200px',
        threshold: 0
      }
    );

    if (this.sentinel?.nativeElement) {
      this.observer.observe(this.sentinel.nativeElement);
    }
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  // Carga inicial de publicaciones
  cargarPublicaciones = (): void => {
    this.posts = [];
    this.offset = 0;
    this.hayMasPublicaciones = true;

    this.obtenerPublicaciones(this.limit, 0);
  };

  // Carga automática de las siguientes publicaciones
  cargarMasPublicaciones(): void {
    if (this.cargando || !this.hayMasPublicaciones) {
      return;
    }

    this.obtenerPublicaciones(this.limit, this.offset);
  }

  private obtenerPublicaciones(
    cantidad: number,
    desplazamiento: number
  ): void {

    if (this.cargando) return;

    this.cargando = true;

    this.publicacionesService
      .listarPublicaciones(
        this.ordenActual,
        cantidad,
        desplazamiento
      )
      .subscribe({
        next: (data: any[]) => {

          // Agregamos las publicaciones sin borrar las anteriores
          this.posts = [...this.posts, ...data];

          // Avanzamos según la cantidad realmente recibida
          this.offset += data.length;

          // Si llegaron menos publicaciones que el límite,
          // significa que no quedan más para cargar
          this.hayMasPublicaciones = data.length === cantidad;

          this.cargando = false;
          this.cdr.detectChanges();

          this.reactivarObservador();
        },

        error: (err: any) => {
          console.error('Error al cargar publicaciones:', err);
          this.cargando = false;
          this.cdr.detectChanges();
        }
      });
  }

  // Vuelve a consultar todas las publicaciones que ya estaban cargadas
  recargarPublicaciones(): void {
    const cantidadActual = Math.max(this.posts.length, this.limit);

    this.cargando = true;

    this.publicacionesService
      .listarPublicaciones(
        this.ordenActual,
        cantidadActual,
        0
      )
      .subscribe({
        next: (data: any[]) => {
          this.posts = data;
          this.offset = data.length;
          this.hayMasPublicaciones = data.length === cantidadActual;

          this.cargando = false;
          this.cdr.detectChanges();

          this.reactivarObservador();
        },

        error: (err: any) => {
          console.error('Error al actualizar publicaciones:', err);
          this.cargando = false;
          this.cdr.detectChanges();
        }
      });
  }

  // Reinicia la carga cuando cambia el orden
  cambiarOrden(nuevoOrden: string): void {
    this.ordenActual = nuevoOrden;
    this.cargarPublicaciones();
  }

  private reactivarObservador(): void {
    if (!this.observer || !this.sentinel?.nativeElement) {
      return;
    }

    setTimeout(() => {
      this.observer?.unobserve(this.sentinel.nativeElement);
      this.observer?.observe(this.sentinel.nativeElement);
    });
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];

    if (file) {
      this.selectedFile = file;
    }
  }

  esPublicacionPropia(post: any): boolean {
    const currentUser = this.authService.currentUserData() as {
      _id?: string
    };

    const usuarioId = currentUser?._id;
    const postUserId = post.usuario?._id || post.usuario;

    return usuarioId === postUserId;
  }

  async onLogout(): Promise<void> {
    await this.authService.signOut();
    this.router.navigate(['/login']);
  }

  crearPublicacion(): void {
    if (this.postForm.invalid) return;

    const currentUser = this.authService.currentUserData() as {
      _id?: string
    };

    const usuarioId = currentUser?._id;

    if (!usuarioId) return;

    const formData = new FormData();

    formData.append('titulo', this.postForm.value.titulo);
    formData.append('descripcion', this.postForm.value.descripcion);
    formData.append('usuario', usuarioId);

    if (this.selectedFile) {
      formData.append('imagen', this.selectedFile);
    }

    this.publicacionesService.crearPublicacion(formData).subscribe({
      next: () => {
        this.postForm.reset();
        this.selectedFile = null;

        // Volvemos a consultar desde el principio
        this.cargarPublicaciones();

        this.cdr.detectChanges();
      },

      error: (err: any) => {
        console.error('Error al crear:', err);
      }
    });
  }
}
