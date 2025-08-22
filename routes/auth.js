import express from 'express';
import { body } from 'express-validator';
import { hashPassword, comparePassword, generateToken, successResponse, errorResponse } from '../utils/helpers.js';
import { handleValidationErrors } from '../middleware/validation.js';
import { authenticateToken } from '../middleware/auth.js';
import prisma from '../lib/prisma.js';

const router = express.Router();

// 회원가입 유효성 검사 규칙
const signupValidation = [
  body('email')
    .isEmail()
    .withMessage('유효한 이메일 주소를 입력해주세요')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 6 })
    .withMessage('비밀번호는 최소 6자 이상이어야 합니다'),
  body('name')
    .notEmpty()
    .withMessage('이름을 입력해주세요')
    .isLength({ min: 2, max: 50 })
    .withMessage('이름은 2자 이상 50자 이하여야 합니다')
];

// 로그인 유효성 검사 규칙
const loginValidation = [
  body('email')
    .isEmail()
    .withMessage('유효한 이메일 주소를 입력해주세요')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('비밀번호를 입력해주세요')
];

/**
 * @route   POST /api/auth/signup
 * @desc    사용자 회원가입
 * @access  Public
 */
router.post('/signup', signupValidation, handleValidationErrors, async (req, res) => {
  try {
    const { email, password, name } = req.body;

    // 이메일 중복 확인
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });
    
    if (existingUser) {
      return errorResponse(res, '이미 존재하는 이메일입니다', 409);
    }

    // 비밀번호 해싱
    const hashedPassword = await hashPassword(password);

    // 새 사용자 생성
    const newUser = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        role: 'user'
      }
    });

    // 응답에서 패스워드 제외
    const { password: _, ...userWithoutPassword } = newUser;

    return successResponse(res, userWithoutPassword, '회원가입이 완료되었습니다', 201);
  } catch (error) {
    console.error('Signup error:', error);
    return errorResponse(res, '회원가입 중 오류가 발생했습니다', 500);
  }
});

/**
 * @route   POST /api/auth/login
 * @desc    사용자 로그인
 * @access  Public
 */
router.post('/login', loginValidation, handleValidationErrors, async (req, res) => {
  try {
    const { email, password } = req.body;

    // 사용자 찾기
    const user = await prisma.user.findUnique({
      where: { email }
    });
    
    if (!user) {
      return errorResponse(res, '이메일 또는 비밀번호가 올바르지 않습니다', 401);
    }

    // 비밀번호 확인
    const isValidPassword = await comparePassword(password, user.password);
    if (!isValidPassword) {
      return errorResponse(res, '이메일 또는 비밀번호가 올바르지 않습니다', 401);
    }

    // JWT 토큰 생성
    const token = generateToken(user);

    // 응답에서 패스워드 제외
    const { password: _, ...userWithoutPassword } = user;

    return successResponse(res, {
      user: userWithoutPassword,
      token
    }, '로그인이 완료되었습니다');
  } catch (error) {
    console.error('Login error:', error);
    return errorResponse(res, '로그인 중 오류가 발생했습니다', 500);
  }
});

/**
 * @route   GET /api/auth/profile
 * @desc    사용자 프로필 조회
 * @access  Private
 */
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id }
    });
    
    if (!user) {
      return errorResponse(res, '사용자를 찾을 수 없습니다', 404);
    }

    // 응답에서 패스워드 제외
    const { password: _, ...userWithoutPassword } = user;

    return successResponse(res, userWithoutPassword, '프로필 조회 완료');
  } catch (error) {
    console.error('Profile error:', error);
    return errorResponse(res, '프로필 조회 중 오류가 발생했습니다', 500);
  }
});

/**
 * @route   PUT /api/auth/profile
 * @desc    사용자 프로필 수정
 * @access  Private
 */
router.put('/profile', 
  authenticateToken,
  [
    body('name')
      .optional()
      .isLength({ min: 2, max: 50 })
      .withMessage('이름은 2자 이상 50자 이하여야 합니다')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { name } = req.body;
      
      const user = await prisma.user.findUnique({
        where: { id: req.user.id }
      });
      
      if (!user) {
        return errorResponse(res, '사용자를 찾을 수 없습니다', 404);
      }

      // 프로필 업데이트
      const updatedUser = await prisma.user.update({
        where: { id: req.user.id },
        data: {
          ...(name && { name })
        }
      });

      // 응답에서 패스워드 제외
      const { password: _, ...userWithoutPassword } = updatedUser;

      return successResponse(res, userWithoutPassword, '프로필이 수정되었습니다');
    } catch (error) {
      console.error('Profile update error:', error);
      return errorResponse(res, '프로필 수정 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   POST /api/auth/logout
 * @desc    사용자 로그아웃
 * @access  Private
 */
router.post('/logout', authenticateToken, (req, res) => {
  // JWT는 상태가 없으므로 클라이언트에서 토큰을 삭제하도록 안내
  return successResponse(res, null, '로그아웃이 완료되었습니다. 클라이언트에서 토큰을 삭제해주세요.');
});

export default router;
