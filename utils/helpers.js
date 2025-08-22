import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// 비밀번호 해싱
const hashPassword = async (password) => {
  const saltRounds = 10;
  return await bcrypt.hash(password, saltRounds);
};

// 비밀번호 검증
const comparePassword = async (password, hashedPassword) => {
  return await bcrypt.compare(password, hashedPassword);
};

// JWT 토큰 생성
const generateToken = (user) => {
  const payload = {
    id: user.id,
    email: user.email,
    role: user.role || 'user'
  };
  
  return jwt.sign(payload, process.env.JWT_SECRET || 'fallback-secret', {
    expiresIn: '24h'
  });
};

// 성공 응답 형식
const successResponse = (res, data, message = 'Success', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data
  });
};

// 에러 응답 형식
const errorResponse = (res, message = 'Error occurred', statusCode = 500, details = null) => {
  const response = {
    success: false,
    error: message
  };
  
  if (details) {
    response.details = details;
  }
  
  return res.status(statusCode).json(response);
};

// 페이지네이션 헬퍼
const getPagination = (page = 1, size = 10) => {
  const limit = size > 100 ? 100 : size; // 최대 100개로 제한
  const offset = (page - 1) * limit;
  
  return { limit, offset };
};

// 페이지네이션 메타데이터 생성
const getPaginationMeta = (count, page, limit) => {
  const totalPages = Math.ceil(count / limit);
  
  return {
    currentPage: parseInt(page),
    totalPages,
    totalItems: count,
    itemsPerPage: limit,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1
  };
};

export {
  hashPassword,
  comparePassword,
  generateToken,
  successResponse,
  errorResponse,
  getPagination,
  getPaginationMeta
};
