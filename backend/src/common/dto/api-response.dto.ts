import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ApiResponseDto<T = any> {
  @ApiProperty({ description: 'Indicates if the request was successful' })
  success: boolean;

  @ApiProperty({ description: 'Response message' })
  message: string;

  @ApiPropertyOptional({ description: 'Response data' })
  data?: T;

  @ApiPropertyOptional({ description: 'Error details' })
  error?: {
    code?: string;
    details?: any;
  };

  @ApiPropertyOptional({ description: 'Pagination metadata' })
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
  };

  static success<T>(
    data: T,
    message = 'Operation successful',
  ): ApiResponseDto<T> {
    const response = new ApiResponseDto<T>();
    response.success = true;
    response.message = message;
    response.data = data;
    return response;
  }

  static error(
    message: string,
    code?: string,
    details?: any,
  ): ApiResponseDto {
    const response = new ApiResponseDto();
    response.success = false;
    response.message = message;
    response.error = { code, details };
    return response;
  }

  static paginated<T>(
    data: T[],
    total: number,
    page: number,
    limit: number,
    message = 'Operation successful',
  ): ApiResponseDto<T[]> {
    const response = new ApiResponseDto<T[]>();
    response.success = true;
    response.message = message;
    response.data = data;
    response.meta = {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
    return response;
  }
}
