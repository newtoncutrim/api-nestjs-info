import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
  TableForeignKey,
} from 'typeorm';

export class AddBrandIdToModels1700000000004 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'models',
      new TableColumn({ name: 'brand_id', type: 'int', isNullable: true }),
    );

    await queryRunner.createForeignKey(
      'models',
      new TableForeignKey({
        columnNames: ['brand_id'],
        referencedTableName: 'brands',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('models');
    if (table) {
      const fk = table.foreignKeys.find((fk) =>
        fk.columnNames.includes('brand_id'),
      );
      if (fk) await queryRunner.dropForeignKey('models', fk);
    }
    await queryRunner.dropColumn('models', 'brand_id');
  }
}
