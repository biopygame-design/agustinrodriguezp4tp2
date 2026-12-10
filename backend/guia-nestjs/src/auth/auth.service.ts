
import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  NotFoundException
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import { Usuario } from '../usuarios/usuario.schema';
import { CreateUsuariosDto } from '../usuarios/dto/create-usuarios.dto/create-usuarios.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(Usuario.name)
    private readonly usuarioModel: Model<Usuario>,
    private readonly jwtService: JwtService,
  ) {}

  async crear(datos: CreateUsuariosDto, imagenUrl?: string) {
    const passwordPlana =
      datos.contrasena || (datos as any).password;

    if (!passwordPlana) {
      throw new BadRequestException(
        'La contraseña es obligatoria para el registro'
      );
    }

    const usuarioExistente = await this.usuarioModel.findOne({
      $or: [
        { correo: datos.correo.trim().toLowerCase() },
        { nombre_usuario: datos.nombre_usuario.trim().toLowerCase() }
      ]
    });

    if (usuarioExistente) {
      throw new BadRequestException(
        'El correo o el nombre de usuario ya están registrados'
      );
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(passwordPlana, salt);

    const nuevoUsuario = new this.usuarioModel({
      nombre: datos.nombre.trim(),
      apellido: datos.apellido.trim(),
      correo: datos.correo.trim().toLowerCase(),
      nombre_usuario: datos.nombre_usuario.trim().toLowerCase(),
      contrasena: hashedPassword,
      fecha_nacimiento: datos.fecha_nacimiento,
      descripcion_breve: datos.descripcion_breve || '',
      imagenPerfil: imagenUrl || datos.imagenPerfil || '',
      rol: 'usuario',
      cantidadIniciosSesion: 0
    });

    await nuevoUsuario.save();

    const usuarioObj = nuevoUsuario.toObject();
    const { contrasena, ...resto } = usuarioObj;

    const payload = {
      sub: resto._id,
      correo: resto.correo,
      nombre_usuario: resto.nombre_usuario,
      rol: resto.rol || 'usuario'
    };

    const token = await this.jwtService.signAsync(payload, {
      expiresIn: '3m'
    });

    return {
      mensaje: 'Usuario creado con éxito',
      token,
      usuario: resto
    };
  }

  async crearDesdeAdmin(
    adminId: string,
    datos: CreateUsuariosDto,
    imagenUrl?: string
  ) {
    await this.verificarAdmin(adminId);

    const passwordPlana =
      datos.contrasena || (datos as any).password;

    if (!passwordPlana) {
      throw new BadRequestException(
        'La contraseña es obligatoria'
      );
    }

    if (!['usuario', 'admin'].includes(datos.rol || 'usuario')) {
      throw new BadRequestException('Rol no válido');
    }

    const usuarioExistente = await this.usuarioModel.findOne({
      $or: [
        { correo: datos.correo.trim().toLowerCase() },
        { nombre_usuario: datos.nombre_usuario.trim().toLowerCase() }
      ]
    });

    if (usuarioExistente) {
      throw new BadRequestException(
        'El correo o nombre de usuario ya están registrados'
      );
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(passwordPlana, salt);

    const nuevoUsuario = new this.usuarioModel({
      nombre: datos.nombre.trim(),
      apellido: datos.apellido.trim(),
      correo: datos.correo.trim().toLowerCase(),
      nombre_usuario: datos.nombre_usuario.trim().toLowerCase(),
      contrasena: hashedPassword,
      fecha_nacimiento: datos.fecha_nacimiento,
      descripcion_breve: datos.descripcion_breve || '',
      imagenPerfil: imagenUrl || '',
      rol: datos.rol || 'usuario',
      activo: true,
      cantidadIniciosSesion: 0
    });

    await nuevoUsuario.save();

    const usuarioObj = nuevoUsuario.toObject();
    const { contrasena, ...usuarioSinPassword } = usuarioObj;

    return {
      mensaje: 'Usuario creado correctamente',
      usuario: usuarioSinPassword
    };
  }

  async login(
    identificador: string,
    contrasenaPlana: string
  ) {
    if (!identificador?.trim() || !contrasenaPlana) {
      throw new BadRequestException(
        'Ingresá tu correo electrónico o nombre de usuario y tu contraseña.'
      );
    }

    const dato = identificador.trim().toLowerCase();

    let usuario = await this.usuarioModel.findOne({
      correo: dato
    });

    if (!usuario) {
      usuario = await this.usuarioModel.findOne({
        nombre_usuario: dato
      });
    }

    if (!usuario) {
      if (dato.includes('@')) {
        throw new UnauthorizedException(
          'No encontramos ninguna cuenta registrada con ese correo electrónico.'
        );
      }

      throw new UnauthorizedException(
        'No encontramos ese nombre de usuario. Verificá que esté escrito correctamente.'
      );
    }

    if (usuario.activo === false) {
      throw new ForbiddenException(
        'Tu cuenta está deshabilitada. Contactá a un administrador.'
      );
    }

    const esPasswordValida = await bcrypt.compare(
      contrasenaPlana,
      usuario.contrasena
    );

    if (!esPasswordValida) {
      throw new UnauthorizedException(
        'La contraseña que ingresaste es incorrecta. Verificá e intentá nuevamente.'
      );
    }

    // Incrementar los inicios de sesión exitosos
    const usuarioActualizado = await this.usuarioModel.findByIdAndUpdate(
      usuario._id,
      {
        $inc: {
          cantidadIniciosSesion: 1
        }
      },
      {
        new: true
      }
    );

    if (!usuarioActualizado) {
      throw new NotFoundException(
        'No se pudo actualizar el usuario'
      );
    }

    // Preparar datos sin contraseña
    const usuarioObj = usuarioActualizado.toObject();
    const { contrasena, ...resto } = usuarioObj;

    const payload = {
      sub: resto._id,
      correo: resto.correo,
      nombre_usuario: resto.nombre_usuario,
      rol: resto.rol || 'usuario'
    };

    const token = await this.jwtService.signAsync(payload, {
      expiresIn: '3m'
    });

    return {
      mensaje: '¡Bienvenido! Iniciaste sesión correctamente.',
      token,
      usuario: resto
    };
  }

  async refrescarToken(usuarioPayload: any) {
    const payload = {
      sub: usuarioPayload.sub,
      correo: usuarioPayload.correo,
      nombre_usuario: usuarioPayload.nombre_usuario,
      rol: usuarioPayload.rol
    };

    const nuevoToken = await this.jwtService.signAsync(payload, {
      expiresIn: '3m'
    });

    return {
      token: nuevoToken
    };
  }

  async actualizarPerfil(
    userId: string,
    datos: any,
    imagen?: string
  ) {
    const usuario = await this.usuarioModel.findById(userId);

    if (!usuario) {
      throw new BadRequestException('Usuario no encontrado');
    }

    const camposPermitidos = [
      'nombre',
      'apellido',
      'correo',
      'nombre_usuario',
      'fecha_nacimiento',
      'descripcion_breve'
    ];

    for (const campo of camposPermitidos) {
      if (datos[campo] !== undefined) {
        const valor = datos[campo];

        if (typeof valor === 'string') {
          (usuario as any)[campo] =
            ['correo', 'nombre_usuario'].includes(campo)
              ? valor.trim().toLowerCase()
              : valor.trim();
        }
      }
    }

    const existente = await this.usuarioModel.findOne({
      _id: { $ne: usuario._id },
      $or: [
        { correo: usuario.correo },
        { nombre_usuario: usuario.nombre_usuario }
      ]
    });

    if (existente) {
      throw new BadRequestException(
        'El correo o nombre de usuario ya está registrado'
      );
    }

    if (imagen) {
      usuario.imagenPerfil = imagen;
    }

    await usuario.save();

    const usuarioObj = usuario.toObject();
    const { contrasena, ...usuarioSinPassword } = usuarioObj;

    return {
      mensaje: 'Perfil actualizado correctamente',
      usuario: usuarioSinPassword
    };
  }

  private async verificarAdmin(usuarioId: string) {
    if (!Types.ObjectId.isValid(usuarioId)) {
      throw new UnauthorizedException('Usuario inválido');
    }

    const usuario = await this.usuarioModel.findById(usuarioId);

    if (!usuario || usuario.rol !== 'admin') {
      throw new ForbiddenException(
        'No tenés permisos de administrador'
      );
    }

    return usuario;
  }

  async listarUsuarios(adminId: string) {
    await this.verificarAdmin(adminId);

    return await this.usuarioModel
      .find()
      .select('-contrasena')
      .sort({ nombre: 1 });
  }
  async estadisticasIniciosSesion(adminId: string) {
  await this.verificarAdmin(adminId);

  const usuarios = await this.usuarioModel
    .find()
    .select('nombre apellido correo nombre_usuario rol cantidadIniciosSesion')
    .sort({ cantidadIniciosSesion: -1 });

  return usuarios.map(usuario => ({
    _id: usuario._id,
    nombre: usuario.nombre,
    apellido: usuario.apellido,
    correo: usuario.correo,
    nombre_usuario: usuario.nombre_usuario,
    rol: usuario.rol,
    cantidadIniciosSesion: usuario.cantidadIniciosSesion || 0
  }));
}

  async cambiarRol(
    adminId: string,
    usuarioId: string,
    rol: string
  ) {
    await this.verificarAdmin(adminId);

    if (!Types.ObjectId.isValid(usuarioId)) {
      throw new BadRequestException('ID de usuario inválido');
    }

    if (!['usuario', 'admin'].includes(rol)) {
      throw new BadRequestException('Rol no válido');
    }

    if (adminId === usuarioId) {
      throw new BadRequestException(
        'No podés modificar tu propio rol desde este panel'
      );
    }

    const usuario = await this.usuarioModel.findById(usuarioId);

    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }

    if (usuario.rol === 'admin' && rol === 'usuario') {
      const cantidadAdmins = await this.usuarioModel.countDocuments({
        rol: 'admin'
      });

      if (cantidadAdmins <= 1) {
        throw new BadRequestException(
          'No podés quitar el rol al último administrador'
        );
      }
    }

    usuario.rol = rol;
    await usuario.save();

    return {
      mensaje: 'Rol actualizado correctamente',
      usuario: {
        _id: usuario._id,
        nombre: usuario.nombre,
        nombre_usuario: usuario.nombre_usuario,
        rol: usuario.rol
      }
    };
  }

  async deshabilitarUsuario(
    adminId: string,
    usuarioId: string
  ) {
    await this.verificarAdmin(adminId);

    if (!Types.ObjectId.isValid(usuarioId)) {
      throw new BadRequestException('ID de usuario inválido');
    }

    if (adminId === usuarioId) {
      throw new BadRequestException(
        'No podés deshabilitar tu propia cuenta'
      );
    }

    const usuario = await this.usuarioModel.findById(usuarioId);

    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }

    if (usuario.activo === false) {
      throw new BadRequestException(
        'El usuario ya está deshabilitado'
      );
    }

    if (usuario.rol === 'admin') {
      const cantidadAdminsActivos =
        await this.usuarioModel.countDocuments({
          rol: 'admin',
          activo: { $ne: false }
        });

      if (cantidadAdminsActivos <= 1) {
        throw new BadRequestException(
          'No podés deshabilitar al último administrador'
        );
      }
    }

    usuario.activo = false;
    await usuario.save();

    return {
      mensaje: 'Usuario deshabilitado correctamente',
      usuario: {
        _id: usuario._id,
        nombre: usuario.nombre,
        nombre_usuario: usuario.nombre_usuario,
        rol: usuario.rol,
        activo: usuario.activo
      }
    };
  }

  async activarUsuario(
    adminId: string,
    usuarioId: string
  ) {
    await this.verificarAdmin(adminId);

    if (!Types.ObjectId.isValid(usuarioId)) {
      throw new BadRequestException('ID de usuario inválido');
    }

    const usuario = await this.usuarioModel.findById(usuarioId);

    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }

    if (usuario.activo !== false) {
      throw new BadRequestException(
        'El usuario ya está habilitado'
      );
    }

    usuario.activo = true;
    await usuario.save();

    return {
      mensaje: 'Usuario reactivado correctamente',
      usuario: {
        _id: usuario._id,
        nombre: usuario.nombre,
        nombre_usuario: usuario.nombre_usuario,
        rol: usuario.rol,
        activo: usuario.activo
      }
    };
  }
}
