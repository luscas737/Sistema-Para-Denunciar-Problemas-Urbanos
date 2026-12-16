import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as crypto from 'crypto';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { Administrador } from '../usuarios/entities/administrador.entity';
import { Atendente } from '../usuarios/entities/atendente.entity';
import { Cidadao } from '../usuarios/entities/cidadao.entity';
import { UsuariosService } from '../usuarios/usuarios.service';
import { TipoUsuario } from '../common/tipos-usuario';
import { Sessao } from './sessao.entity';

export interface SessaoDados {
  usuarioId: string;
  tipo: TipoUsuario;
}

export interface UsuarioLogado {
  id: string;
  tipo: TipoUsuario;
  nome: string;
  email: string;
  telefone: string | null;
  ativo: boolean;
}

const COOKIE_NOME = 'session_id';

@Injectable()
export class SessaoService {
  private readonly logger = new Logger(SessaoService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly usuarios: UsuariosService,
    @InjectRepository(Sessao)
    private readonly sessoes: Repository<Sessao>
  ) {}

  obterTtl(): number {
    return Number(this.config.get('SESSION_TTL', '28800000'));
  }

  /** Cria uma sessão persistida no banco e retorna seu token. */
  async criarSessao(usuario: Usuario): Promise<string> {
    const token = crypto.randomBytes(32).toString('hex');
    const sessao = this.sessoes.create({
      token,
      usuarioId: usuario.id,
      expiraEm: new Date(Date.now() + this.obterTtl()),
    });
    await this.sessoes.save(sessao);
    this.logger.log(`Sessão criada para o usuário ${usuario.id}.`);
    return token;
  }

  /** Valida o token e remove do banco sessões expiradas. */
  async validarSessao(token: string): Promise<SessaoDados | null> {
    const sessao = await this.sessoes.findOne({ where: { token } });
    if (!sessao) return null;

    if (sessao.expiraEm.getTime() <= Date.now()) {
      await this.sessoes.delete({ token });
      return null;
    }

    const usuario = await this.usuarios.obterPorId(sessao.usuarioId);
    if (!usuario || !usuario.ativo) {
      await this.sessoes.delete({ token });
      return null;
    }

    return { usuarioId: sessao.usuarioId, tipo: this.tipoDe(usuario) };
  }

  /** Remove a sessão associada ao token. */
  async removerSessao(token: string): Promise<void> {
    await this.sessoes.delete({ token });
    this.logger.log(`Sessão encerrada (token ${token.slice(0, 8)}...).`);
  }

  async obterUsuarioLogado(token: string): Promise<UsuarioLogado | null> {
    const sessao = await this.validarSessao(token);
    if (!sessao) return null;

    const usuario = await this.usuarios.obterPorId(sessao.usuarioId);
    if (!usuario || !usuario.ativo) {
      await this.sessoes.delete({ token });
      return null;
    }

    return {
      id: usuario.id,
      tipo: this.tipoDe(usuario),
      nome: usuario.nome,
      email: usuario.email,
      telefone: usuario.telefone,
      ativo: usuario.ativo,
    };
  }

  obterNomeCookie(): string {
    return COOKIE_NOME;
  }

  private tipoDe(usuario: Usuario): TipoUsuario {
    if (usuario instanceof Administrador) return TipoUsuario.ADMINISTRADOR;
    if (usuario instanceof Atendente) return TipoUsuario.ATENDENTE;
    if (usuario instanceof Cidadao) return TipoUsuario.CIDADAO;
    return TipoUsuario.CIDADAO;
  }
}
