import { Injectable, BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class IndexBenchmarkService {
  private readonly indexName = 'idx_progress_status_pct_created';

  constructor(private readonly dataSource: DataSource) {}

  /**
   * Bulk-inserts 25,000 realistic rows into progress_entries using generate_series
   * so PostgreSQL query plans clearly demonstrate Seq Scan vs Index Scan.
   */
  async seedBulkProgressEntries(count = 25000) {
    const existingFloors: Array<{ id: string }> = await this.dataSource.query(
      `SELECT id FROM floors LIMIT 1`,
    );
    const existingUsers: Array<{ id: string }> = await this.dataSource.query(
      `SELECT id FROM users LIMIT 1`,
    );

    if (!existingFloors.length || !existingUsers.length) {
      throw new BadRequestException('Run POST /projects/seed first to create base floors/users.');
    }

    const floorId = existingFloors[0].id;
    const userId = existingUsers[0].id;

    await this.dataSource.query(
      `
      INSERT INTO progress_entries (floor_id, reported_by_id, activity, percentage, status, "createdAt")
      SELECT
        $1::uuid,
        $2::uuid,
        (ARRAY['Slab Casting', 'Brickwork', 'Plastering', 'Electrical', 'Plumbing'])[1 + (g % 5)],
        (g % 101)::double precision,
        CASE
          WHEN g % 20 = 0 THEN 'ESCALATED'
          WHEN g % 3 = 0 THEN 'PENDING'
          ELSE 'APPROVED'
        END,
        NOW() - ((g % 365) || ' days')::interval
      FROM generate_series(1, $3) AS g;
      `,
      [floorId, userId, count],
    );

    await this.dataSource.query(`ANALYZE progress_entries;`);

    const [{ total }] = await this.dataSource.query(
      `SELECT COUNT(*)::int AS total FROM progress_entries`,
    );

    return {
      message: `Inserted ${count} benchmark rows and ran ANALYZE.`,
      totalProgressEntries: total,
    };
  }

  /**
   * Runs EXPLAIN (ANALYZE, BUFFERS) on a realistic filtered/sorted query.
   */
  async runExplainAnalyze() {
    const query = `
      EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
      SELECT id, floor_id, activity, percentage, status, "createdAt"
      FROM progress_entries
      WHERE status = 'ESCALATED' AND percentage >= 90
      ORDER BY "createdAt" DESC
      LIMIT 20;
    `;

    const result = await this.dataSource.query(query);
    const planRoot = result[0]['QUERY PLAN'][0];
    const planTextRows: Array<{ 'QUERY PLAN': string }> = await this.dataSource.query(
      query.replace('FORMAT JSON', 'FORMAT TEXT'),
    );

    return {
      indexPresent: await this.hasCompositeIndex(),
      executionTimeMs: Number(planRoot['Execution Time'].toFixed(3)),
      planningTimeMs: Number(planRoot['Planning Time'].toFixed(3)),
      scanPlanSummary: planTextRows.map((r) => r['QUERY PLAN']),
    };
  }

  async addCompositeIndex() {
    await this.dataSource.query(`
      CREATE INDEX IF NOT EXISTS ${this.indexName}
      ON progress_entries (status, percentage, "createdAt" DESC);
    `);
    await this.dataSource.query(`ANALYZE progress_entries;`);

    return {
      message: `Created composite index "${this.indexName}" on (status, percentage, "createdAt" DESC).`,
    };
  }

  async dropCompositeIndex() {
    await this.dataSource.query(`DROP INDEX IF EXISTS ${this.indexName};`);
    await this.dataSource.query(`ANALYZE progress_entries;`);

    return {
      message: `Dropped index "${this.indexName}" so you can re-benchmark the unindexed Seq Scan.`,
    };
  }

  private async hasCompositeIndex(): Promise<boolean> {
    const rows: Array<{ indexname: string }> = await this.dataSource.query(
      `SELECT indexname FROM pg_indexes WHERE tablename = 'progress_entries' AND indexname = $1`,
      [this.indexName],
    );
    return rows.length > 0;
  }
}