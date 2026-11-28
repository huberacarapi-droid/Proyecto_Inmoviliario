import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsModule } from '../notifications/notifications.module';
import { PlacesModule } from '../places/places.module';
import { User } from '../users/user.entity';
import { ContactUnlock } from './contact-unlock.entity';
import { PriceService } from './price.service';
import { PropertiesController } from './properties.controller';
import { PropertiesService } from './properties.service';
import { PropertyMedia } from './property-media.entity';
import { Property } from './property.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Property, PropertyMedia, ContactUnlock, User]),
    PlacesModule,
    NotificationsModule,
  ],
  controllers: [PropertiesController],
  providers: [PropertiesService, PriceService],
  exports: [PropertiesService, PriceService, TypeOrmModule],
})
export class PropertiesModule {}
