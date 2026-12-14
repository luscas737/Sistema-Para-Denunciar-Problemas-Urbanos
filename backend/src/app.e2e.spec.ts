import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Test } from '@nestjs/testing';
import * as argon2 from 'argon2';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from './app.module';
import { getStorageToken } from '@nestjs/throttler';
import { TipoUsuario } from './common/tipos-usuario';
import { StatusDenuncia } from './denuncias/denuncia.enums';
import { CategoriaDenuncia } from './denuncias/denuncia.enums';
import { DenunciasService } from './denuncias/denuncias.service';
import { EncaminhamentosService } from './encaminhamentos/encaminhamentos.service';
import { CriarDenunciaDto } from './denuncias/dto/denuncia.dto';
import { CriarEncaminhamentoDto } from './encaminhamentos/dto/encaminhamento.dto';


describe('Denúncias e login (e2e)', () => {
  let app: INestApplication;
  let http!: ReturnType<typeof request>;
  let cidadaoId!: string;
  let atendenteId!: string;
  let denunciaId!: string;

  beforeAll(async () => {
    jest.setTimeout(30000);
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser(process.env.SESSION_SECRET || 'troque-esta-chave-por-uma-segura-e-aleatoria-em-producao'));
    app.setGlobalPrefix('api');
    http = request(app.getHttpServer());
    await app.init();

    const ds = moduleRef.get(DataSource);
    const denunciasService = moduleRef.get(DenunciasService);
    const encaminhamentosService = moduleRef.get(EncaminhamentosService);

    const senhaHash = await argon2.hash('senha123');
    const agora = new Date().toISOString();

    const setorId = 'aaaaaaaa-0000-0000-0000-000000000101';
    cidadaoId = '33333333-3333-3333-3333-333333333001';
    atendenteId = '44444444-4444-4444-4444-444444444001';

    await ds.query(
      `INSERT INTO "setores" ("id", "nome", "descricao", "email", "ativo", "criadoEm", "atualizadoEm") VALUES
        ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (id) DO NOTHING`,
      [setorId, 'Obras e Viação e2e', 'setor para testes e2e', 'obras-e2e@prefeitura.gov.br', true, agora, agora],
    );

    await ds.query(
      `INSERT INTO "usuarios" ("id", "nome", "email", "telefone", "senhaHash", "ativo", "criadoEm", "atualizadoEm", "tipo", "cpf", "bairro", "matricula", "setorId", "nivelAcesso") VALUES
        ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NULL, NULL, NULL),
        ($12, $13, $14, $15, $16, $17, $18, $19, $20, NULL, NULL, $21, $22, NULL)
        ON CONFLICT (id) DO NOTHING`,
      [
        cidadaoId, 'Cidadao E2E', 'cidadao.e2e@teste.com', null, senhaHash, true, agora, agora, TipoUsuario.CIDADAO,
        '111.111.111-11', 'Centro',
        atendenteId, 'Atendente E2E', 'atendente.e2e@prefeitura.gov.br', null, senhaHash, true, agora, agora, TipoUsuario.ATENDENTE,
        'MAT-E2E', setorId,
      ],
    );

    denunciaId = '66666666-6666-6666-6666-666666666001';
    await ds.query(
      `INSERT INTO "denuncias" ("id", "titulo", "descricao", "categoria", "latitude", "longitude", "status", "cidadaoId", "setorAtualId", "arquivada", "arquivadaEm", "criadoEm", "atualizadoEm") VALUES
        ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        ON CONFLICT (id) DO NOTHING`,
      [denunciaId, 'Buraco e2e', 'Buraco para teste de autorizacao', 'buraco', -8.9, -36.6, StatusDenuncia.RECEBIDA, cidadaoId, null, false, null, agora, agora],
    );

    // Garante idempotência entre runs do e2e: remove encaminhamentos pré-existentes
    // desta denúncia antes de recriá-los.
    await ds.query('DELETE FROM "encaminhamentos" WHERE "denunciaId" = $1', [denunciaId]);

    await encaminhamentosService.criar(
      denunciaId,
      { setorDestinoId: setorId, observacao: 'encaminhamento e2e' } as unknown as CriarEncaminhamentoDto,
      { usuarioId: atendenteId, tipo: TipoUsuario.ATENDENTE },
    );

    // Garante estado inicial previsível: denúncia encaminhada e vinculada ao setor,
    // independentemente de efeitos colaterais do encaminhamentosService.criar.
    await ds.query(
      `UPDATE "denuncias" SET "status" = $1, "setorAtualId" = $2 WHERE "id" = $3`,
      [StatusDenuncia.ENCAMINHADA, setorId, denunciaId],
    );
  });

  afterAll(async () => {
    await app.close();
  });

  function limparThrottler() {
    const storage = app.get(getStorageToken()) as any;
    storage._storage.clear();
    storage.hitExpirations.clear();
  }

  it('6º tentativa de login no mesmo minuto recebe 429', async () => {
    limparThrottler();
    const respostas: number[] = [];
    for (let i = 0; i < 6; i++) {
      const res = await http
        .post('/api/sessao')
        .send({ email: 'naoexiste@teste.com', senha: 'senha123' });
      respostas.push(res.status);
    }
    expect(respostas.slice(0, 5).every((s) => s === 401)).toBe(true);
    expect(respostas[5]).toBe(429);
  });

  it('cidadao recebe 403 ao mudar status de denuncia', async () => {
    limparThrottler();
    const login = await http
      .post('/api/sessao')
      .send({ email: 'cidadao.e2e@teste.com', senha: 'senha123' });
    expect(login.status).toBe(201);
    const cookie = login.headers['set-cookie'];
    const res = await http
      .patch(`/api/denuncias/${denunciaId}/status`)
      .set('Cookie', cookie)
      .send({ status: StatusDenuncia.EM_ANDAMENTO });
    expect(res.status).toBe(403);
  });

  it('atendente consegue mudar status de denuncia', async () => {
    limparThrottler();
    const login = await http
      .post('/api/sessao')
      .send({ email: 'atendente.e2e@prefeitura.gov.br', senha: 'senha123' });
    expect(login.status).toBe(201);
    const cookie = login.headers['set-cookie'];
    const res = await http
      .patch(`/api/denuncias/${denunciaId}/status`)
      .set('Cookie', cookie)
      .send({ status: StatusDenuncia.EM_ANDAMENTO });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe(StatusDenuncia.EM_ANDAMENTO);
  });
});
