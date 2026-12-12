import { MigrationInterface, QueryRunner } from 'typeorm';

export class AdicionarDefaultUuidIds1800000000000 implements MigrationInterface {
  name = 'AdicionarDefaultUuidIds1800000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS pgcrypto');

    const tabelas = [
      'usuarios',
      'setores',
      'denuncias',
      'encaminhamentos',
      'historico_status',
      'anexos',
      'autores',
    ];

    for (const tabela of tabelas) {
      await queryRunner.query(
        `ALTER TABLE "${tabela}" ALTER COLUMN "id" SET DEFAULT gen_random_uuid()`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const tabelas = [
      'usuarios',
      'setores',
      'denuncias',
      'encaminhamentos',
      'historico_status',
      'anexos',
      'autores',
    ];

    for (const tabela of tabelas) {
      await queryRunner.query(
        `ALTER TABLE "${tabela}" ALTER COLUMN "id" DROP DEFAULT`,
      );
    }
  }
}
