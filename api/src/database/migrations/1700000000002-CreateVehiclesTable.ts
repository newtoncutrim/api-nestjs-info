import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
} from 'typeorm';

export class CreateVehiclesTable1700000000002 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'vehicles',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'license_plate',
            type: 'nvarchar',
            length: '20',
            isUnique: true,
          },
          { name: 'chassis', type: 'nvarchar', length: '50', isUnique: true },
          { name: 'renavam', type: 'nvarchar', length: '50', isUnique: true },
          { name: 'year', type: 'int' },
          { name: 'model_id', type: 'int' },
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

    await queryRunner.createForeignKey(
      'vehicles',
      new TableForeignKey({
        columnNames: ['model_id'],
        referencedTableName: 'models',
        referencedColumnNames: ['id'],
        onDelete: 'NO ACTION',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('vehicles');
    if (table) {
      const fk = table.foreignKeys.find((fk) =>
        fk.columnNames.includes('model_id'),
      );
      if (fk) await queryRunner.dropForeignKey('vehicles', fk);
    }
    await queryRunner.dropTable('vehicles');
  }
}
