import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { SessaoService } from './sessao.service';
import { UsuarioLogado } from './sessao.service';

export interface RequisicaoComUsuario extends Request {
  usuario?: UsuarioLogado;
}

@Injectable()
export class SessaoGuard implements CanActivate {
  constructor(private readonly sessao: SessaoService) {}

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    const requisicao = contexto.switchToHttp().getRequest<RequisicaoComUsuario>();
    const token = this.obterToken(requisicao);

    if (!token) {
      throw new UnauthorizedException({
        message: 'Não há sessão ativa. Faça login em POST /api/sessao.',
      });
    }

    const usuario = await this.sessao.obterUsuarioLogado(token);
    if (!usuario) {
      throw new UnauthorizedException({
        message: 'Sessão inválida ou expirada. Faça login novamente.',
      });
    }

    requisicao.usuario = usuario;
    return true;
  }

  private obterToken(requisicao: Request): string | undefined {
    const cookies = (requisicao as any).signedCookies ?? {};
    const token = cookies.session_id ?? requisicao.cookies?.session_id;
    return token || undefined;
  }
}
