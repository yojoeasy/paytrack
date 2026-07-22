import { IsEmail, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class TransferDto {
  @IsEmail()
  recipientEmail: string;

  @IsInt()
  @Min(1)
  amount: number;

  @IsString()
  idempotencyKey: string;

  @IsOptional()
  @IsString()
  note?: string;
}
