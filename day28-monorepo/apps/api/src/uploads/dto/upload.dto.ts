import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, Matches, Max, Min } from 'class-validator';
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export class UploadDto {
  @ApiProperty({ example: 'site-plan.png' })
  @Matches(/^[a-zA-Z0-9._-]+$/)
  fileName!: string;
  @ApiProperty({ enum: ['image/png', 'image/jpeg', 'application/pdf'] })
  @IsIn(['image/png', 'image/jpeg', 'application/pdf'])
  contentType!: 'image/png' | 'image/jpeg' | 'application/pdf';
  @ApiProperty({ minimum: 1, maximum: MAX_UPLOAD_BYTES, example: 1024 })
  @IsInt()
  @Min(1)
  @Max(MAX_UPLOAD_BYTES)
  sizeBytes!: number;
}
