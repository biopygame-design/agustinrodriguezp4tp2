import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class VisitaPerfil extends Document {

  @Prop({
    type: Types.ObjectId,
    ref: 'Usuario',
    required: true
  })
  visitante: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'Usuario',
    required: true
  })
  perfilVisitado: Types.ObjectId;
}

export const VisitaPerfilSchema =
  SchemaFactory.createForClass(VisitaPerfil);