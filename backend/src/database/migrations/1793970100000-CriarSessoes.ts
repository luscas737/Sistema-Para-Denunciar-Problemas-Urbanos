import { MigrationInterface, QueryRunner } from 'typeorm';

export class CriarSessoes1793970100000 implements MigrationInterface {
  name = 'CriarSessoes1793970100000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "sessoes" (
        "token" varchar(64) PRIMARY KEY NOT NULL,
        "usuarioId" varchar NOT NULL,
        "expiraEm" timestamptz NOT NULL,
        CONSTRAINT "FK_sessoes_usuario" FOREIGN KEY ("usuarioId")
          REFERENCES "usuarios"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query('CREATE INDEX "IDX_sessoes_usuarioId" ON "sessoes" ("usuarioId")');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX "IDX_sessoes_usuarioId"');
    await queryRunner.query('DROP TABLE "sessoes"');
  }
}
