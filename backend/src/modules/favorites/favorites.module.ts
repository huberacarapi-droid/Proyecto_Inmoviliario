import { Controller, Get, Injectable, Module, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthUser, CurrentUser } from '../../common/decorators';
import { PropertiesModule } from '../properties/properties.module';
import { PropertiesService } from '../properties/properties.service';
import { Favorite } from './favorite.entity';

@Injectable()
export class FavoritesService {
  constructor(
    @InjectRepository(Favorite) private readonly repo: Repository<Favorite>,
    private readonly properties: PropertiesService,
  ) {}

  async list(userId: string) {
    const favs = await this.repo
      .createQueryBuilder('f')
      .leftJoinAndSelect('f.property', 'p')
      .leftJoin('p.owner', 'o')
      .addSelect(['o.id', 'o.fullName', 'o.isVerified'])
      .where('f.userId = :userId', { userId })
      .orderBy('f.createdAt', 'DESC')
      .getMany();
    return favs.filter((f) => f.property).map((f) => this.properties.toCard(f.property));
  }

  async ids(userId: string) {
    const favs = await this.repo.find({ where: { userId }, select: { propertyId: true } });
    return favs.map((f) => f.propertyId);
  }

  async toggle(userId: string, propertyId: string) {
    await this.properties.findRaw(propertyId);
    const existing = await this.repo.findOne({ where: { userId, propertyId } });
    if (existing) {
      await this.repo.remove(existing);
      return { favorite: false };
    }
    await this.repo.save(this.repo.create({ userId, propertyId }));
    return { favorite: true };
  }
}

@ApiTags('Favoritos')
@ApiBearerAuth()
@Controller('favorites')
export class FavoritesController {
  constructor(private readonly service: FavoritesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.service.list(user.id);
  }

  @Get('ids')
  ids(@CurrentUser() user: AuthUser) {
    return this.service.ids(user.id);
  }

  @Post(':propertyId')
  toggle(@CurrentUser() user: AuthUser, @Param('propertyId', ParseUUIDPipe) propertyId: string) {
    return this.service.toggle(user.id, propertyId);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Favorite]), PropertiesModule],
  controllers: [FavoritesController],
  providers: [FavoritesService],
})
export class FavoritesModule {}
