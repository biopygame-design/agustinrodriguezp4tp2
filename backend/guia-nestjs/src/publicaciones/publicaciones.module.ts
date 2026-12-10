
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { PublicacionesController } from './publicaciones.controller';
import { PublicacionesService } from './publicaciones.service';

import {
  Publicacion,
  PublicacionSchema
} from './publicaciones.schema';

import {
  Usuario,
  UsuarioSchema
} from '../usuarios/usuario.schema';

import {
  VisitaPerfil,
  VisitaPerfilSchema
} from './visita-perfil.schema/visita-perfil.schema';

import {
  LikeRegistro,
  LikeRegistroSchema
} from './like-registro.schema/like-registro.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Publicacion.name, schema: PublicacionSchema },
      { name: Usuario.name, schema: UsuarioSchema },
      { name: VisitaPerfil.name, schema: VisitaPerfilSchema },
      { name: LikeRegistro.name, schema: LikeRegistroSchema }
    ]),
  ],
  controllers: [PublicacionesController],
  providers: [PublicacionesService],
})
export class PublicacionesModule {}
