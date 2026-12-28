import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateProjectsTable1734336000000 implements MigrationInterface {
  name = 'CreateProjectsTable1734336000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "projects" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "code" character varying(32) NOT NULL,
        "name" character varying(150) NOT NULL,
        "location" character varying(150) NOT NULL,
        "status" character varying(32) NOT NULL DEFAULT 'PLANNING',
        "budget" numeric(14,2) NOT NULL DEFAULT '0',
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_projects_code" UNIQUE ("code"),
        CONSTRAINT "PK_projects_id" PRIMARY KEY ("id")
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "projects";`);
  }
}
