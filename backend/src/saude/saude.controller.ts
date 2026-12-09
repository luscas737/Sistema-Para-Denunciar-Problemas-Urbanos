import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';

@ApiTags('saude')
@Controller('health')
export class SaudeController {
  constructor(private readonly banco: DataSource) {}

  @Get()
  @ApiOperation({ summary: 'Health check da API' })
  @ApiResponse({ status: 200, description: 'API saudável' })
  @ApiResponse({ status: 503, description: 'Banco de dados indisponível' })
  async verificar() {
    try {
      await this.banco.query('SELECT 1');
      return { status: 'ok' };
    } catch {
      throw new ServiceUnavailableException('Banco de dados indisponível');
    }
  }
}
