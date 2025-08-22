import express from 'express';
import { body, query, param } from 'express-validator';
import { successResponse, errorResponse, getPagination, getPaginationMeta } from '../../utils/helpers.js';
import { handleValidationErrors } from '../middleware/validation.js';
import { authenticateToken, requireAdmin, requireOwnerOrAdmin } from '../middleware/auth.js';
import prisma from '../lib/prisma.js';

const router = express.Router();

// 물품 생성/수정 유효성 검사 규칙
const productValidation = [
  body('name')
    .notEmpty()
    .withMessage('상품명을 입력해주세요')
    .isLength({ min: 2, max: 100 })
    .withMessage('상품명은 2자 이상 100자 이하여야 합니다'),
  body('description')
    .notEmpty()
    .withMessage('상품 설명을 입력해주세요')
    .isLength({ max: 1000 })
    .withMessage('상품 설명은 1000자 이하여야 합니다'),
  body('price')
    .isNumeric()
    .withMessage('가격은 숫자여야 합니다')
    .isFloat({ min: 0 })
    .withMessage('가격은 0 이상이어야 합니다'),
  body('category')
    .notEmpty()
    .withMessage('카테고리를 선택해주세요')
    .isIn(['electronics', 'clothing', 'books', 'home', 'sports', 'etc'])
    .withMessage('유효한 카테고리를 선택해주세요'),
  body('stock')
    .isInt({ min: 0 })
    .withMessage('재고는 0 이상의 정수여야 합니다'),
  body('images')
    .optional()
    .isArray()
    .withMessage('이미지는 배열 형태여야 합니다')
];

/**
 * @swagger
 * /api/products:
 *   get:
 *     tags: [상품]
 *     summary: 상품 목록 조회
 *     description: 페이지네이션, 검색, 필터링이 지원되는 상품 목록을 조회합니다.
 *     parameters:
 *       - $ref: '#/components/parameters/PageQuery'
 *       - $ref: '#/components/parameters/LimitQuery'
 *       - name: search
 *         in: query
 *         description: 상품명 또는 설명에서 검색할 키워드
 *         required: false
 *         schema:
 *           type: string
 *           maxLength: 100
 *           example: 아이폰
 *       - name: category
 *         in: query
 *         description: 상품 카테고리 필터
 *         required: false
 *         schema:
 *           type: string
 *           enum: [electronics, clothing, books, home, sports, etc]
 *           example: electronics
 *       - name: minPrice
 *         in: query
 *         description: 최소 가격 필터
 *         required: false
 *         schema:
 *           type: number
 *           minimum: 0
 *           example: 100000
 *       - name: maxPrice
 *         in: query
 *         description: 최대 가격 필터
 *         required: false
 *         schema:
 *           type: number
 *           minimum: 0
 *           example: 2000000
 *       - name: sortBy
 *         in: query
 *         description: 정렬 기준
 *         required: false
 *         schema:
 *           type: string
 *           enum: [name, price, createdAt]
 *           default: createdAt
 *       - name: sortOrder
 *         in: query
 *         description: 정렬 순서
 *         required: false
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *     responses:
 *       200:
 *         description: 상품 목록 조회 성공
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
 *                         products:
 *                           type: array
 *                           items:
 *                             $ref: '#/components/schemas/Product'
 *                         meta:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *             example:
 *               success: true
 *               message: 물품 목록 조회 완료
 *               data:
 *                 products:
 *                   - id: 1
 *                     name: 아이폰 14
 *                     description: 최신 아이폰 14 모델입니다
 *                     price: 1200000
 *                     category: electronics
 *                     stock: 50
 *                     status: active
 *                 meta:
 *                   currentPage: 1
 *                   totalPages: 1
 *                   totalItems: 3
 *                   itemsPerPage: 10
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 */
router.get('/', 
  [
    query('page').optional().isInt({ min: 1 }).withMessage('페이지는 1 이상의 정수여야 합니다'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit은 1-100 사이의 정수여야 합니다'),
    query('search').optional().isLength({ max: 100 }).withMessage('검색어는 100자 이하여야 합니다'),
    query('category').optional().isIn(['electronics', 'clothing', 'books', 'home', 'sports', 'etc']).withMessage('유효한 카테고리를 선택해주세요'),
    query('minPrice').optional().isFloat({ min: 0 }).withMessage('최소 가격은 0 이상이어야 합니다'),
    query('maxPrice').optional().isFloat({ min: 0 }).withMessage('최대 가격은 0 이상이어야 합니다'),
    query('sortBy').optional().isIn(['name', 'price', 'createdAt']).withMessage('정렬 기준이 유효하지 않습니다'),
    query('sortOrder').optional().isIn(['asc', 'desc']).withMessage('정렬 순서는 asc 또는 desc여야 합니다')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { 
        page = 1, 
        limit = 10, 
        search, 
        category, 
        minPrice, 
        maxPrice, 
        sortBy = 'createdAt', 
        sortOrder = 'desc' 
      } = req.query;

      // Prisma 쿼리 조건 구성
      const where = {
        status: 'active',
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } }
          ]
        }),
        ...(category && { category }),
        ...(minPrice && { price: { gte: parseFloat(minPrice) } }),
        ...(maxPrice && { price: { lte: parseFloat(maxPrice) } }),
        ...(minPrice && maxPrice && {
          price: {
            gte: parseFloat(minPrice),
            lte: parseFloat(maxPrice)
          }
        })
      };

      // 정렬 조건
      const orderBy = {};
      orderBy[sortBy] = sortOrder;

      // 페이지네이션
      const { limit: pageLimit, offset } = getPagination(page, limit);

      // 총 개수 조회
      const totalCount = await prisma.product.count({ where });

      // 상품 목록 조회
      const products = await prisma.product.findMany({
        where,
        orderBy,
        skip: offset,
        take: pageLimit
      });

      const meta = getPaginationMeta(totalCount, page, pageLimit);

      return successResponse(res, {
        products,
        meta
      }, '물품 목록 조회 완료');
    } catch (error) {
      console.error('Products list error:', error);
      return errorResponse(res, '물품 목록 조회 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   GET /api/products/:id
 * @desc    특정 물품 상세 조회
 * @access  Public
 */
router.get('/:id', 
  [
    param('id').isInt({ min: 1 }).withMessage('유효한 상품 ID를 입력해주세요')
  ],
  handleValidationErrors,
  (req, res) => {
    try {
      const productId = parseInt(req.params.id);
      const product = products.find(p => p.id === productId && p.status === 'active');

      if (!product) {
        return errorResponse(res, '상품을 찾을 수 없습니다', 404);
      }

      return successResponse(res, product, '상품 상세 조회 완료');
    } catch (error) {
      console.error('Product detail error:', error);
      return errorResponse(res, '상품 상세 조회 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @swagger
 * /api/products:
 *   post:
 *     tags: [상품]
 *     summary: 상품 등록
 *     description: 새로운 상품을 등록합니다. (로그인 필요)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - description
 *               - price
 *               - category
 *               - stock
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 100
 *                 description: 상품명
 *                 example: 갤럭시 S24
 *               description:
 *                 type: string
 *                 maxLength: 1000
 *                 description: 상품 설명
 *                 example: 최신 갤럭시 스마트폰입니다.
 *               price:
 *                 type: number
 *                 minimum: 0
 *                 description: 상품 가격 (원)
 *                 example: 1300000
 *               category:
 *                 type: string
 *                 enum: [electronics, clothing, books, home, sports, etc]
 *                 description: 상품 카테고리
 *                 example: electronics
 *               stock:
 *                 type: integer
 *                 minimum: 0
 *                 description: 재고 수량
 *                 example: 30
 *               images:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: 상품 이미지 URL 목록
 *                 example: ["galaxy-s24-1.jpg", "galaxy-s24-2.jpg"]
 *     responses:
 *       201:
 *         description: 상품 등록 성공
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/Success'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/Product'
 *             example:
 *               success: true
 *               message: 상품이 등록되었습니다
 *               data:
 *                 id: 4
 *                 name: 갤럭시 S24
 *                 description: 최신 갤럭시 스마트폰입니다.
 *                 price: 1300000
 *                 category: electronics
 *                 stock: 30
 *                 sellerId: 1
 *                 status: active
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
router.post('/', authenticateToken, productValidation, handleValidationErrors, (req, res) => {
  try {
    const { name, description, price, category, stock, images } = req.body;

    const newProduct = {
      id: nextProductId++,
      name,
      description,
      price: parseFloat(price),
      category,
      stock: parseInt(stock),
      images: images || [],
      sellerId: req.user.id,
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    products.push(newProduct);

    return successResponse(res, newProduct, '상품이 등록되었습니다', 201);
  } catch (error) {
    console.error('Product creation error:', error);
    return errorResponse(res, '상품 등록 중 오류가 발생했습니다', 500);
  }
});

/**
 * @route   PUT /api/products/:id
 * @desc    물품 정보 수정
 * @access  Private (본인 또는 관리자)
 */
router.put('/:id', 
  authenticateToken,
  [
    param('id').isInt({ min: 1 }).withMessage('유효한 상품 ID를 입력해주세요'),
    ...productValidation.map(validation => validation.optional())
  ],
  handleValidationErrors,
  (req, res) => {
    try {
      const productId = parseInt(req.params.id);
      const productIndex = products.findIndex(p => p.id === productId);

      if (productIndex === -1) {
        return errorResponse(res, '상품을 찾을 수 없습니다', 404);
      }

      const product = products[productIndex];

      // 권한 확인 (본인 또는 관리자)
      if (product.sellerId !== req.user.id && req.user.role !== 'admin') {
        return errorResponse(res, '상품을 수정할 권한이 없습니다', 403);
      }

      const { name, description, price, category, stock, images, status } = req.body;

      // 필드 업데이트
      if (name !== undefined) product.name = name;
      if (description !== undefined) product.description = description;
      if (price !== undefined) product.price = parseFloat(price);
      if (category !== undefined) product.category = category;
      if (stock !== undefined) product.stock = parseInt(stock);
      if (images !== undefined) product.images = images;
      if (status !== undefined && req.user.role === 'admin') product.status = status;

      product.updatedAt = new Date().toISOString();

      return successResponse(res, product, '상품 정보가 수정되었습니다');
    } catch (error) {
      console.error('Product update error:', error);
      return errorResponse(res, '상품 수정 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   DELETE /api/products/:id
 * @desc    물품 삭제 (soft delete)
 * @access  Private (본인 또는 관리자)
 */
router.delete('/:id', 
  authenticateToken,
  [
    param('id').isInt({ min: 1 }).withMessage('유효한 상품 ID를 입력해주세요')
  ],
  handleValidationErrors,
  (req, res) => {
    try {
      const productId = parseInt(req.params.id);
      const productIndex = products.findIndex(p => p.id === productId);

      if (productIndex === -1) {
        return errorResponse(res, '상품을 찾을 수 없습니다', 404);
      }

      const product = products[productIndex];

      // 권한 확인 (본인 또는 관리자)
      if (product.sellerId !== req.user.id && req.user.role !== 'admin') {
        return errorResponse(res, '상품을 삭제할 권한이 없습니다', 403);
      }

      // Soft delete
      product.status = 'deleted';
      product.updatedAt = new Date().toISOString();

      return successResponse(res, null, '상품이 삭제되었습니다');
    } catch (error) {
      console.error('Product deletion error:', error);
      return errorResponse(res, '상품 삭제 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   GET /api/products/my/list
 * @desc    내가 등록한 물품 목록 조회
 * @access  Private
 */
router.get('/my/list', authenticateToken, (req, res) => {
  try {
    const userProducts = products.filter(p => p.sellerId === req.user.id);

    return successResponse(res, userProducts, '내 상품 목록 조회 완료');
  } catch (error) {
    console.error('My products error:', error);
    return errorResponse(res, '내 상품 목록 조회 중 오류가 발생했습니다', 500);
  }
});

export default router;
