import { validationResult } from 'express-validator';

// 유효성 검사 결과 확인 미들웨어
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      message: 'Invalid input data',
      details: errors.array()
    });
  }
  
  next();
};

export {
  handleValidationErrors
};
