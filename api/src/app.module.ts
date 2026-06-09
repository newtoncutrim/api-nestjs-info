import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { Brand } from './brands/entities/brand.entity';
import { BrandsModule } from './brands/brands.module';
import { CacheModule } from './cache/cache.module';
import { MessagingModule } from './messaging/messaging.module';
import { Model } from './models/entities/model.entity';
import { ModelsModule } from './models/models.module';
import { User } from './users/entities/user.entity';
import { UsersModule } from './users/users.module';
import { Vehicle } from './vehicles/entities/vehicle.entity';
import { VehiclesModule } from './vehicles/vehicles.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mssql' as const,
        host: config.get<string>('DB_HOST', 'sqlserver'),
        port: Number(config.get('DB_PORT') ?? 1433),
        username: config.get<string>('DB_USERNAME', 'sa'),
        password: config.get<string>('DB_PASSWORD'),
        database: config.get<string>('DB_DATABASE', 'fleet_db'),
        synchronize: false,
        logging: false,
        entities: [User, Model, Vehicle, Brand],
        options: { encrypt: false, trustServerCertificate: true },
      }),
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>(
          'MONGODB_URI',
          'mongodb://mongodb:27017/fleet_audit',
        ),
      }),
    }),
    CacheModule,
    MessagingModule,
    AuditModule,
    AuthModule,
    UsersModule,
    BrandsModule,
    ModelsModule,
    VehiclesModule,
  ],
})
export class AppModule {}
