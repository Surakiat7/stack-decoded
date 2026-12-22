import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import { contractPipe } from './validation'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  app.useGlobalPipes(contractPipe())
  await app.listen(3001)
  console.log('Task API on http://localhost:3001')
}
bootstrap()
