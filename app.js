/**
 * Express API 서버 메인 애플리케이션 파일
 * 
 * 이 파일은 Express.js 기반의 RESTful API 서버를 구성합니다.
 * ES6 모듈 시스템(import/export)을 사용하여 최신 JavaScript 문법을 적용했습니다.
 */

// 필수 라이브러리 import
import express from 'express';        // Node.js 웹 애플리케이션 프레임워크
import cors from 'cors';              // Cross-Origin Resource Sharing 설정 (다른 도메인에서의 API 접근 허용)
import helmet from 'helmet';          // 보안 헤더 설정 (XSS, CSRF 등 공격 방어)
import morgan from 'morgan';          // HTTP 요청 로깅 미들웨어 (개발/디버깅용)
import dotenv from 'dotenv';          // 환경변수 파일(.env) 로드

// 환경변수 설정 로드
// .env 파일에서 PORT, JWT_SECRET, DATABASE_URL 등을 읽어옵니다
dotenv.config();

// 라우트 파일들을 import
// 각 기능별로 분리된 라우트를 불러옵니다 (ES6 모듈에서는 확장자 .js 필수)
import authRoutes from './src/routes/auth.js';         // 사용자 인증 관련 API (회원가입, 로그인, 프로필)
import productRoutes from './src/routes/products.js';  // 상품 관련 API (상품 CRUD, 검색, 필터링)
import commentRoutes from './src/routes/comments.js';  // 댓글 관련 API (댓글/대댓글 CRUD, 평점)
import wishlistRoutes from './src/routes/wishlist.js'; // 찜하기 관련 API (찜하기 추가/제거, 목록 조회)
import cartRoutes from './src/routes/cart.js';         // 장바구니 관련 API (장바구니 CRUD, 수량 관리)

// Swagger API 문서 설정
import swaggerUi from 'swagger-ui-express';        // Swagger UI 미들웨어
import { specs, swaggerUiOptions } from './src/config/swagger.js'; // Swagger 설정

// Express 애플리케이션 인스턴스 생성
const app = express();

// 서버 포트 설정 (환경변수에서 가져오거나 기본값 3000 사용)
const PORT = process.env.PORT || 3000;

/**
 * 미들웨어 설정
 * 미들웨어는 요청(request)과 응답(response) 사이에서 실행되는 함수들입니다.
 * 순서가 중요하므로 주의깊게 배치해야 합니다.
 */

// 1. helmet(): 보안 관련 HTTP 헤더 자동 설정
// - X-Content-Type-Options: nosniff (MIME 타입 스니핑 방지)
// - X-Frame-Options: DENY (클릭재킹 공격 방지)
// - X-XSS-Protection: 1; mode=block (XSS 공격 방지)
app.use(helmet());

// 2. cors(): CORS(Cross-Origin Resource Sharing) 정책 설정
// 다른 도메인(프론트엔드)에서 이 API 서버에 접근할 수 있도록 허용
// 기본 설정으로 모든 도메인에서의 접근을 허용합니다
app.use(cors());

// 3. morgan(): HTTP 요청 로깅
// 'combined' 포맷: Apache Combined Log Format 사용
// 실제 서비스에서는 로그 파일로 저장하는 것을 권장
app.use(morgan('combined'));

// 4. express.json(): JSON 형태의 요청 바디를 파싱
// Content-Type이 application/json인 요청의 바디를 자동으로 JavaScript 객체로 변환
// POST, PUT 요청에서 JSON 데이터를 req.body로 접근할 수 있게 됩니다
app.use(express.json());

// 5. express.urlencoded(): URL 인코딩된 폼 데이터를 파싱
// Content-Type이 application/x-www-form-urlencoded인 요청 처리
// extended: true는 중첩된 객체도 파싱할 수 있게 해줍니다
app.use(express.urlencoded({ extended: true }));

/**
 * 라우트(Routes) 설정
 * 각 기능별로 분리된 라우터를 특정 경로에 마운트합니다.
 * 
 * 라우터 구조:
 * - /api/auth/*     : 사용자 인증 관련 (회원가입, 로그인, 프로필 등)
 * - /api/products/* : 상품 관련 (상품 목록, 상세, 등록, 수정, 삭제)
 * - /api/comments/* : 댓글 관련 (댓글 작성, 수정, 삭제, 대댓글)
 * - /api/wishlist/*: 찜하기 관련 (찜하기 추가/제거, 목록 조회)
 * - /api/cart/*    : 장바구니 관련 (장바구니 CRUD, 수량 변경)
 */
app.use('/api/auth', authRoutes);        // 인증 관련 API 라우트 연결
app.use('/api/products', productRoutes); // 상품 관련 API 라우트 연결
app.use('/api/comments', commentRoutes); // 댓글 관련 API 라우트 연결
app.use('/api/wishlist', wishlistRoutes);// 찜하기 관련 API 라우트 연결
app.use('/api/cart', cartRoutes);        // 장바구니 관련 API 라우트 연결

/**
 * Swagger API 문서 설정
 * 
 * /api-docs 경로에서 대화형 API 문서를 제공합니다.
 * 개발자들이 API를 쉽게 테스트하고 이해할 수 있도록 도와줍니다.
 * 
 * 주요 기능:
 * - 모든 API 엔드포인트 자동 문서화
 * - 대화형 API 테스트 도구
 * - 요청/응답 스키마 정의
 * - JWT 토큰 인증 지원
 */
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, swaggerUiOptions));

/**
 * 헬스 체크 엔드포인트
 * 서버가 정상적으로 작동하는지 확인하는 용도
 * 로드 밸런서나 모니터링 시스템에서 활용
 * 
 * GET /health
 * 응답: { status: 'OK', message: '...', timestamp: '...' }
 */
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

/**
 * 404 에러 핸들러
 * 정의되지 않은 모든 경로에 대해 404 응답을 반환합니다.
 * 
 * '*' 와일드카드는 모든 HTTP 메서드와 경로를 매칭합니다.
 * 이 핸들러는 반드시 모든 라우트 정의 이후에 위치해야 합니다.
 */
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    message: `The requested route ${req.method} ${req.originalUrl} does not exist`
  });
});

/**
 * 글로벌 에러 핸들러
 * 애플리케이션에서 발생하는 모든 에러를 처리합니다.
 * 
 * 매개변수 순서 중요: (err, req, res, next)
 * - err: 발생한 에러 객체
 * - req: HTTP 요청 객체
 * - res: HTTP 응답 객체
 * - next: 다음 미들웨어로 제어를 넘기는 함수
 * 
 * 개발 환경에서는 상세한 에러 메시지를, 
 * 프로덕션 환경에서는 일반적인 메시지를 반환합니다.
 */
app.use((err, req, res, next) => {
  // 에러 스택을 콘솔에 출력 (디버깅용)
  console.error(err.stack);
  
  // 클라이언트에게 에러 응답 반환
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

/**
 * 서버 시작
 * 지정된 포트에서 HTTP 서버를 시작합니다.
 * 
 * app.listen() 메서드는 서버를 시작하고 지정된 포트에서 연결을 대기합니다.
 * 콜백 함수는 서버가 성공적으로 시작되었을 때 실행됩니다.
 */
app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`📚 API Documentation: http://localhost:${PORT}/api-docs`);
  console.log(`🗄️  Database: PostgreSQL (codeit_route_test)`);
  console.log(`⚡ Environment: ${process.env.NODE_ENV || 'development'}`);
});

/**
 * 애플리케이션 인스턴스 내보내기
 * 
 * 테스트 환경에서 서버 인스턴스에 접근할 수 있도록 
 * Express 애플리케이션 인스턴스를 기본 내보내기로 설정합니다.
 * 
 * ES6 모듈 문법을 사용하여 export default로 내보냅니다.
 */
export default app;
