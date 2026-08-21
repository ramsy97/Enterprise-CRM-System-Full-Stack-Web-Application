import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Prisma } from '@prisma/client';
import { PaginationDto } from '@/common/dto/pagination.dto';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  private async generateProductCode(): Promise<string> {
    // Consider only strictly numeric PRD-XXXXXX codes (legacy codes like
    // PRD-CRM-ENT are ignored) and take the highest suffix.
    const products = await this.prisma.product.findMany({
      where: { productCode: { startsWith: 'PRD-' } },
      select: { productCode: true },
    });

    const maxNumber = products.reduce((max, p) => {
      const match = /^PRD-(\d{6})$/.exec(p.productCode);
      return match ? Math.max(max, parseInt(match[1], 10)) : max;
    }, 0);

    return `PRD-${String(maxNumber + 1).padStart(6, '0')}`;
  }

  async create(createProductDto: CreateProductDto) {
    const productCode = await this.generateProductCode();

    return this.prisma.product.create({
      data: {
        productCode,
        name: createProductDto.name,
        category: createProductDto.category,
        description: createProductDto.description,
        unit: createProductDto.unit,
        price: createProductDto.price,
        taxRate: createProductDto.taxRate ?? 11,
      },
    });
  }

  async findAll(queryDto: PaginationDto) {
    const { page, limit, search, sortBy, sortOrder } = queryDto;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { productCode: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
      ];
    }

    const allowedSortFields = ['name', 'productCode', 'category', 'price', 'createdAt'];
    const actualSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [actualSortBy]: sortOrder },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data: products,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return product;
  }

  async update(id: string, updateProductDto: UpdateProductDto) {
    const existing = await this.prisma.product.findUnique({ where: { id } });

    if (!existing) {
      throw new NotFoundException('Product not found');
    }

    const data: Prisma.ProductUpdateInput = {};

    if (updateProductDto.name) data.name = updateProductDto.name;
    if (updateProductDto.category !== undefined) data.category = updateProductDto.category;
    if (updateProductDto.description !== undefined) data.description = updateProductDto.description;
    if (updateProductDto.unit) data.unit = updateProductDto.unit;
    if (updateProductDto.price !== undefined) data.price = updateProductDto.price;
    if (updateProductDto.taxRate !== undefined) data.taxRate = updateProductDto.taxRate;

    return this.prisma.product.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    await this.prisma.product.delete({ where: { id } });

    return { message: 'Product deleted successfully' };
  }
}
