import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateUsersTable1700000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'users',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          { name: 'nickname', type: 'nvarchar', length: '100' },
          { name: 'name', type: 'nvarchar', length: '200' },
          { name: 'email', type: 'nvarchar', length: '200', isUnique: true },
          { name: 'password', type: 'nvarchar', length: '255' },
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
    await queryRunner.dropTable('users');
  }
}
