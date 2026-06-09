import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateModelsTable1700000000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'models',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          { name: 'name', type: 'nvarchar', length: '200' },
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
    await queryRunner.dropTable('models');
  }
}
