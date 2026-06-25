export class AppError extends Error {
  constructor(
    public readonly code: string,
    public readonly message: string,
    public readonly statusCode: number = 400,
    public readonly details?: unknown,
  ) {
    super(message)
    this.name = 'AppError'
  }
}

export const Errors = {
  UNAUTHORIZED: () => new AppError('UNAUTHORIZED', 'Não autorizado', 401),
  FORBIDDEN: () => new AppError('FORBIDDEN', 'Acesso negado', 403),
  NOT_FOUND: (resource = 'Recurso') =>
    new AppError('NOT_FOUND', `${resource} não encontrado`, 404),
  CONFLICT: (message: string) => new AppError('CONFLICT', message, 409),
  INVALID_CREDENTIALS: () =>
    new AppError('INVALID_CREDENTIALS', 'E-mail ou senha incorretos', 401),
  ACCOUNT_INACTIVE: () =>
    new AppError('ACCOUNT_INACTIVE', 'Conta desativada. Entre em contato com o suporte.', 403),
  VALIDATION: (details: unknown) =>
    new AppError('VALIDATION_ERROR', 'Dados inválidos', 422, details),
  PAYMENT_FAILED: (message: string) => new AppError('PAYMENT_FAILED', message, 402),
  INTERNAL: () => new AppError('INTERNAL_ERROR', 'Erro interno do servidor', 500),
}
