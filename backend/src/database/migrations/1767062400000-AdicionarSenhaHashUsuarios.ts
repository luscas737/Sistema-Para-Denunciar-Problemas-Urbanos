import { MigrationInterface, QueryRunner } from 'typeorm';

export class AdicionarSenhaHashUsuarios1767062400000 implements MigrationInterface {
  name = 'AdicionarSenhaHashUsuarios1767062400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "usuarios" ADD COLUMN "senhaHash" varchar');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "usuarios" DROP COLUMN "senhaHash"');
  }
}
