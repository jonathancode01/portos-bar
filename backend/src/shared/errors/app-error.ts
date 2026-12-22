/** Erro esperado: a mensagem pode ser mostrada a quem chamou a API. */
export class AppError extends Error {
  constructor(
    message: string,
    readonly statusCode = 400,
  ) {
    super(message);
    this.name = 'AppError';
  }
}
