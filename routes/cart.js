import express from 'express';
import { body, query, param } from 'express-validator';
import { successResponse, errorResponse } from '../../utils/helpers.js';
import { handleValidationErrors } from '../middleware/validation.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// 임시 장바구니 데이터
let cartItems = [
  {
    id: 1,
    userId: 1,
    productId: 1,
    quantity: 2,
    addedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];
let nextCartId = 2;

/**
 * @route   GET /api/cart
 * @desc    내 장바구니 목록 조회
 * @access  Private
 */
router.get('/', authenticateToken, (req, res) => {
  try {
    // 사용자의 장바구니 아이템 필터링
    const userCartItems = cartItems.filter(item => item.userId === req.user.id);

    // 상품 정보도 함께 조회하기 위해 임시 상품 데이터 가져오기
    // 실제 프로젝트에서는 JOIN 쿼리나 populate 사용
    const cartWithProducts = userCartItems.map(item => {
      // 임시 상품 정보 시뮬레이션
      const product = {
        id: item.productId,
        name: item.productId === 1 ? '아이폰 14' : '맥북 프로',
        price: item.productId === 1 ? 1200000 : 2500000,
        category: 'electronics',
        images: [`product-${item.productId}.jpg`],
        stock: 50
      };
      
      return {
        ...item,
        product,
        totalPrice: product.price * item.quantity
      };
    });

    // 총 금액 계산
    const totalAmount = cartWithProducts.reduce((sum, item) => sum + item.totalPrice, 0);
    const totalQuantity = cartWithProducts.reduce((sum, item) => sum + item.quantity, 0);

    return successResponse(res, {
      items: cartWithProducts,
      summary: {
        totalItems: cartWithProducts.length,
        totalQuantity,
        totalAmount
      }
    }, '장바구니 조회 완료');
  } catch (error) {
    console.error('Cart error:', error);
    return errorResponse(res, '장바구니 조회 중 오류가 발생했습니다', 500);
  }
});

/**
 * @route   POST /api/cart/product/:productId
 * @desc    상품을 장바구니에 추가
 * @access  Private
 */
router.post('/product/:productId',
  authenticateToken,
  [
    param('productId').isInt({ min: 1 }).withMessage('유효한 상품 ID를 입력해주세요'),
    body('quantity')
      .optional()
      .isInt({ min: 1, max: 99 })
      .withMessage('수량은 1-99 사이의 정수여야 합니다')
  ],
  handleValidationErrors,
  (req, res) => {
    try {
      const productId = parseInt(req.params.productId);
      const { quantity = 1 } = req.body;

      // 상품이 존재하는지 확인 (실제 프로젝트에서는 products 테이블 조회)
      if (productId > 2) {
        return errorResponse(res, '존재하지 않는 상품입니다', 404);
      }

      // 이미 장바구니에 있는지 확인
      const existingItemIndex = cartItems.findIndex(item => 
        item.userId === req.user.id && item.productId === productId
      );

      if (existingItemIndex !== -1) {
        // 기존 아이템의 수량 업데이트
        cartItems[existingItemIndex].quantity += quantity;
        cartItems[existingItemIndex].updatedAt = new Date().toISOString();

        return successResponse(res, cartItems[existingItemIndex], '장바구니 수량이 업데이트되었습니다');
      } else {
        // 새 아이템 추가
        const newCartItem = {
          id: nextCartId++,
          userId: req.user.id,
          productId,
          quantity,
          addedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        cartItems.push(newCartItem);

        return successResponse(res, newCartItem, '상품이 장바구니에 추가되었습니다', 201);
      }
    } catch (error) {
      console.error('Add to cart error:', error);
      return errorResponse(res, '장바구니 추가 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   PUT /api/cart/:id
 * @desc    장바구니 아이템 수량 수정
 * @access  Private
 */
router.put('/:id',
  authenticateToken,
  [
    param('id').isInt({ min: 1 }).withMessage('유효한 장바구니 ID를 입력해주세요'),
    body('quantity')
      .isInt({ min: 1, max: 99 })
      .withMessage('수량은 1-99 사이의 정수여야 합니다')
  ],
  handleValidationErrors,
  (req, res) => {
    try {
      const cartId = parseInt(req.params.id);
      const { quantity } = req.body;

      const itemIndex = cartItems.findIndex(item => 
        item.id === cartId && item.userId === req.user.id
      );

      if (itemIndex === -1) {
        return errorResponse(res, '장바구니 아이템을 찾을 수 없습니다', 404);
      }

      cartItems[itemIndex].quantity = quantity;
      cartItems[itemIndex].updatedAt = new Date().toISOString();

      return successResponse(res, cartItems[itemIndex], '장바구니 수량이 수정되었습니다');
    } catch (error) {
      console.error('Update cart item error:', error);
      return errorResponse(res, '장바구니 수량 수정 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   DELETE /api/cart/:id
 * @desc    장바구니에서 아이템 제거
 * @access  Private
 */
router.delete('/:id',
  authenticateToken,
  [
    param('id').isInt({ min: 1 }).withMessage('유효한 장바구니 ID를 입력해주세요')
  ],
  handleValidationErrors,
  (req, res) => {
    try {
      const cartId = parseInt(req.params.id);

      const itemIndex = cartItems.findIndex(item => 
        item.id === cartId && item.userId === req.user.id
      );

      if (itemIndex === -1) {
        return errorResponse(res, '장바구니 아이템을 찾을 수 없습니다', 404);
      }

      cartItems.splice(itemIndex, 1);

      return successResponse(res, null, '장바구니에서 아이템이 제거되었습니다');
    } catch (error) {
      console.error('Remove cart item error:', error);
      return errorResponse(res, '장바구니 아이템 제거 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   DELETE /api/cart/product/:productId
 * @desc    특정 상품을 장바구니에서 제거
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

      const itemIndex = cartItems.findIndex(item => 
        item.userId === req.user.id && item.productId === productId
      );

      if (itemIndex === -1) {
        return errorResponse(res, '장바구니에서 해당 상품을 찾을 수 없습니다', 404);
      }

      cartItems.splice(itemIndex, 1);

      return successResponse(res, null, '상품이 장바구니에서 제거되었습니다');
    } catch (error) {
      console.error('Remove product from cart error:', error);
      return errorResponse(res, '장바구니에서 상품 제거 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   POST /api/cart/bulk
 * @desc    여러 상품을 한번에 장바구니에 추가
 * @access  Private
 */
router.post('/bulk',
  authenticateToken,
  [
    body('items')
      .isArray({ min: 1 })
      .withMessage('상품 배열을 입력해주세요'),
    body('items.*.productId')
      .isInt({ min: 1 })
      .withMessage('유효한 상품 ID를 입력해주세요'),
    body('items.*.quantity')
      .isInt({ min: 1, max: 99 })
      .withMessage('수량은 1-99 사이의 정수여야 합니다')
  ],
  handleValidationErrors,
  (req, res) => {
    try {
      const { items } = req.body;
      const addedItems = [];
      const updatedItems = [];
      const errors = [];

      for (const item of items) {
        const { productId, quantity } = item;

        // 상품 존재 확인 (실제로는 DB 조회)
        if (productId > 2) {
          errors.push({ productId, message: '존재하지 않는 상품입니다' });
          continue;
        }

        // 이미 장바구니에 있는지 확인
        const existingItemIndex = cartItems.findIndex(cartItem => 
          cartItem.userId === req.user.id && cartItem.productId === productId
        );

        if (existingItemIndex !== -1) {
          // 기존 아이템 수량 업데이트
          cartItems[existingItemIndex].quantity += quantity;
          cartItems[existingItemIndex].updatedAt = new Date().toISOString();
          updatedItems.push(cartItems[existingItemIndex]);
        } else {
          // 새 아이템 추가
          const newCartItem = {
            id: nextCartId++,
            userId: req.user.id,
            productId,
            quantity,
            addedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };

          cartItems.push(newCartItem);
          addedItems.push(newCartItem);
        }
      }

      return successResponse(res, {
        added: addedItems,
        updated: updatedItems,
        errors
      }, `${addedItems.length + updatedItems.length}개의 상품이 장바구니에 처리되었습니다`, 201);
    } catch (error) {
      console.error('Bulk add to cart error:', error);
      return errorResponse(res, '일괄 장바구니 추가 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   DELETE /api/cart/clear
 * @desc    장바구니 전체 비우기
 * @access  Private
 */
router.delete('/clear', authenticateToken, (req, res) => {
  try {
    const userItemsCount = cartItems.filter(item => item.userId === req.user.id).length;
    
    cartItems = cartItems.filter(item => item.userId !== req.user.id);

    return successResponse(res, { deletedCount: userItemsCount }, '장바구니가 모두 비워졌습니다');
  } catch (error) {
    console.error('Clear cart error:', error);
    return errorResponse(res, '장바구니 비우기 중 오류가 발생했습니다', 500);
  }
});

/**
 * @route   GET /api/cart/count
 * @desc    장바구니 아이템 개수 조회
 * @access  Private
 */
router.get('/count', authenticateToken, (req, res) => {
  try {
    const userCartItems = cartItems.filter(item => item.userId === req.user.id);
    const totalQuantity = userCartItems.reduce((sum, item) => sum + item.quantity, 0);

    return successResponse(res, { 
      itemCount: userCartItems.length,
      totalQuantity 
    }, '장바구니 개수 조회 완료');
  } catch (error) {
    console.error('Cart count error:', error);
    return errorResponse(res, '장바구니 개수 조회 중 오류가 발생했습니다', 500);
  }
});

/**
 * @route   POST /api/cart/move-to-wishlist/:id
 * @desc    장바구니 아이템을 찜하기로 이동
 * @access  Private
 */
router.post('/move-to-wishlist/:id',
  authenticateToken,
  [
    param('id').isInt({ min: 1 }).withMessage('유효한 장바구니 ID를 입력해주세요')
  ],
  handleValidationErrors,
  (req, res) => {
    try {
      const cartId = parseInt(req.params.id);

      const itemIndex = cartItems.findIndex(item => 
        item.id === cartId && item.userId === req.user.id
      );

      if (itemIndex === -1) {
        return errorResponse(res, '장바구니 아이템을 찾을 수 없습니다', 404);
      }

      const cartItem = cartItems[itemIndex];

      // 찜하기에 이미 있는지 확인 (실제로는 wishlist 테이블 조회)
      // 여기서는 간단히 시뮬레이션
      const wishlistItems = []; // 실제로는 wishlist 모듈에서 가져오기
      const existingWishlistItem = wishlistItems.find(item => 
        item.userId === req.user.id && item.productId === cartItem.productId
      );

      if (existingWishlistItem) {
        return errorResponse(res, '이미 찜하기에 있는 상품입니다', 409);
      }

      // 찜하기에 추가 (실제로는 wishlist 테이블에 삽입)
      const newWishlistItem = {
        id: Date.now(), // 임시 ID
        userId: req.user.id,
        productId: cartItem.productId,
        createdAt: new Date().toISOString()
      };

      // 장바구니에서 제거
      cartItems.splice(itemIndex, 1);

      return successResponse(res, newWishlistItem, '상품이 찜하기로 이동되었습니다');
    } catch (error) {
      console.error('Move to wishlist error:', error);
      return errorResponse(res, '찜하기로 이동 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   GET /api/cart/summary
 * @desc    장바구니 요약 정보 (금액, 수량 등)
 * @access  Private
 */
router.get('/summary', authenticateToken, (req, res) => {
  try {
    const userCartItems = cartItems.filter(item => item.userId === req.user.id);

    // 임시 상품 정보로 계산
    const summary = userCartItems.reduce((acc, item) => {
      const price = item.productId === 1 ? 1200000 : 2500000;
      acc.totalQuantity += item.quantity;
      acc.totalAmount += price * item.quantity;
      return acc;
    }, { totalQuantity: 0, totalAmount: 0 });

    return successResponse(res, {
      itemCount: userCartItems.length,
      ...summary
    }, '장바구니 요약 조회 완료');
  } catch (error) {
    console.error('Cart summary error:', error);
    return errorResponse(res, '장바구니 요약 조회 중 오류가 발생했습니다', 500);
  }
});

export default router;
