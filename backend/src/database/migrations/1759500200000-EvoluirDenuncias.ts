import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * No Postgres não é preciso recriar a tabela (padrão do SQLite): basta
 * ALTER TABLE. Remove `foto` e adiciona cidadão, setor atual e arquivamento.
 */
export class EvoluirDenuncias1759500200000 implements MigrationInterface {
  name = 'EvoluirDenuncias1759500200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "denuncias" DROP COLUMN "foto"');
    await queryRunner.query(`
      ALTER TABLE "denuncias"
        ADD COLUMN "cidadaoId" varchar,
        ADD COLUMN "setorAtualId" varchar,
        ADD COLUMN "arquivada" boolean NOT NULL DEFAULT false,
        ADD COLUMN "arquivadaEm" timestamptz,
        ADD CONSTRAINT "FK_denuncias_cidadao" FOREIGN KEY ("cidadaoId") REFERENCES "usuarios" ("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
        ADD CONSTRAINT "FK_denuncias_setorAtual" FOREIGN KEY ("setorAtualId") REFERENCES "setores" ("id") ON DELETE SET NULL ON UPDATE NO ACTION
    `);
    await queryRunner.query('CREATE INDEX "IDX_denuncias_cidadaoId" ON "denuncias" ("cidadaoId")');
    await queryRunner.query('CREATE INDEX "IDX_denuncias_setorAtualId" ON "denuncias" ("setorAtualId")');
    await queryRunner.query('CREATE INDEX "IDX_denuncias_status" ON "denuncias" ("status")');
    await queryRunner.query('CREATE INDEX "IDX_denuncias_arquivada" ON "denuncias" ("arquivada")');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX "IDX_denuncias_arquivada"');
    await queryRunner.query('DROP INDEX "IDX_denuncias_status"');
    await queryRunner.query('DROP INDEX "IDX_denuncias_setorAtualId"');
    await queryRunner.query('DROP INDEX "IDX_denuncias_cidadaoId"');
    await queryRunner.query(`
      ALTER TABLE "denuncias"
        DROP CONSTRAINT "FK_denuncias_setorAtual",
        DROP CONSTRAINT "FK_denuncias_cidadao",
        DROP COLUMN "arquivadaEm",
        DROP COLUMN "arquivada",
        DROP COLUMN "setorAtualId",
        DROP COLUMN "cidadaoId",
        ADD COLUMN "foto" varchar(500)
    `);
  }
}
