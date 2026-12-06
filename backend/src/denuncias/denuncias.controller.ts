import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { TiposPermitidos } from '../common/decorators/tipos-usuario.decorator';
import { ErroDto } from '../common/dto/erro.dto';
<<<<<<< Updated upstream
=======
<<<<<<< Updated upstream
import {
  CABECALHO_TIPO_USUARIO,
  CABECALHO_USUARIO_ID,
  TipoUsuarioGuard,
} from '../common/guards/tipo-usuario.guard';
=======
import { TipoUsuarioGuard } from '../common/guards/tipo-usuario.guard';
import { SessaoGuard } from '../sessao/sessao.guard';
import { UsuarioLogado } from '../sessao/usuario-logado.decorator';
import { UsuarioLogado as UsuarioLogadoDto } from '../sessao/sessao.service';
>>>>>>> Stashed changes
>>>>>>> Stashed changes
import { TipoUsuarioGuard } from '../common/guards/tipo-usuario.guard';
import { SessaoGuard, RequisicaoComUsuario } from '../sessao/sessao.guard';
import { UsuarioLogado } from '../sessao/usuario-logado.decorator';
import { UsuarioLogado as UsuarioLogadoDto } from '../sessao/sessao.service';
import { TipoUsuario } from '../common/tipos-usuario';
import { DenunciasService } from './denuncias.service';
import { paraDenunciaDto, paraPaginacao } from './denuncias.mapper';
import {
  AtualizarDenunciaDto,
  AtualizarStatusDto,
  CriarDenunciaDto,
  DenunciaResponseDto,
  ListaDenunciasResponseDto,
  ListarDenunciasQueryDto,
} from './dto/denuncia.dto';

@ApiTags('denuncias')
<<<<<<< Updated upstream
@UseGuards(SessaoGuard, TipoUsuarioGuard)
=======
<<<<<<< Updated upstream
@ApiHeader({
  name: CABECALHO_TIPO_USUARIO,
  required: false,
  description: 'Tipo do usuário: cidadao (padrão), atendente ou administrador',
})
@ApiHeader({
  name: CABECALHO_USUARIO_ID,
  required: false,
  description: 'Id do usuário que executa a ação (usado no histórico de status)',
})
=======
>>>>>>> Stashed changes
@UseGuards(TipoUsuarioGuard)
>>>>>>> Stashed changes
@Controller('denuncias')
@ApiResponse({ status: 400, type: ErroDto, description: 'Dados inválidos' })
@ApiResponse({ status: 401, description: 'Não autenticado' })
export class DenunciasController {
  constructor(private readonly denunciasService: DenunciasService) {}

  @Post()
<<<<<<< Updated upstream
  @ApiOperation({ summary: 'Cadastra uma denúncia (o autor é o usuário logado da sessão)' })
=======
<<<<<<< Updated upstream
  @ApiOperation({ summary: 'Cadastra uma denúncia (autor opcional: denúncia anônima é permitida)' })
=======
  @UseGuards(SessaoGuard)
  @ApiOperation({ summary: 'Cadastra uma denúncia (o autor é o usuário logado da sessão)' })
>>>>>>> Stashed changes
>>>>>>> Stashed changes
  @ApiResponse({ status: 201, type: DenunciaResponseDto, description: 'Denúncia cadastrada com status `recebida`' })
  async criar(
    @Body() dto: CriarDenunciaDto,
    @UsuarioLogado() usuario: UsuarioLogadoDto,
  ): Promise<DenunciaResponseDto> {
    return paraDenunciaDto(
      await this.denunciasService.criar(dto, usuario?.id ?? null, usuario?.tipo ?? TipoUsuario.CIDADAO),
    );
  }

  @Get()
  @ApiOperation({
    summary: 'Lista denúncias com filtros, busca e paginação (arquivadas ficam fora por padrão)',
  })
  @ApiResponse({ status: 200, type: ListaDenunciasResponseDto })
  async listar(@Query() filtros: ListarDenunciasQueryDto): Promise<ListaDenunciasResponseDto> {
    const { itens, total } = await this.denunciasService.listar(filtros);
    return {
      ...paraPaginacao(filtros.pagina, filtros.limite, total),
      itens: itens.map(paraDenunciaDto),
    };
  }

  @Get('mapa')
  @ApiOperation({ summary: 'Lista todas as denúncias ativas para exibição no mapa (sem paginação)' })
  @ApiResponse({ status: 200, type: [DenunciaResponseDto] })
  async listarParaMapa(@Query() filtros: ListarDenunciasQueryDto): Promise<DenunciaResponseDto[]> {
    const denuncias = await this.denunciasService.listarParaMapa(filtros);
    return denuncias.map(paraDenunciaDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Busca uma denúncia pelo id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: DenunciaResponseDto })
  @ApiResponse({ status: 404, type: ErroDto, description: 'Denúncia não encontrada' })
  async obterPorId(@Param('id', ParseUUIDPipe) id: string): Promise<DenunciaResponseDto> {
    return paraDenunciaDto(await this.denunciasService.obterPorId(id));
  }

  @Patch(':id/status')
  @UseGuards(SessaoGuard)
  @TiposPermitidos(TipoUsuario.ATENDENTE, TipoUsuario.ADMINISTRADOR)
  @ApiOperation({
    summary: 'Muda o status seguindo o fluxo recebida -> encaminhada -> em_andamento -> resolvida',
    description:
      'Transição inválida responde 409. Reabertura (resolvida -> recebida) é exclusiva do administrador e exige comentário.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: DenunciaResponseDto })
  @ApiResponse({ status: 403, type: ErroDto, description: 'Transição não permitida para este tipo de usuário' })
  @ApiResponse({ status: 404, type: ErroDto, description: 'Denúncia não encontrada' })
  @ApiResponse({ status: 409, type: ErroDto, description: 'Transição de status inválida' })
  async alterarStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AtualizarStatusDto,
    @UsuarioLogado() usuario: UsuarioLogadoDto,
  ): Promise<DenunciaResponseDto> {
    return paraDenunciaDto(
      await this.denunciasService.alterarStatus(id, dto, {
        tipo: usuario?.tipo ?? TipoUsuario.CIDADAO,
        usuarioId: usuario?.id ?? null,
      }),
    );
  }

  @Patch(':id')
  @UseGuards(SessaoGuard)
  @ApiOperation({
    summary: 'Atualiza os dados de uma denúncia (status tem rota própria)',
    description:
      'Regra 6.3-1: enquanto o status for "recebida" o autor pode corrigir; depois disso só atendente ou administrador.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: DenunciaResponseDto })
  @ApiResponse({ status: 404, type: ErroDto, description: 'Denúncia não encontrada' })
  @ApiResponse({ status: 409, type: ErroDto, description: 'Denúncia em atendimento não pode ser alterada' })
  async atualizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AtualizarDenunciaDto,
    @UsuarioLogado() usuario: UsuarioLogadoDto,
  ): Promise<DenunciaResponseDto> {
    return paraDenunciaDto(
      await this.denunciasService.atualizar(id, dto, {
        tipo: usuario?.tipo ?? TipoUsuario.CIDADAO,
        usuarioId: usuario?.id ?? null,
      }),
    );
  }

  @Delete(':id')
  @UseGuards(SessaoGuard)
  @ApiOperation({ summary: 'Arquiva uma denúncia (não há exclusão física — decisão D2)' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: DenunciaResponseDto, description: 'Denúncia arquivada' })
  @ApiResponse({ status: 404, type: ErroDto, description: 'Denúncia não encontrada' })
  async arquivar(@Param('id', ParseUUIDPipe) id: string): Promise<DenunciaResponseDto> {
    return paraDenunciaDto(await this.denunciasService.arquivar(id));
  }
}
