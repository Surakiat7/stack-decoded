import { Body, Controller, HttpCode, Post } from '@nestjs/common'
import { CreateTaskDto } from './create-task.dto'

@Controller('tasks')
export class TasksController {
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
