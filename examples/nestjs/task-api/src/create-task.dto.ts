import { Transform } from 'class-transformer'
import { IsString, Validate, ValidatorConstraint, type ValidatorConstraintInterface } from 'class-validator'

// #region title-rule
/**
 * Task Desk contract: 1–80 Unicode scalar values after trimming.
 * [...value] iterates by code point, so "ที่" counts 3 and an emoji counts 1.
 * We don't rely on @MaxLength here: check what your validator version
 * actually counts before trusting it with a contract.
 */
@ValidatorConstraint({ name: 'titleLength' })
export class TitleLength implements ValidatorConstraintInterface {
  validate(value: unknown) {
    if (typeof value !== 'string') return false
    const n = [...value].length
    return n >= 1 && n <= 80
  }
  defaultMessage() {
    return 'title must be 1–80 characters after trimming'
  }
}
// #endregion

// #region dto
export class CreateTaskDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Validate(TitleLength)
  title!: string
}
// #endregion
