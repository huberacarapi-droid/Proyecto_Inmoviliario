import { Body, Controller, HttpCode, Module, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../../common/decorators';
import { PropertiesModule } from '../properties/properties.module';
import { ChatDto, PriceSuggestionDto } from './ai.dto';
import { AiService } from './ai.service';

@ApiTags('Inteligencia Artificial')
@Controller('ai')
export class AiController {
  constructor(private readonly ai: AiService) {}

  /** Asistente conversacional: extrae la intención y devuelve inmuebles compatibles. */
  @Public()
  @Throttle({ default: { limit: 40, ttl: 60_000 } })
  @HttpCode(200)
  @Post('chat')
  chat(@Body() dto: ChatDto) {
    return this.ai.chat(dto.messages);
  }

  /** Sugerencia de rango de precio competitivo para propietarios. */
  @Public()
  @HttpCode(200)
  @Post('price-suggestion')
  price(@Body() dto: PriceSuggestionDto) {
    return this.ai.suggestPrice(dto);
  }
}

@Module({
  imports: [PropertiesModule],
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}
