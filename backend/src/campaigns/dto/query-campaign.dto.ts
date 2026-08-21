import { IsOptional, IsEnum } from 'class-validator';
import { CampaignStatus, CampaignType } from '@prisma/client';
import { PaginationDto } from '@/common/dto/pagination.dto';

export class QueryCampaignDto extends PaginationDto {
  @IsOptional()
  @IsEnum(CampaignStatus)
  status?: CampaignStatus;

  @IsOptional()
  @IsEnum(CampaignType)
  type?: CampaignType;
}
