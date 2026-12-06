import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { TiposPermitidos } from '../common/decorators/tipos-usuario.decorator';
import { ErroDto } from '../common/dto/erro.dto';
import { TipoUsuarioGuard } from '../common/guards/tipo-usuario.guard';
import { SessaoGuard, RequisicaoComUsuario } from '../sessao/sessao.guard';
import { UsuarioLogado } from '../sessao/usuario-logado.decorator';
import { UsuarioLogado as UsuarioLogadoDto } from '../sessao/sessao.service';
import { TipoUsuario } from '../common/tipos-usuario';
import {
  CriarEncaminhamentoDto,
  EncaminhamentoResponseDto,
  ListaEncaminhamentosResponseDto,
  ListarEncaminhamentosQueryDto,
} from './dto/encaminhamento.dto';
import { EncaminhamentosService } from './encaminhamentos.service';
import { paraEncaminhamentoDto, paraPaginacao } from './encaminhamentos.mapper';

@ApiTags('encaminhamentos')
@UseGuards(SessaoGuard, TipoUsuarioGuard)
@Controller()
@ApiResponse({ status: 400, type: ErroDto, description: 'Dados inválidos' })
@ApiResponse({ status: 401, description: 'Não autenticado' })
export class EncaminhamentosController {
  constructor(private readonly service: EncaminhamentosService) {}

  @Post('denuncias/:id/encaminhamentos')
  @UseGuards(SessaoGuard)
  @TiposPermitidos(TipoUsuario.ATENDENTE, TipoUsuario.ADMINISTRADOR)
  @ApiOperation({
    summary: 'Encaminha a denúncia para um setor e move o status para "encaminhada"',
    description:
      'Na mesma transação: cria o encaminhamento, define o setorAtualId da denúncia e dispara a transição de status.',
  })
  @ApiParam({ name: 'id', format: 'uuid', description: 'Id da denúncia' })
  @ApiResponse({ status: 201, type: EncaminhamentoResponseDto })
  @ApiResponse({ status: 404, type: ErroDto, description: 'Denúncia ou setor não encontrado' })
  @ApiResponse({ status: 409, type: ErroDto, description: 'Setor inativo, denúncia arquivada ou reencaminhamento' })
  async criar(
    @Param('id', ParseUUIDPipe) denunciaId: string,
    @Body() dto: CriarEncaminhamentoDto,
    @UsuarioLogado() usuario: UsuarioLogadoDto,
  ): Promise<EncaminhamentoResponseDto> {
    const encaminhamento = await this.service.criar(denunciaId, dto, {
      usuarioId: usuario?.id ?? '',
      tipo: usuario?.tipo ?? TipoUsuario.ATENDENTE,
    });
    return paraEncaminhamentoDto(encaminhamento);
  }

  @Get('denuncias/:id/encaminhamentos')
  @ApiOperation({ summary: 'Lista os encaminhamentos de uma denúncia' })
  @ApiParam({ name: 'id', format: 'uuid', description: 'Id da denúncia' })
  @ApiResponse({ status: 200, type: ListaEncaminhamentosResponseDto })
  @ApiResponse({ status: 404, type: ErroDto, description: 'Denúncia não encontrada' })
  async listar(
    @Param('id', ParseUUIDPipe) denunciaId: string,
    @Query() filtros: ListarEncaminhamentosQueryDto,
  ): Promise<ListaEncaminhamentosResponseDto> {
    const { itens, total } = await this.service.listarPorDenuncia(denunciaId, filtros);
    return {
      ...paraPaginacao(filtros.pagina, filtros.limite, total),
      itens: itens.map(paraEncaminhamentoDto),
    };
  }

  @Patch('encaminhamentos/:id/aceite')
  @UseGuards(SessaoGuard)
  @TiposPermitidos(TipoUsuario.ATENDENTE, TipoUsuario.ADMINISTRADOR)
  @ApiOperation({ summary: 'Confirma o recebimento (aceite) do encaminhamento' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 200, type: EncaminhamentoResponseDto })
  @ApiResponse({ status: 404, type: ErroDto, description: 'Encaminhamento não encontrado' })
  @ApiResponse({ status: 409, type: ErroDto, description: 'Encaminhamento já aceito' })
  async aceitar(@Param('id', ParseUUIDPipe) id: string): Promise<EncaminhamentoResponseDto> {
    return paraEncaminhamentoDto(await this.service.registrarAceite(id));
  }
}
