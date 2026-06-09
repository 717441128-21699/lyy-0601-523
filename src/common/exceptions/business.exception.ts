import { HttpException, HttpStatus } from '@nestjs/common';

export class BusinessException extends HttpException {
  constructor(message: string, statusCode: number = HttpStatus.BAD_REQUEST) {
    super(message, statusCode);
  }
}

export class NotFoundException extends BusinessException {
  constructor(message: string = '资源不存在') {
    super(message, HttpStatus.NOT_FOUND);
  }
}

export class ConflictException extends BusinessException {
  constructor(message: string = '资源冲突') {
    super(message, HttpStatus.CONFLICT);
  }
}

export class ForbiddenException extends BusinessException {
  constructor(message: string = '禁止访问') {
    super(message, HttpStatus.FORBIDDEN);
  }
}

export class UnauthorizedException extends BusinessException {
  constructor(message: string = '未授权') {
    super(message, HttpStatus.UNAUTHORIZED);
  }
}

export class ValidationException extends BusinessException {
  constructor(message: string = '参数验证失败') {
    super(message, HttpStatus.BAD_REQUEST);
  }
}
