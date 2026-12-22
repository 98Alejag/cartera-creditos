import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { CreditosService } from './creditos.service';
import { CrearCreditoDto, RegistrarPagoDto } from './dto';

@Controller('api/creditos')
export class CreditosController {
  constructor(private readonly servicio: CreditosService) {}

  @Post()
  crear(@Body() dto: CrearCreditoDto) {
    return this.servicio.crear(dto);
  }

  @Get()
  listar(@Query('cedula') cedula?: string, @Query('activos') activos?: string) {
    return this.servicio.listar(cedula, activos === 'true');
  }

  @Get(':id')
  ver(@Param('id', ParseIntPipe) id: number) {
    return this.servicio.ver(id);
  }

  // 201 si el pago es nuevo, 200 si la referencia ya estaba registrada.
  @Post(':id/pagos')
  async pagar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RegistrarPagoDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const resultado = await this.servicio.registrarPago(id, dto);
    res.status(resultado.duplicado ? 200 : 201);
    return resultado;
  }
}
