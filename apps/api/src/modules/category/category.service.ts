import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Category } from './entities/category.entity';
import { Repository } from 'typeorm';
import { slugify } from 'src/common/utils/slugify';

@Injectable()
export class CategoryService {
  constructor(
    @InjectRepository(Category)
    private readonly catrgoryRepo: Repository<Category>,
  ) {}

  private buildSlug(name: string) {
    const slug = slugify(name);
    if (!slug) {
      throw new BadRequestException('category name must produce a valid slug');
    }
    return slug;
  }

  async create(createCategoryDto: CreateCategoryDto) {
    try {
      return await this.catrgoryRepo.save({
        ...createCategoryDto,
        slug: this.buildSlug(createCategoryDto.name),
      });
    } catch (error) {
      if (error?.code === '23505') {
        throw new ConflictException('category slug already exists');
      }
      throw error;
    }
  }

  findAll() {
    return this.catrgoryRepo.find({ select: ['id', 'name', 'slug'] });
  }

  findOne(id: number) {
    return this.catrgoryRepo.findOne({
      where: { id },
      select: ['id', 'name', 'slug'],
    });
  }

  async update(id: number, updateCategoryDto: UpdateCategoryDto) {
    const category = await this.findOne(id);
    if (!category) throw new NotFoundException('category not found');

    const payload = {
      ...category,
      ...updateCategoryDto,
      ...(updateCategoryDto.name !== undefined
        ? { slug: this.buildSlug(updateCategoryDto.name) }
        : {}),
    };

    try {
      return await this.catrgoryRepo.save(payload);
    } catch (error) {
      if (error?.code === '23505') {
        throw new ConflictException('category slug already exists');
      }
      throw error;
    }
  }

  remove(id: number) {
    return this.catrgoryRepo.delete({ id });
  }
}
