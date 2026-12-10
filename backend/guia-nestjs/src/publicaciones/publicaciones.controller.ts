
import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseInterceptors,
  UploadedFile,
  Delete,
  Query,
  UseGuards,
  Req,
  Put,
  ForbiddenException
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';

import { PublicacionesService } from './publicaciones.service';
import { CreatePublicacionDto } from './dto/create-publicacion.dto/create-publicacion.dto';
import { AuthGuard } from '../auth/auth-guard';

@Controller('publicaciones')
export class PublicacionesController {
  constructor(private readonly publicacionesService: PublicacionesService) {}

  @Get()
  listar(
    @Query('orden') orden?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    console.log('🔍 Parámetros de paginación -> Limit:', limit, '| Offset:', offset);
    return this.publicacionesService.listar(orden, limit, offset);
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('imagen', {
      storage: diskStorage({
        destination: './uploads',
        filename: (req, file, callback) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          callback(null, uniqueSuffix + extname(file.originalname));
        },
      }),
    }),
  )
  async crear(
    @Body() datos: CreatePublicacionDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const datosFinales = {
      ...datos,
      imagen_publicacion: file ? file.filename : null,
    };

    return await this.publicacionesService.crear(datosFinales);
  }

  // PERFIL DE USUARIO
  @Get('perfil/:id')
  async obtenerPerfil(@Param('id') id: string) {
    return await this.publicacionesService.obtenerPerfilUsuario(id);
  }

  // REGISTRAR VISITA AL PERFIL
  @Post('perfil/:id/visita')
  @UseGuards(AuthGuard)
  async registrarVisita(
    @Param('id') perfilVisitadoId: string,
    @Req() req: any
  ) {
    const visitanteId = req.user.sub || req.user.id || req.user._id;

    return await this.publicacionesService.registrarVisitaPerfil(
      visitanteId,
      perfilVisitadoId
    );
  }

  // ESTADÍSTICAS: PUBLICACIONES POR USUARIO
  @Get('estadisticas/publicaciones-por-usuario')
  @UseGuards(AuthGuard)
  async publicacionesPorUsuario(
    @Query('fechaInicio') fechaInicio: string,
    @Query('fechaFin') fechaFin: string,
    @Req() req: any
  ) {
    await this.validarAdmin(req);

    return this.publicacionesService.estadisticasPublicacionesPorUsuario(
      fechaInicio,
      fechaFin
    );
  }

  // ESTADÍSTICAS: CANTIDAD TOTAL DE COMENTARIOS
  @Get('estadisticas/cantidad-comentarios')
  @UseGuards(AuthGuard)
  async cantidadComentarios(
    @Query('fechaInicio') fechaInicio: string,
    @Query('fechaFin') fechaFin: string,
    @Req() req: any
  ) {
    await this.validarAdmin(req);

    return this.publicacionesService.estadisticasCantidadComentarios(
      fechaInicio,
      fechaFin
    );
  }

  // ESTADÍSTICAS: COMENTARIOS POR PUBLICACIÓN
  @Get('estadisticas/comentarios-por-publicacion')
  @UseGuards(AuthGuard)
  async comentariosPorPublicacion(
    @Query('fechaInicio') fechaInicio: string,
    @Query('fechaFin') fechaFin: string,
    @Req() req: any
  ) {
    await this.validarAdmin(req);

    return this.publicacionesService.estadisticasComentariosPorPublicacion(
      fechaInicio,
      fechaFin
    );
  }

  // ESTADÍSTICAS: VISITAS RECIBIDAS POR PERFIL
  @Get('estadisticas/visitas-perfil')
  @UseGuards(AuthGuard)
  async visitasPerfil(
    @Query('fechaInicio') fechaInicio: string,
    @Query('fechaFin') fechaFin: string,
    @Req() req: any
  ) {
    await this.validarAdmin(req);

    return this.publicacionesService.estadisticasVisitasPerfil(
      fechaInicio,
      fechaFin
    );
  }

  // ESTADÍSTICAS: ME GUSTA POR DÍA
  @Get('estadisticas/likes-por-dia')
  @UseGuards(AuthGuard)
  async likesPorDia(
    @Query('fechaInicio') fechaInicio: string,
    @Query('fechaFin') fechaFin: string,
    @Req() req: any
  ) {
    await this.validarAdmin(req);

    return this.publicacionesService.estadisticasLikesPorDia(
      fechaInicio,
      fechaFin
    );
  }

  // DETALLE DE PUBLICACIÓN
  @Get(':id')
  async obtenerPorId(@Param('id') id: string) {
    return await this.publicacionesService.obtenerPorId(id);
  }

  // COMENTARIOS
  @Get(':id/comentarios')
  async obtenerComentarios(
    @Param('id') id: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return await this.publicacionesService.obtenerComentarios(id, limit, offset);
  }

  @Post(':id/comentarios')
  async agregarComentario(
    @Param('id') id: string,
    @Body('usuarioId') usuarioId: string,
    @Body('texto') texto: string,
  ) {
    return await this.publicacionesService.agregarComentario(id, usuarioId, texto);
  }

  // LIKES
  @Post(':id/like')
  async agregarLike(
    @Param('id') id: string,
    @Body('usuarioId') usuarioId: string
  ) {
    return await this.publicacionesService.agregarLike(id, usuarioId);
  }

  @Delete(':id/like')
  async eliminarLike(
    @Param('id') id: string,
    @Body('usuarioId') usuarioId: string
  ) {
    return await this.publicacionesService.eliminarLike(id, usuarioId);
  }

  // ELIMINAR PUBLICACIÓN
  @Delete(':id')
  async eliminar(
    @Param('id') id: string,
    @Body('usuarioId') usuarioId: string
  ) {
    return await this.publicacionesService.eliminar(id, usuarioId);
  }

  // MODIFICAR COMENTARIO
  @Put(':postId/comentarios/:comentarioId')
  @UseGuards(AuthGuard)
  async actualizarComentario(
    @Param('postId') postId: string,
    @Param('comentarioId') comentarioId: string,
    @Body('texto') texto: string,
    @Req() req: any
  ) {
    const usuarioId = req.user.sub || req.user.id;

    return await this.publicacionesService.modificarComentario(
      postId,
      comentarioId,
      usuarioId,
      texto
    );
  }

  // ELIMINAR COMENTARIO
  @Delete(':postId/comentarios/:comentarioId')
  @UseGuards(AuthGuard)
  async eliminarComentario(
    @Param('postId') postId: string,
    @Param('comentarioId') comentarioId: string,
    @Req() req: any
  ) {
    const usuarioId = req.user.sub || req.user.id;

    return await this.publicacionesService.eliminarComentario(
      postId,
      comentarioId,
      usuarioId
    );
  }

  // VALIDAR ADMINISTRADOR
  private async validarAdmin(req: any) {
    const usuarioId = req.user?.sub || req.user?.id || req.user?._id;

    if (!usuarioId) {
      throw new ForbiddenException('Usuario no autorizado');
    }

    await this.publicacionesService.verificarAdmin(usuarioId);

    return usuarioId;
  }
}
