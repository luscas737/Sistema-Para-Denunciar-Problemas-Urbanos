import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { ThrottlerGuard } from '@nestjs/throttler';
import { opcoesBanco } from './database/data-source';
import { AnexosModule } from './anexos/anexos.module';
import { DenunciasModule } from './denuncias/denuncias.module';
import { EncaminhamentosModule } from './encaminhamentos/encaminhamentos.module';
import { HistoricoStatusModule } from './historico-status/historico-status.module';
import { SaudeModule } from './saude/saude.module';
import { SetoresModule } from './setores/setores.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { SessaoModule } from './sessao/sessao.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 5,
      },
    ]),
    TypeOrmModule.forRoot({
      ...opcoesBanco,
      migrationsRun: true,
    }),
    DenunciasModule,
    SetoresModule,
    UsuariosModule,
    EncaminhamentosModule,
    HistoricoStatusModule,
    AnexosModule,
    SessaoModule,
    SaudeModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
