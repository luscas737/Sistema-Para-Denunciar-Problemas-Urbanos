import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { RequisicaoComUsuario } from './sessao.guard';

export const UsuarioLogado = createParamDecorator((_dados: unknown, contexto: ExecutionContext) => {
  const requisicao = contexto.switchToHttp().getRequest<RequisicaoComUsuario>();
  return requisicao.usuario;
});
