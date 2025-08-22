import express from 'express';
import { body, query, param } from 'express-validator';
import { successResponse, errorResponse, getPagination, getPaginationMeta } from '../../utils/helpers.js';
import { handleValidationErrors } from '../middleware/validation.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// 임시 찜하기 데이터
let wishlistItems = [
  {
    id: 1,
    userId: 1,
    productId: 2,
    createdAt: new Date().toISOString()
  }
];
let nextWishlistId = 2;

/**
 * @route   GET /api/wishlist
 * @desc    내 찜하기 목록 조회 (페이지네이션)
 * @access  Private
 */
router.get('/',
  authenticateToken,
  [
    query('page').optional().isInt({ min: 1 }).withMessage('페이지는 1 이상의 정수여야 합니다'),
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit은 1-50 사이의 정수여야 합니다'),
    query('sortBy').optional().isIn(['createdAt', 'productName']).withMessage('정렬 기준이 유효하지 않습니다'),
    query('sortOrder').optional().isIn(['asc', 'desc']).withMessage('정렬 순서는 asc 또는 desc여야 합니다')
  ],
  handleValidationErrors,
  (req, res) => {
    try {
      const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

      // 사용자의 찜하기 목록 필터링
      let userWishlist = wishlistItems.filter(item => item.userId === req.user.id);

      // 상품 정보도 함께 조회하기 위해 임시 상품 데이터 가져오기
      // 실제 프로젝트에서는 JOIN 쿼리나 populate 사용
      const products = require('./products.js'); // 임시로 products 모듈에서 데이터 가져오기
      
      // 찜하기 아이템에 상품 정보 추가
      const wishlistWithProducts = userWishlist.map(item => {
        // 여기서는 간단히 상품 정보를 시뮬레이션
        const product = {
          id: item.productId,
          name: item.productId === 1 ? '아이폰 14' : '맥북 프로',
          price: item.productId === 1 ? 1200000 : 2500000,
          category: 'electronics',
          images: [`product-${item.productId}.jpg`]
        };
        
        return {
          ...item,
          product
        };
      });

      // 정렬
      wishlistWithProducts.sort((a, b) => {
        let comparison = 0;
        
        if (sortBy === 'createdAt') {
          comparison = new Date(a.createdAt) - new Date(b.createdAt);
        } else if (sortBy === 'productName') {
          comparison = a.product.name.localeCompare(b.product.name);
        }

        return sortOrder === 'desc' ? -comparison : comparison;
      });

      // 페이지네이션
      const { limit: pageLimit, offset } = getPagination(page, limit);
      const paginatedWishlist = wishlistWithProducts.slice(offset, offset + pageLimit);
      const meta = getPaginationMeta(wishlistWithProducts.length, page, pageLimit);

      return successResponse(res, {
        wishlist: paginatedWishlist,
        meta
      }, '찜하기 목록 조회 완료');
    } catch (error) {
      console.error('Wishlist error:', error);
      return errorResponse(res, '찜하기 목록 조회 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   POST /api/wishlist/product/:productId
 * @desc    상품을 찜하기에 추가
 * @access  Private
 */
router.post('/product/:productId',
  authenticateToken,
  [
    param('productId').isInt({ min: 1 }).withMessage('유효한 상품 ID를 입력해주세요')
  ],
  handleValidationErrors,
  (req, res) => {
    try {
      const productId = parseInt(req.params.productId);

      // 이미 찜하기에 있는지 확인
      const existingItem = wishlistItems.find(item => 
        item.userId === req.user.id && item.productId === productId
      );

      if (existingItem) {
        return errorResponse(res, '이미 찜하기에 추가된 상품입니다', 409);
      }

      // 상품이 존재하는지 확인 (실제 프로젝트에서는 products 테이블 조회)
      // 여기서는 간단히 시뮬레이션
      if (productId > 2) {
        return errorResponse(res, '존재하지 않는 상품입니다', 404);
      }

      const newWishlistItem = {
        id: nextWishlistId++,
        userId: req.user.id,
        productId,
        createdAt: new Date().toISOString()
      };

      wishlistItems.push(newWishlistItem);

      return successResponse(res, newWishlistItem, '상품이 찜하기에 추가되었습니다', 201);
    } catch (error) {
      console.error('Add to wishlist error:', error);
      return errorResponse(res, '찜하기 추가 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   DELETE /api/wishlist/product/:productId
 * @desc    찜하기에서 상품 제거
 * @access  Private
 */
router.delete('/product/:productId',
  authenticateToken,
  [
    param('productId').isInt({ min: 1 }).withMessage('유효한 상품 ID를 입력해주세요')
  ],
  handleValidationErrors,
  (req, res) => {
    try {
      const productId = parseInt(req.params.productId);

      const itemIndex = wishlistItems.findIndex(item => 
        item.userId === req.user.id && item.productId === productId
      );

      if (itemIndex === -1) {
        return errorResponse(res, '찜하기에서 해당 상품을 찾을 수 없습니다', 404);
      }

      wishlistItems.splice(itemIndex, 1);

      return successResponse(res, null, '상품이 찜하기에서 제거되었습니다');
    } catch (error) {
      console.error('Remove from wishlist error:', error);
      return errorResponse(res, '찜하기 제거 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   DELETE /api/wishlist/:id
 * @desc    찜하기 아이템을 ID로 제거
 * @access  Private
 */
router.delete('/:id',
  authenticateToken,
  [
    param('id').isInt({ min: 1 }).withMessage('유효한 찜하기 ID를 입력해주세요')
  ],
  handleValidationErrors,
  (req, res) => {
    try {
      const wishlistId = parseInt(req.params.id);

      const itemIndex = wishlistItems.findIndex(item => 
        item.id === wishlistId && item.userId === req.user.id
      );

      if (itemIndex === -1) {
        return errorResponse(res, '찜하기 아이템을 찾을 수 없습니다', 404);
      }

      wishlistItems.splice(itemIndex, 1);

      return successResponse(res, null, '찜하기 아이템이 제거되었습니다');
    } catch (error) {
      console.error('Remove wishlist item error:', error);
      return errorResponse(res, '찜하기 아이템 제거 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   GET /api/wishlist/check/:productId
 * @desc    특정 상품이 찜하기에 있는지 확인
 * @access  Private
 */
router.get('/check/:productId',
  authenticateToken,
  [
    param('productId').isInt({ min: 1 }).withMessage('유효한 상품 ID를 입력해주세요')
  ],
  handleValidationErrors,
  (req, res) => {
    try {
      const productId = parseInt(req.params.productId);

      const isWishlisted = wishlistItems.some(item => 
        item.userId === req.user.id && item.productId === productId
      );

      return successResponse(res, { isWishlisted }, '찜하기 상태 확인 완료');
    } catch (error) {
      console.error('Check wishlist error:', error);
      return errorResponse(res, '찜하기 상태 확인 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   POST /api/wishlist/bulk
 * @desc    여러 상품을 한번에 찜하기에 추가
 * @access  Private
 */
router.post('/bulk',
  authenticateToken,
  [
    body('productIds')
      .isArray({ min: 1 })
      .withMessage('상품 ID 배열을 입력해주세요'),
    body('productIds.*')
      .isInt({ min: 1 })
      .withMessage('유효한 상품 ID를 입력해주세요')
  ],
  handleValidationErrors,
  (req, res) => {
    try {
      const { productIds } = req.body;
      const addedItems = [];
      const errors = [];

      for (const productId of productIds) {
        // 이미 찜하기에 있는지 확인
        const existingItem = wishlistItems.find(item => 
          item.userId === req.user.id && item.productId === productId
        );

        if (existingItem) {
          errors.push({ productId, message: '이미 찜하기에 추가된 상품입니다' });
          continue;
        }

        // 상품 존재 확인 (실제로는 DB 조회)
        if (productId > 2) {
          errors.push({ productId, message: '존재하지 않는 상품입니다' });
          continue;
        }

        const newWishlistItem = {
          id: nextWishlistId++,
          userId: req.user.id,
          productId,
          createdAt: new Date().toISOString()
        };

        wishlistItems.push(newWishlistItem);
        addedItems.push(newWishlistItem);
      }

      return successResponse(res, {
        added: addedItems,
        errors
      }, `${addedItems.length}개의 상품이 찜하기에 추가되었습니다`, 201);
    } catch (error) {
      console.error('Bulk add to wishlist error:', error);
      return errorResponse(res, '일괄 찜하기 추가 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   DELETE /api/wishlist/clear
 * @desc    찜하기 목록 전체 삭제
 * @access  Private
 */
router.delete('/clear', authenticateToken, (req, res) => {
  try {
    const userItemsCount = wishlistItems.filter(item => item.userId === req.user.id).length;
    
    wishlistItems = wishlistItems.filter(item => item.userId !== req.user.id);

    return successResponse(res, { deletedCount: userItemsCount }, '찜하기 목록이 모두 삭제되었습니다');
  } catch (error) {
    console.error('Clear wishlist error:', error);
    return errorResponse(res, '찜하기 목록 삭제 중 오류가 발생했습니다', 500);
  }
});

/**
 * @route   GET /api/wishlist/count
 * @desc    내 찜하기 개수 조회
 * @access  Private
 */
router.get('/count', authenticateToken, (req, res) => {
  try {
    const count = wishlistItems.filter(item => item.userId === req.user.id).length;

    return successResponse(res, { count }, '찜하기 개수 조회 완료');
  } catch (error) {
    console.error('Wishlist count error:', error);
    return errorResponse(res, '찜하기 개수 조회 중 오류가 발생했습니다', 500);
  }
});

export default router;
