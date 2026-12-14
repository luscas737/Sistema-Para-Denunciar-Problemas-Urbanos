import { Body, Controller, Delete, Get, Post, Req, Res, UnauthorizedException, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { ApiCookieAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { SessaoGuard, RequisicaoComUsuario } from './sessao.guard';
import { UsuarioLogado } from './sessao.service';
import { SessaoService } from './sessao.service';
import { UsuariosService } from '../usuarios/usuarios.service';
import { LoginDto } from './dto/login.dto';
import { TipoUsuario } from '../common/tipos-usuario';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { Administrador } from '../usuarios/entities/administrador.entity';
import { Atendente } from '../usuarios/entities/atendente.entity';
import { Cidadao } from '../usuarios/entities/cidadao.entity';

class UsuarioSessaoDto {
  id: string;
  tipo: TipoUsuario;
  nome: string;
  email: string;
  telefone: string | null;
  ativo: boolean;
}

class LoginRespostaDto {
  message: string;
  usuario: UsuarioSessaoDto;
}

class MensagemRespostaDto {
  message: string;
}

function cookiesSeguros(): Record<string, unknown> {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    signed: true,
  };
}

@ApiTags('sessao')
@ApiCookieAuth()
@Controller('sessao')
@UseGuards(ThrottlerGuard)
export class SessaoController {
  constructor(
    private readonly sessao: SessaoService,
    private readonly usuarios: UsuariosService
  ) {}

  @Post()
  @Throttle({ entrar: { ttl: 60000, limit: 5 } })
  @UseGuards(ThrottlerGuard)
  @ApiOperation({
    summary: 'Login do usuário',
    description: 'Valida e-mail e senha e, se corretos, cria uma sessão armazenada em cookie httpOnly assinado.',
  })
  @ApiResponse({
    status: 200,
    type: LoginRespostaDto,
    description: 'Login realizado com sucesso',
  })
  @ApiResponse({ status: 401, description: 'E-mail ou senha inválidos' })
  async entrar(@Body() dto: LoginDto, @Res({ passthrough: true }) resposta: Response): Promise<LoginRespostaDto> {
    const usuario = await this.usuarios.validarCredenciais(dto.email, dto.senha);
    if (!usuario) {
      throw new UnauthorizedException({ message: 'E-mail ou senha inválidos.' });
    }

    const token = this.sessao.criarSessao(usuario);
    resposta.cookie(this.sessao.obterNomeCookie(), token, {
      ...cookiesSeguros(),
      maxAge: this.sessao.obterTtl(),
    });

    const logado: UsuarioSessaoDto = {
      id: usuario.id,
      tipo: this.tipoDe(usuario),
      nome: usuario.nome,
      email: usuario.email,
      telefone: usuario.telefone,
      ativo: usuario.ativo,
    };
    return { message: 'Login realizado com sucesso.', usuario: logado };
  }

  @Get()
  @UseGuards(SessaoGuard)
  @ApiOperation({
    summary: 'Quem sou eu',
    description: 'Retorna os dados do usuário da sessão atual (sem o hash de senha).',
  })
  @ApiResponse({ status: 200, type: UsuarioSessaoDto, description: 'Usuário autenticado' })
  @ApiResponse({ status: 401, description: 'Não autenticado' })
  async quemSouEu(@Req() requisicao: RequisicaoComUsuario): Promise<UsuarioLogado> {
    if (!requisicao.usuario) {
      throw new UnauthorizedException({ message: 'Não autenticado.' });
    }
    return requisicao.usuario;
  }

  @Delete()
  @UseGuards(SessaoGuard)
  @ApiOperation({
    summary: 'Sair',
    description: 'Encerra a sessão atual e remove o cookie de autenticação.',
  })
  @ApiResponse({ status: 200, type: MensagemRespostaDto, description: 'Sessão encerrada' })
  @ApiResponse({ status: 401, description: 'Não autenticado' })
  async sair(
    @Req() requisicao: RequisicaoComUsuario,
    @Res({ passthrough: true }) resposta: Response
  ): Promise<MensagemRespostaDto> {
    const token = requisicao.signedCookies?.session_id;
    if (token) {
      this.sessao.removerSessao(token);
    }
    resposta.clearCookie(this.sessao.obterNomeCookie(), cookiesSeguros());
    return { message: 'Sessão encerrada com sucesso.' };
  }

  private tipoDe(usuario: Usuario): TipoUsuario {
    if (usuario instanceof Administrador) return TipoUsuario.ADMINISTRADOR;
    if (usuario instanceof Atendente) return TipoUsuario.ATENDENTE;
    if (usuario instanceof Cidadao) return TipoUsuario.CIDADAO;
    return TipoUsuario.CIDADAO;
  }
}
