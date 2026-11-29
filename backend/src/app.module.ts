import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { opcoesBanco } from './database/data-source';
import { AnexosModule } from './anexos/anexos.module';
import { DenunciasModule } from './denuncias/denuncias.module';
import { EncaminhamentosModule } from './encaminhamentos/encaminhamentos.module';
import { HistoricoStatusModule } from './historico-status/historico-status.module';
import { SetoresModule } from './setores/setores.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { ObrasModule } from './obras/obras.module';
import { SessaoModule } from './sessao/sessao.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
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
    ObrasModule,
    SessaoModule,
  ],
})
export class AppModule {}
