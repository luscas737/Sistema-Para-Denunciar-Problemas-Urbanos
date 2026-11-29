import { Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';
import { ConfigService } from '@nestjs/config';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { Administrador } from '../usuarios/entities/administrador.entity';
import { Atendente } from '../usuarios/entities/atendente.entity';
import { Cidadao } from '../usuarios/entities/cidadao.entity';
import { UsuariosService } from '../usuarios/usuarios.service';
import { TipoUsuario } from '../common/tipos-usuario';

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
  private readonly sessoes = new Map<string, SessaoDados & { expiraEm: number }>();

  constructor(
    private readonly config: ConfigService,
    private readonly usuarios: UsuariosService
  ) {}

  /** Tempo de vida da sessão em milissegundos. */
  obterTtl(): number {
    return Number(this.config.get('SESSION_TTL', '28800000'));
  }

  private ttl(): number {
    return this.obterTtl();
  }

  private agora(): number {
    return Date.now();
  }

  private limparExpiradas(): void {
    const agora = this.agora();
    for (const [token, sessao] of this.sessoes.entries()) {
      if (sessao.expiraEm <= agora) {
        this.sessoes.delete(token);
      }
    }
  }

  /** Cria uma sessão para o usuário e retorna o token de sessão. */
  criarSessao(usuario: Usuario): string {
    this.limparExpiradas();
    const token = crypto.randomBytes(32).toString('hex');
    const tipo = this.tipoDe(usuario);
    this.sessoes.set(token, {
      usuarioId: usuario.id,
      tipo,
      expiraEm: this.agora() + this.ttl(),
    });
    this.logger.log(`Sessão criada para o usuário ${usuario.id} (${tipo}).`);
    return token;
  }

  /** Valida o token e retorna os dados da sessão, se ainda estiver válida. */
  validarSessao(token: string): SessaoDados | null {
    this.limparExpiradas();
    const sessao = this.sessoes.get(token);
    if (!sessao) {
      return null;
    }
    return { usuarioId: sessao.usuarioId, tipo: sessao.tipo };
  }

  /** Remove a sessão associada ao token. */
  removerSessao(token: string): void {
    const tinha = this.sessoes.delete(token);
    if (tinha) {
      this.logger.log(`Sessão encerrada (token ${token.slice(0, 8)}...).`);
    }
  }

  /**
   * Retorna os dados do usuário logado a partir do token, sem nunca expor o
   * hash de senha.
   */
  async obterUsuarioLogado(token: string): Promise<UsuarioLogado | null> {
    const sessao = this.validarSessao(token);
    if (!sessao) {
      return null;
    }

    const usuario = await this.usuarios.obterPorId(sessao.usuarioId);
    if (!usuario || !usuario.ativo) {
      this.removerSessao(token);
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

  /** Nome do cookie de sessão (exposto para o controller configurá-lo). */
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
