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
 * @swagger
 * /api/auth/signup:
 *   post:
 *     tags: [인증]
 *     summary: 회원가입
 *     description: 새로운 사용자 계정을 생성합니다.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - name
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: 사용자 이메일 (로그인 ID)
 *                 example: user@example.com
 *               password:
 *                 type: string
 *                 minLength: 6
 *                 description: 비밀번호 (최소 6자)
 *                 example: password123
 *               name:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 50
 *                 description: 사용자 이름
 *                 example: 홍길동
 *     responses:
 *       201:
 *         description: 회원가입 성공
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/Success'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/User'
 *             example:
 *               success: true
 *               message: 회원가입이 완료되었습니다
 *               data:
 *                 id: 2
 *                 email: user@example.com
 *                 name: 홍길동
 *                 role: user
 *                 createdAt: "2025-08-22T00:16:42.487Z"
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       409:
 *         description: 이메일 중복
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               success: false
 *               error: 이미 존재하는 이메일입니다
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
 * @swagger
 * /api/auth/login:
 *   post:
 *     tags: [인증]
 *     summary: 로그인
 *     description: 이메일과 비밀번호로 로그인하여 JWT 토큰을 발급받습니다.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: 사용자 이메일
 *                 example: admin@example.com
 *               password:
 *                 type: string
 *                 description: 비밀번호
 *                 example: admin123
 *     responses:
 *       200:
 *         description: 로그인 성공
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/Success'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         user:
 *                           $ref: '#/components/schemas/User'
 *                         token:
 *                           type: string
 *                           description: JWT 액세스 토큰
 *                           example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *             example:
 *               success: true
 *               message: 로그인이 완료되었습니다
 *               data:
 *                 user:
 *                   id: 1
 *                   email: admin@example.com
 *                   name: 관리자
 *                   role: admin
 *                 token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         description: 로그인 실패
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               success: false
 *               error: 이메일 또는 비밀번호가 올바르지 않습니다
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
