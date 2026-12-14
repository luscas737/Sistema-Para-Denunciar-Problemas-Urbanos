import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { SessaoController } from './sessao.controller';
import { SessaoGuard } from './sessao.guard';
import { SessaoService } from './sessao.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Sessao } from './sessao.entity';

@Global()
@Module({
  imports: [ConfigModule, UsuariosModule, TypeOrmModule.forFeature([Sessao])],
  controllers: [SessaoController],
  providers: [SessaoService, SessaoGuard],
  exports: [SessaoService, SessaoGuard],
})
export class SessaoModule {}
