import express from 'express';
import { body, query, param } from 'express-validator';
import { successResponse, errorResponse, getPagination, getPaginationMeta } from '../utils/helpers.js';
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
 * @route   GET /api/products
 * @desc    물품 목록 조회 (페이지네이션, 검색, 필터링)
 * @access  Public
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
 * @route   POST /api/products
 * @desc    새 물품 등록
 * @access  Private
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
