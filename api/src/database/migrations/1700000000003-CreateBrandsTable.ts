import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateBrandsTable1700000000003 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'brands',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          { name: 'name', type: 'nvarchar', length: '200', isUnique: true },
          {
            name: 'created_by',
            type: 'nvarchar',
            length: '200',
            isNullable: true,
          },
          { name: 'created_at', type: 'datetime2', default: 'GETDATE()' },
          { name: 'updated_at', type: 'datetime2', default: 'GETDATE()' },
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('brands');
  }
}
