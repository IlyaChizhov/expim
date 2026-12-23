import { ValidationPipe } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { Max, Min, IsInt, registerDecorator, ValidationArguments } from 'class-validator';
import { ApiException } from './api.exception';
import { isCalendarDate, today } from './dates';

// Верхние границы держат суммы далеко от Number.MAX_SAFE_INTEGER:
// одна операция не больше 10^12 копеек.
export const MAX_QTY = 10_000;
export const MAX_PRICE_KOP = 100_000_000;
export const MAX_EXPENSE_KOP = 10_000_000_000;
const MIN_DATE = '2000-01-01';

type Check = (value: unknown, args: ValidationArguments) => boolean;

const rule = (name: string, message: string, validate: Check): PropertyDecorator =>
  (target, property) =>
    registerDecorator({
      name,
      target: target.constructor,
      propertyName: property as string,
      options: { message },
      validator: { validate: (value, args) => validate(value, args!) },
    });

export const IsDay = () => rule('isDay', 'Укажите существующую дату в формате ГГГГ-ММ-ДД', isCalendarDate);

/** Дата операции: существующая, не раньше 2000 года и не в будущем по Москве. */
export const IsOperationDay = () =>
  rule(
    'isOperationDay',
    'Укажите существующую дату не позже сегодняшней',
    (value) => isCalendarDate(value) && value >= MIN_DATE && value <= today(),
  );

export const NotBefore = (property: string, message: string) =>
  rule('notBefore', message, (value, { object }) => {
    const start = (object as Record<string, unknown>)[property];
    return typeof start !== 'string' || typeof value !== 'string' || value >= start;
  });

const integerBetween = (min: number, max: number, message: string): PropertyDecorator => {
  return (target, property) => {
    IsInt({ message })(target, property);
    Min(min, { message })(target, property);
    Max(max, { message })(target, property);
  };
};

export const IntBetween = (min: number, max: number, label: string) =>
  integerBetween(min, max, `${label}: нужно целое число от ${min} до ${max}`);

/** Сумма приходит в копейках, но человек вводит рубли, поэтому и ошибка в рублях. */
export const MoneyBetween = (min: number, max: number, label: string) =>
  integerBetween(min, max, `${label}: от ${rubles(min)} до ${rubles(max)} ₽`);

const rubles = (kopecks: number) => (kopecks / 100).toLocaleString('ru-RU');

/** Пустой параметр адреса (?from=) означает, что фильтр не задан. */
export const EmptyAsAbsent = () => Transform(({ value }) => (value === '' ? undefined : value));

/** Для чисел из строки запроса: в теле запроса числа приходят числами. */
export const QueryNumber = () =>
  Transform(({ value }) => (value === '' || value === undefined ? undefined : Number(value)));

export const createValidationPipe = () =>
  new ValidationPipe({
    transform: true,
    whitelist: true,
    stopAtFirstError: true,
    exceptionFactory: ([error]) => {
      // Так Nest сообщает, что вместо объекта пришёл массив.
      if (!error?.constraints || error.constraints.isObject) {
        return new ApiException({ message: 'Некорректный запрос' });
      }
      return new ApiException({ message: Object.values(error.constraints)[0], field: error.property });
    },
  });
