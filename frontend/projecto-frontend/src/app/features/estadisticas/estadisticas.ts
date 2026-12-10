
import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef,
  NgZone
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BaseChartDirective } from 'ng2-charts';
import {
  ChartConfiguration,
  ChartData,
  Chart,
  registerables
} from 'chart.js';

import { PublicacionesService } from '../../core/service/publicacionservice/publicacionservice';
import { AuthService } from '../../core/service/authservice/authservice';

@Component({
  selector: 'app-estadisticas',
  standalone: true,
  imports: [CommonModule, FormsModule, BaseChartDirective],
  templateUrl: './estadisticas.html',
  styleUrl: './estadisticas.css'
})
export class Estadisticas implements OnInit {

  private publicacionesService = inject(PublicacionesService);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);
  private zone = inject(NgZone);

  fechaInicio = '';
  fechaFin = '';

  cargando = false;
  error = '';

  totalComentarios = 0;

  // PUBLICACIONES POR USUARIO
  publicacionesPorUsuario: ChartData<'bar'> = {
    labels: [],
    datasets: [{
      label: 'Publicaciones',
      data: [],
      backgroundColor: '#3498db'
    }]
  };

  opcionesPublicaciones: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      title: {
        display: true,
        text: 'Publicaciones por usuario'
      }
    }
  };

  // CANTIDAD DE COMENTARIOS
  comentariosTotales: ChartData<'doughnut'> = {
    labels: ['Comentarios'],
    datasets: [{
      data: [0],
      backgroundColor: ['#2ecc71']
    }]
  };

  opcionesComentarios: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom' },
      title: {
        display: true,
        text: 'Cantidad de comentarios'
      }
    }
  };

  // COMENTARIOS POR PUBLICACIÓN
  comentariosPorPublicacion: ChartData<'bar'> = {
    labels: [],
    datasets: [{
      label: 'Comentarios',
      data: [],
      backgroundColor: '#e67e22'
    }]
  };

  opcionesComentariosPublicacion: ChartConfiguration<'bar'>['options'] = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      title: {
        display: true,
        text: 'Comentarios por publicación'
      }
    }
  };

  // INICIOS DE SESIÓN POR USUARIO
  iniciosSesionPorUsuario: ChartData<'bar'> = {
    labels: [],
    datasets: [{
      label: 'Inicios de sesión',
      data: [],
      backgroundColor: '#9b59b6'
    }]
  };

  opcionesIniciosSesion: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      title: {
        display: true,
        text: 'Inicios de sesión por usuario'
      }
    }
  };

  // VISITAS A PERFILES
  visitasPorPerfil: ChartData<'bar'> = {
    labels: [],
    datasets: [{
      label: 'Visitas',
      data: [],
      backgroundColor: '#1abc9c'
    }]
  };

  opcionesVisitas: ChartConfiguration<'bar'>['options'] = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      title: {
        display: true,
        text: 'Visitas recibidas por perfil'
      }
    }
  };

  // ME GUSTA POR DÍA
  likesPorDia: ChartData<'line'> = {
    labels: [],
    datasets: [{
      label: 'Me gusta',
      data: [],
      borderColor: '#e74c3c',
      backgroundColor: 'rgba(231, 76, 60, 0.2)',
      fill: true,
      tension: 0.3
    }]
  };

  opcionesLikes: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom' },
      title: {
        display: true,
        text: 'Me gusta realizados por día'
      }
    }
  };

  constructor() {
    Chart.register(...registerables);
  }

  ngOnInit(): void {
    const hoy = new Date();
    const haceUnMes = new Date();

    haceUnMes.setMonth(haceUnMes.getMonth() - 1);

    this.fechaFin = this.formatearFecha(hoy);
    this.fechaInicio = this.formatearFecha(haceUnMes);

    this.cargarEstadisticas();
  }

  private formatearFecha(fecha: Date): string {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');

    return `${anio}-${mes}-${dia}`;
  }

  cargarEstadisticas(): void {

    if (!this.fechaInicio || !this.fechaFin) {
      this.error = 'Seleccioná ambas fechas';
      return;
    }

    if (this.fechaInicio > this.fechaFin) {
      this.error = 'La fecha inicial no puede ser posterior a la fecha final';
      return;
    }

    this.cargando = true;
    this.error = '';

    let respuestas = 0;
    const totalConsultas = 6;

    const finalizarCarga = () => {
      respuestas++;

      if (respuestas === totalConsultas) {
        this.zone.run(() => {
          this.cargando = false;
          this.cdr.detectChanges();
        });
      }
    };

    // 1. PUBLICACIONES POR USUARIO
    this.publicacionesService
      .obtenerPublicacionesPorUsuario(this.fechaInicio, this.fechaFin)
      .subscribe({
        next: (datos: any[]) => {
          this.publicacionesPorUsuario = {
            labels: datos.map(item =>
              item.usuario?.nombre ||
              item.usuario?.email ||
              'Usuario'
            ),
            datasets: [{
              label: 'Publicaciones',
              data: datos.map(item => item.totalPublicaciones),
              backgroundColor: '#3498db'
            }]
          };

          finalizarCarga();
        },
        error: (err) => {
          console.error('Error publicaciones:', err);
          this.error = 'No se pudieron cargar las publicaciones por usuario';
          finalizarCarga();
        }
      });

    // 2. CANTIDAD DE COMENTARIOS
    this.publicacionesService
      .obtenerCantidadComentarios(this.fechaInicio, this.fechaFin)
      .subscribe({
        next: (datos: any) => {
          this.totalComentarios = datos.totalComentarios || 0;

          this.comentariosTotales = {
            labels: ['Comentarios registrados'],
            datasets: [{
              data: [this.totalComentarios],
              backgroundColor: ['#2ecc71']
            }]
          };

          finalizarCarga();
        },
        error: (err) => {
          console.error('Error comentarios:', err);
          this.error = 'No se pudo cargar la cantidad de comentarios';
          finalizarCarga();
        }
      });

    // 3. COMENTARIOS POR PUBLICACIÓN
    this.publicacionesService
      .obtenerComentariosPorPublicacion(this.fechaInicio, this.fechaFin)
      .subscribe({
        next: (datos: any[]) => {
          this.comentariosPorPublicacion = {
            labels: datos.map(item => item.titulo),
            datasets: [{
              label: 'Comentarios',
              data: datos.map(item => item.totalComentarios),
              backgroundColor: '#e67e22'
            }]
          };

          finalizarCarga();
        },
        error: (err) => {
          console.error('Error comentarios por publicación:', err);
          this.error = 'No se pudieron cargar los comentarios por publicación';
          finalizarCarga();
        }
      });

    // 4. INICIOS DE SESIÓN POR USUARIO
    this.authService.obtenerEstadisticasIniciosSesion().subscribe({
      next: (datos: any[]) => {
        this.iniciosSesionPorUsuario = {
          labels: datos.map(item =>
            item.nombre_usuario || item.nombre || 'Usuario'
          ),
          datasets: [{
            label: 'Inicios de sesión',
            data: datos.map(item => item.cantidadIniciosSesion || 0),
            backgroundColor: '#9b59b6'
          }]
        };

        finalizarCarga();
      },
      error: (err) => {
        console.error('Error inicios de sesión:', err);
        this.error = 'No se pudieron cargar los inicios de sesión';
        finalizarCarga();
      }
    });

    // 5. VISITAS A PERFILES
    this.publicacionesService
      .obtenerVisitasPerfil(this.fechaInicio, this.fechaFin)
      .subscribe({
        next: (datos: any[]) => {
          this.visitasPorPerfil = {
            labels: datos.map(item =>
              item.nombre_usuario ||
              item.nombre ||
              item.usuario?.nombre ||
              'Usuario'
            ),
            datasets: [{
              label: 'Visitas',
              data: datos.map(item =>
                item.totalVisitas || item.total || 0
              ),
              backgroundColor: '#1abc9c'
            }]
          };

          finalizarCarga();
        },
        error: (err) => {
          console.error('Error visitas:', err);
          this.error = 'No se pudieron cargar las visitas a perfiles';
          finalizarCarga();
        }
      });

    // 6. ME GUSTA POR DÍA
    this.publicacionesService
      .obtenerLikesPorDia(this.fechaInicio, this.fechaFin)
      .subscribe({
        next: (datos: any[]) => {
          this.likesPorDia = {
            labels: datos.map(item => item.fecha),
            datasets: [{
              label: 'Me gusta',
              data: datos.map(item => item.totalLikes),
              borderColor: '#e74c3c',
              backgroundColor: 'rgba(231, 76, 60, 0.2)',
              fill: true,
              tension: 0.3
            }]
          };

          finalizarCarga();
        },
        error: (err) => {
          console.error('Error likes por día:', err);
          this.error = 'No se pudieron cargar los Me gusta por día';
          finalizarCarga();
        }
      });

    this.cdr.detectChanges();
  }
}
