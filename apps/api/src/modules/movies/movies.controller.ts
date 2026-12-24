import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Query,
  DefaultValuePipe,
  ParseIntPipe,
} from '@nestjs/common';
import { MoviesService } from './movies.service';
import { CreateMovieDto } from './dto/create-movie.dto';
import { UpdateMovieDto } from './dto/update-movie.dto';
import { RoleGuard } from '../auth/guards/role.guard';
import { SetRoles } from 'src/modules/auth/decorators/role.decorator';
import { RoleType } from '../auth/enums/roleType.enum';
import { FileInterceptor } from '@nestjs/platform-node';
import { MoviesFilter } from './interfaces/movies-filters.interface';
import type { BufferedUpload } from 'src/common/storage/interfaces/buffered-upload.interface';
import { Public } from '@nestjs/authentication';

@Controller('movies')
@UseGuards(RoleGuard)
export class MoviesController {
  constructor(private readonly moviesService: MoviesService) {}

  @Post()
  @SetRoles(RoleType.ADMIN)
  @UseInterceptors(FileInterceptor('poster'))
  create(
    @Body() createMovieDto: CreateMovieDto,
    @UploadedFile() poster: BufferedUpload,
  ) {
    return this.moviesService.create(createMovieDto, poster);
  }

  @Public()
  @Get()
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query('category') category: string,
    @Query('name') name: string,
    @Query('showTime') showTime: string,
    @Query('betweenTime') betweenTime: string,
  ) {
    const filter: MoviesFilter = {
      category,
      name,
      showTime,
      betweenTime,
    };
    return this.moviesService.findAll(page, limit, filter);
  }

  @Public()
  @Get(':id/seats')
  getSeatMap(@Param('id', ParseIntPipe) id: number) {
    return this.moviesService.getSeatMap(id);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.moviesService.findOne(id);
  }

  @Patch(':id')
  @SetRoles(RoleType.ADMIN)
  @UseInterceptors(FileInterceptor('poster'))
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateMovieDto: UpdateMovieDto,
  ) {
    return this.moviesService.update(id, updateMovieDto);
  }

  @Patch(':id/poster')
  @SetRoles(RoleType.ADMIN)
  @UseInterceptors(FileInterceptor('poster'))
  updatePoster(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: BufferedUpload,
  ) {
    return this.moviesService.updatePoster(id, file);
  }

  @Delete(':id')
  @SetRoles(RoleType.ADMIN)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.moviesService.remove(id);
  }
}
