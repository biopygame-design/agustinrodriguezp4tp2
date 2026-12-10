
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class LikeRegistro extends Document {
  @Prop({
    type: Types.ObjectId,
    ref: 'Usuario',
    required: true
  })
  usuario: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'Publicacion',
    required: true
  })
  publicacion: Types.ObjectId;
}

export const LikeRegistroSchema =
  SchemaFactory.createForClass(LikeRegistro);
