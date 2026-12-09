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

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Publicacion.name, schema: PublicacionSchema },
      { name: Usuario.name, schema: UsuarioSchema },
      { name: VisitaPerfil.name, schema: VisitaPerfilSchema }
    ]),
  ],
  controllers: [PublicacionesController],
  providers: [PublicacionesService],
})
export class PublicacionesModule {}