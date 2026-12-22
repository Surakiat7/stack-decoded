import { HttpStatus, ValidationPipe } from '@nestjs/common'

// #region default
/** What you get with no options. */
export const defaultPipe = () => new ValidationPipe()
// #endregion

// #region contract
/** Configured to match the Task Desk contract. */
export const contractPipe = () =>
  new ValidationPipe({
    whitelist: true, // strip properties without decorators…
    forbidNonWhitelisted: true, // …and reject the request if any were sent
    transform: true, // hand the controller the transformed (trimmed) DTO
    errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY, // contract: 422, Nest default: 400
  })
// #endregion
