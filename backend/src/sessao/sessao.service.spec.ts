import { ConfigService } from '@nestjs/config';
import { ExecutionContext } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { UsuariosService } from '../usuarios/usuarios.service';
import { Sessao } from './sessao.entity';
import { SessaoGuard } from './sessao.guard';
import { SessaoService } from './sessao.service';

describe('SessaoService com sessões persistidas', () => {
  const usuario = {
    id: 'usuario-1',
    nome: 'Usuário de teste',
    email: 'teste@example.com',
    telefone: null,
    ativo: true,
  } as Usuario;

  let armazenamento: Map<string, Sessao>;
  let repositorio: Repository<Sessao>;
  let usuarios: UsuariosService;
  let config: ConfigService;

  const criarService = () => new SessaoService(config, usuarios, repositorio);

  const criarGuard = (service: SessaoService) => new SessaoGuard(service);

  const executarGuard = async (guard: SessaoGuard, token: string) => {
    const requisicao = { signedCookies: { session_id: token }, cookies: {} };
    const contexto = {
      switchToHttp: () => ({ getRequest: () => requisicao }),
    } as unknown as ExecutionContext;
    return { resultado: await guard.canActivate(contexto), requisicao };
  };

  beforeEach(() => {
    armazenamento = new Map<string, Sessao>();
    repositorio = {
      create: (dados: Partial<Sessao>) => dados as Sessao,
      save: jest.fn(async (sessao: Sessao) => {
        armazenamento.set(sessao.token, sessao);
        return sessao;
      }),
      findOne: jest.fn(async (opcoes: { where: { token: string } }) => armazenamento.get(opcoes.where.token) ?? null),
      delete: jest.fn(async (criterio: { token: string }) => ({
        affected: armazenamento.delete(criterio.token) ? 1 : 0,
        raw: [],
      })),
    } as unknown as Repository<Sessao>;
    usuarios = {
      obterPorId: jest.fn(async (id: string) => (id === usuario.id ? usuario : null)),
    } as unknown as UsuariosService;
    config = { get: jest.fn((_chave: string, padrao: string) => padrao) } as unknown as ConfigService;
  });

  it('mantém válida no novo SessaoService uma sessão salva no repositório', async () => {
    const primeiroService = criarService();
    const token = await primeiroService.criarSessao(usuario);

    const novoService = criarService();
    const sessao = await novoService.validarSessao(token);

    expect(sessao).toEqual({ usuarioId: usuario.id, tipo: expect.any(String) });
  });

  it('responde 401 para uma sessão expirada', async () => {
    const token = 'token-expirado';
    armazenamento.set(token, {
      token,
      usuarioId: usuario.id,
      expiraEm: new Date(Date.now() - 1000),
    } as Sessao);

    const guard = criarGuard(criarService());
    await expect(executarGuard(guard, token)).rejects.toMatchObject({ status: 401 });
    expect(armazenamento.has(token)).toBe(false);
  });

  it('responde 401 para uma sessão após logout', async () => {
    const service = criarService();
    const token = await service.criarSessao(usuario);
    await service.removerSessao(token);

    const guard = criarGuard(criarService());
    await expect(executarGuard(guard, token)).rejects.toMatchObject({ status: 401 });
  });
});
