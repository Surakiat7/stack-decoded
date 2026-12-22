// Review case `nest-type-assertion`: the AI's controller, copied verbatim
// (only the route prefix differs so it can live next to the real one).
import { Body, Controller, HttpCode, Post } from '@nestjs/common'
import { CreateTaskDto } from './create-task.dto'

@Controller('ai/tasks')
export class AiPatchTasksController {
  private readonly tasks: Record<string, unknown>[] = []

  @Post()
  @HttpCode(201)
  create(@Body() body: any) {
    const dto = body as CreateTaskDto
    if (!dto.title) {
      return { error: 'title is required' }
    }
    const task = { id: this.tasks.length + 1, ...dto, done: false }
    this.tasks.push(task)
    return task
  }
}
