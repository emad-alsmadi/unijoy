class AppError extends Error {
  statusCode;
  status;

  constructor(message, statusCode, code) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : `${statusCode}`.startsWith('5') ? 'error' : 'error';
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = { AppError };