import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RequisicaoComUsuario } from '../../sessao/sessao.guard';
import { TipoUsuario } from '../tipos-usuario';
import { TIPOS_PERMITIDOS_KEY } from '../decorators/tipos-usuario.decorator';

export const CABECALHO_TIPO_USUARIO = 'x-tipo-usuario';
export const CABECALHO_USUARIO_ID = 'x-usuario-id';

@Injectable()
export class TipoUsuarioGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    const permitidos = this.reflector.getAllAndOverride<TipoUsuario[]>(TIPOS_PERMITIDOS_KEY, [
      contexto.getHandler(),
      contexto.getClass(),
    ]);

    const requisicao = contexto.switchToHttp().getRequest<RequisicaoComUsuario>();
    const usuario = requisicao.usuario;

    // Sem sessão ativa: permite apenas se não há restrição de papel (público).
    // Se há @TiposPermitidos, exige autenticação.
    if (!usuario) {
      if (!permitidos || permitidos.length === 0) return true;
      throw new UnauthorizedException({
        message: 'Não há sessão ativa. Faça login em POST /api/sessao.',
      });
    }

    if (!permitidos || permitidos.length === 0) return true;

    const tipo = usuario.tipo;

    if (!permitidos.includes(tipo as TipoUsuario)) {
      throw new ForbiddenException({
        message: `Acesso permitido apenas para: ${permitidos.join(', ')}.`,
      });
    }
    return true;
  }
}
