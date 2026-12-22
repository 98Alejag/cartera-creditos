// R9: el API valida todo lo que recibe.
import { IsInt, IsNotEmpty, IsString, Matches, Max, MaxLength, Min, ValidateBy } from 'class-validator';
import { Transform } from 'class-transformer';
import { esFechaValida } from '../common/fechas';

const Recortar = () => Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));

const EsFecha = () =>
  ValidateBy({
    name: 'esFecha',
    validator: {
      validate: (valor) => esFechaValida(valor),
      defaultMessage: (args) => `${args?.property} debe ser una fecha válida AAAA-MM-DD`,
    },
  });

const VALOR_MAXIMO = 100_000_000;

export class CrearCreditoDto {
  @Matches(/^\d{6,10}$/, { message: 'La cédula debe tener de 6 a 10 dígitos' })
  cedula: string;

  @Recortar()
  @IsString({ message: 'El nombre es obligatorio' })
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(120, { message: 'El nombre admite máximo 120 caracteres' })
  nombre: string;

  @Recortar()
  @IsString({ message: 'El celular es obligatorio' })
  @IsNotEmpty({ message: 'El celular es obligatorio' })
  @MaxLength(80, { message: 'El celular admite máximo 80 caracteres' })
  equipo: string;

  @IsInt({ message: 'El valor del equipo debe ser un número entero' })
  @Min(1000, { message: 'El valor del equipo debe ser de mínimo $1.000' })
  @Max(VALOR_MAXIMO, { message: 'El valor del equipo supera el máximo de $100.000.000' })
  valorEquipo: number;

  @IsInt({ message: 'La cuota inicial debe ser un número entero' })
  @Min(0, { message: 'La cuota inicial no puede ser negativa' })
  cuotaInicial: number;

  @IsInt({ message: 'El número de cuotas debe ser un número entero' })
  @Min(1, { message: 'Mínimo 1 cuota' })
  @Max(12, { message: 'Máximo 12 cuotas' })
  numeroCuotas: number;

  @EsFecha()
  fechaInicio: string;
}

export class RegistrarPagoDto {
  @IsInt({ message: 'El monto debe ser un número entero' })
  @Min(1, { message: 'El monto debe ser mayor que cero' })
  @Max(VALOR_MAXIMO * 2, { message: 'El monto es demasiado alto' })
  monto: number;

  @EsFecha()
  fecha: string;

  @Recortar()
  @IsString({ message: 'La referencia es obligatoria' })
  @IsNotEmpty({ message: 'La referencia es obligatoria' })
  @MaxLength(60, { message: 'La referencia admite máximo 60 caracteres' })
  referencia: string;
}
