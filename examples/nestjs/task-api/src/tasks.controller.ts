import { Body, Controller, HttpCode, Post } from '@nestjs/common'
import { CreateTaskDto } from './create-task.dto'

export type Task = { id: number; title: string; done: boolean }

@Controller('tasks')
export class TasksController {
  private readonly tasks: Task[] = []

  // #region create
  @Post()
  @HttpCode(201)
  create(@Body() body: CreateTaskDto): Task {
    const task = { id: this.tasks.length + 1, title: body.title, done: false }
    this.tasks.push(task)
    return task
  }
  // #endregion
}
