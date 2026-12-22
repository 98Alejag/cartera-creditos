import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CreditosController } from './creditos/creditos.controller';
import { CreditosService } from './creditos/creditos.service';
import { Credito, Cuota, Pago, PagoCuota } from './creditos/entidades';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'mysql' as const,
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT || 3306),
        username: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        entities: [Credito, Cuota, Pago, PagoCuota],
        synchronize: false, // las tablas se definen en db/esquema.sql
        dateStrings: true,
        charset: 'utf8mb4',
        // MySQL 8 lo exige al conectar sin TLS. Sirve para una base local, no para una red pública.
        extra: { allowPublicKeyRetrieval: true },
      }),
    }),
  ],
  controllers: [CreditosController],
  providers: [CreditosService],
})
export class AppModule {}
