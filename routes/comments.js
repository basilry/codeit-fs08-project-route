import express from 'express';
import { body, query, param } from 'express-validator';
import { successResponse, errorResponse, getPagination, getPaginationMeta } from '../../utils/helpers.js';
import { handleValidationErrors } from '../middleware/validation.js';
import { authenticateToken, requireOwnerOrAdmin } from '../middleware/auth.js';

const router = express.Router();

// 임시 댓글 데이터
let comments = [
  {
    id: 1,
    productId: 1,
    userId: 1,
    content: '정말 좋은 상품이네요! 배송도 빠르고 만족합니다.',
    rating: 5,
    parentId: null, // 부모 댓글 ID (대댓글의 경우)
    status: 'active',
    createdAt: new Date(Date.now() - 86400000).toISOString(), // 1일 전
    updatedAt: new Date(Date.now() - 86400000).toISOString()
  },
  {
    id: 2,
    productId: 1,
    userId: 2,
    content: '저도 같은 생각입니다!',
    rating: null, // 대댓글은 평점 없음
    parentId: 1,
    status: 'active',
    createdAt: new Date(Date.now() - 43200000).toISOString(), // 12시간 전
    updatedAt: new Date(Date.now() - 43200000).toISOString()
  }
];
let nextCommentId = 3;

// 댓글 생성/수정 유효성 검사 규칙
const commentValidation = [
  body('content')
    .notEmpty()
    .withMessage('댓글 내용을 입력해주세요')
    .isLength({ min: 1, max: 500 })
    .withMessage('댓글은 1자 이상 500자 이하여야 합니다'),
  body('rating')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('평점은 1-5 사이의 정수여야 합니다'),
  body('parentId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('부모 댓글 ID는 양의 정수여야 합니다')
];

/**
 * @route   GET /api/comments/product/:productId
 * @desc    특정 상품의 댓글 목록 조회 (페이지네이션)
 * @access  Public
 */
router.get('/product/:productId',
  [
    param('productId').isInt({ min: 1 }).withMessage('유효한 상품 ID를 입력해주세요'),
    query('page').optional().isInt({ min: 1 }).withMessage('페이지는 1 이상의 정수여야 합니다'),
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit은 1-50 사이의 정수여야 합니다'),
    query('sortBy').optional().isIn(['createdAt', 'rating']).withMessage('정렬 기준이 유효하지 않습니다'),
    query('sortOrder').optional().isIn(['asc', 'desc']).withMessage('정렬 순서는 asc 또는 desc여야 합니다')
  ],
  handleValidationErrors,
  (req, res) => {
    try {
      const productId = parseInt(req.params.productId);
      const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

      // 해당 상품의 댓글만 필터링 (활성 상태이고 최상위 댓글만)
      let productComments = comments.filter(comment => 
        comment.productId === productId && 
        comment.status === 'active' && 
        comment.parentId === null
      );

      // 정렬
      productComments.sort((a, b) => {
        let comparison = 0;
        
        if (sortBy === 'createdAt') {
          comparison = new Date(a.createdAt) - new Date(b.createdAt);
        } else if (sortBy === 'rating') {
          comparison = (a.rating || 0) - (b.rating || 0);
        }

        return sortOrder === 'desc' ? -comparison : comparison;
      });

      // 각 댓글에 대댓글 추가
      const commentsWithReplies = productComments.map(comment => {
        const replies = comments.filter(reply => 
          reply.parentId === comment.id && 
          reply.status === 'active'
        ).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

        return {
          ...comment,
          replies
        };
      });

      // 페이지네이션
      const { limit: pageLimit, offset } = getPagination(page, limit);
      const paginatedComments = commentsWithReplies.slice(offset, offset + pageLimit);
      const meta = getPaginationMeta(commentsWithReplies.length, page, pageLimit);

      return successResponse(res, {
        comments: paginatedComments,
        meta
      }, '댓글 목록 조회 완료');
    } catch (error) {
      console.error('Comments list error:', error);
      return errorResponse(res, '댓글 목록 조회 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   GET /api/comments/:id
 * @desc    특정 댓글 상세 조회
 * @access  Public
 */
router.get('/:id',
  [
    param('id').isInt({ min: 1 }).withMessage('유효한 댓글 ID를 입력해주세요')
  ],
  handleValidationErrors,
  (req, res) => {
    try {
      const commentId = parseInt(req.params.id);
      const comment = comments.find(c => c.id === commentId && c.status === 'active');

      if (!comment) {
        return errorResponse(res, '댓글을 찾을 수 없습니다', 404);
      }

      // 대댓글이 있다면 함께 조회
      let result = { ...comment };
      if (comment.parentId === null) {
        const replies = comments.filter(reply => 
          reply.parentId === comment.id && 
          reply.status === 'active'
        ).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        
        result.replies = replies;
      }

      return successResponse(res, result, '댓글 상세 조회 완료');
    } catch (error) {
      console.error('Comment detail error:', error);
      return errorResponse(res, '댓글 상세 조회 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   POST /api/comments/product/:productId
 * @desc    특정 상품에 댓글 작성
 * @access  Private
 */
router.post('/product/:productId',
  authenticateToken,
  [
    param('productId').isInt({ min: 1 }).withMessage('유효한 상품 ID를 입력해주세요'),
    ...commentValidation
  ],
  handleValidationErrors,
  (req, res) => {
    try {
      const productId = parseInt(req.params.productId);
      const { content, rating, parentId } = req.body;

      // 부모 댓글이 있는 경우 검증
      if (parentId) {
        const parentComment = comments.find(c => c.id === parentId && c.status === 'active');
        if (!parentComment) {
          return errorResponse(res, '부모 댓글을 찾을 수 없습니다', 404);
        }
        if (parentComment.productId !== productId) {
          return errorResponse(res, '해당 상품의 댓글에만 답글을 달 수 있습니다', 400);
        }
        if (parentComment.parentId !== null) {
          return errorResponse(res, '대댓글에는 답글을 달 수 없습니다', 400);
        }
      }

      const newComment = {
        id: nextCommentId++,
        productId,
        userId: req.user.id,
        content,
        rating: parentId ? null : rating, // 대댓글은 평점 없음
        parentId: parentId || null,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      comments.push(newComment);

      return successResponse(res, newComment, '댓글이 작성되었습니다', 201);
    } catch (error) {
      console.error('Comment creation error:', error);
      return errorResponse(res, '댓글 작성 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   PUT /api/comments/:id
 * @desc    댓글 수정
 * @access  Private (본인 또는 관리자)
 */
router.put('/:id',
  authenticateToken,
  [
    param('id').isInt({ min: 1 }).withMessage('유효한 댓글 ID를 입력해주세요'),
    body('content')
      .optional()
      .isLength({ min: 1, max: 500 })
      .withMessage('댓글은 1자 이상 500자 이하여야 합니다'),
    body('rating')
      .optional()
      .isInt({ min: 1, max: 5 })
      .withMessage('평점은 1-5 사이의 정수여야 합니다')
  ],
  handleValidationErrors,
  (req, res) => {
    try {
      const commentId = parseInt(req.params.id);
      const commentIndex = comments.findIndex(c => c.id === commentId);

      if (commentIndex === -1) {
        return errorResponse(res, '댓글을 찾을 수 없습니다', 404);
      }

      const comment = comments[commentIndex];

      // 권한 확인 (본인 또는 관리자)
      if (comment.userId !== req.user.id && req.user.role !== 'admin') {
        return errorResponse(res, '댓글을 수정할 권한이 없습니다', 403);
      }

      const { content, rating } = req.body;

      // 필드 업데이트
      if (content !== undefined) comment.content = content;
      if (rating !== undefined && comment.parentId === null) {
        comment.rating = rating; // 최상위 댓글만 평점 수정 가능
      }

      comment.updatedAt = new Date().toISOString();

      return successResponse(res, comment, '댓글이 수정되었습니다');
    } catch (error) {
      console.error('Comment update error:', error);
      return errorResponse(res, '댓글 수정 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   DELETE /api/comments/:id
 * @desc    댓글 삭제 (soft delete)
 * @access  Private (본인 또는 관리자)
 */
router.delete('/:id',
  authenticateToken,
  [
    param('id').isInt({ min: 1 }).withMessage('유효한 댓글 ID를 입력해주세요')
  ],
  handleValidationErrors,
  (req, res) => {
    try {
      const commentId = parseInt(req.params.id);
      const commentIndex = comments.findIndex(c => c.id === commentId);

      if (commentIndex === -1) {
        return errorResponse(res, '댓글을 찾을 수 없습니다', 404);
      }

      const comment = comments[commentIndex];

      // 권한 확인 (본인 또는 관리자)
      if (comment.userId !== req.user.id && req.user.role !== 'admin') {
        return errorResponse(res, '댓글을 삭제할 권한이 없습니다', 403);
      }

      // Soft delete
      comment.status = 'deleted';
      comment.updatedAt = new Date().toISOString();

      // 만약 부모 댓글이라면 대댓글들도 함께 삭제
      if (comment.parentId === null) {
        comments.forEach(reply => {
          if (reply.parentId === comment.id) {
            reply.status = 'deleted';
            reply.updatedAt = new Date().toISOString();
          }
        });
      }

      return successResponse(res, null, '댓글이 삭제되었습니다');
    } catch (error) {
      console.error('Comment deletion error:', error);
      return errorResponse(res, '댓글 삭제 중 오류가 발생했습니다', 500);
    }
  }
);

/**
 * @route   GET /api/comments/my/list
 * @desc    내가 작성한 댓글 목록 조회
 * @access  Private
 */
router.get('/my/list', authenticateToken, (req, res) => {
  try {
    const userComments = comments.filter(c => c.userId === req.user.id && c.status === 'active');

    return successResponse(res, userComments, '내 댓글 목록 조회 완료');
  } catch (error) {
    console.error('My comments error:', error);
    return errorResponse(res, '내 댓글 목록 조회 중 오류가 발생했습니다', 500);
  }
});

/**
 * @route   GET /api/comments/stats/product/:productId
 * @desc    특정 상품의 댓글 통계 (평균 평점, 총 댓글 수 등)
 * @access  Public
 */
router.get('/stats/product/:productId',
  [
    param('productId').isInt({ min: 1 }).withMessage('유효한 상품 ID를 입력해주세요')
  ],
  handleValidationErrors,
  (req, res) => {
    try {
      const productId = parseInt(req.params.productId);
      
      const productComments = comments.filter(comment => 
        comment.productId === productId && 
        comment.status === 'active'
      );

      const topLevelComments = productComments.filter(comment => comment.parentId === null);
      const repliesCount = productComments.filter(comment => comment.parentId !== null).length;
      
      const ratingsOnly = topLevelComments
        .filter(comment => comment.rating !== null)
        .map(comment => comment.rating);

      const averageRating = ratingsOnly.length > 0 
        ? ratingsOnly.reduce((sum, rating) => sum + rating, 0) / ratingsOnly.length 
        : 0;

      const ratingDistribution = {
        1: ratingsOnly.filter(rating => rating === 1).length,
        2: ratingsOnly.filter(rating => rating === 2).length,
        3: ratingsOnly.filter(rating => rating === 3).length,
        4: ratingsOnly.filter(rating => rating === 4).length,
        5: ratingsOnly.filter(rating => rating === 5).length
      };

      const stats = {
        totalComments: topLevelComments.length,
        totalReplies: repliesCount,
        averageRating: Math.round(averageRating * 10) / 10, // 소수점 첫째자리까지
        totalRatings: ratingsOnly.length,
        ratingDistribution
      };

      return successResponse(res, stats, '댓글 통계 조회 완료');
    } catch (error) {
      console.error('Comment stats error:', error);
      return errorResponse(res, '댓글 통계 조회 중 오류가 발생했습니다', 500);
    }
  }
);

export default router;
