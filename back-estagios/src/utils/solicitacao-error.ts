export class SolicitacaoError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'SolicitacaoError'
  }
}
