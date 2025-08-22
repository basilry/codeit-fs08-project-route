# 🛍️ Express API Project with Modern ES6 Modules

**부트캠프용 학습 프로젝트**: Express.js 기반의 RESTful API 서버로, 최신 ES6 모듈 시스템과 PostgreSQL 데이터베이스를 사용합니다.

## 🎯 학습 목표

이 프로젝트를 통해 다음과 같은 현대적인 웹 개발 기술을 학습할 수 있습니다:

- **ES6 모듈 시스템**: import/export 문법
- **Express.js 미들웨어**: 보안, 로깅, 파싱
- **RESTful API 설계**: 리소스 기반 URL 구조
- **데이터베이스 연동**: Prisma ORM과 PostgreSQL
- **인증 시스템**: JWT 기반 토큰 인증
- **에러 핸들링**: 글로벌 에러 처리 패턴

## 🚀 주요 기능

- **🔐 인증 시스템**: 회원가입, 로그인, 프로필 관리 (JWT 토큰)
- **📦 상품 관리**: 상품 CRUD, 검색, 필터링, 페이지네이션
- **💬 댓글 시스템**: 댓글/대댓글 CRUD, 평점 시스템
- **❤️ 찜하기**: 상품 찜하기 추가/제거, 일괄 처리
- **🛒 장바구니**: 장바구니 관리, 수량 조절, 일괄 처리

## 📁 프로젝트 구조

```
project_router/
├── 📄 app.js                 # 메인 애플리케이션 파일 (상세한 한글 주석 포함)
├── 📄 package.json           # 프로젝트 설정 및 의존성 (type: "module" 설정)
├── 📄 README.md              # 프로젝트 문서
├── 📄 .env                   # 환경변수 (PostgreSQL 연결 정보)
├── 🗂️ lib/                   # 라이브러리 설정
│   └── prisma.js            # Prisma 클라이언트 설정
├── 🗂️ middleware/            # 미들웨어 (ES6 모듈)
│   ├── auth.js              # JWT 토큰 인증 미들웨어
│   └── validation.js        # express-validator 에러 처리
├── 🗂️ routes/               # API 라우트 파일들 (ES6 모듈)
│   ├── auth.js              # 인증 관련 API (회원가입, 로그인, 프로필)
│   ├── products.js          # 상품 관련 API (CRUD, 검색, 필터링)
│   ├── comments.js          # 댓글 관련 API (댓글/대댓글, 평점)
│   ├── wishlist.js          # 찜하기 관련 API
│   └── cart.js              # 장바구니 관련 API
├── 🗂️ utils/               # 유틸리티 함수 (ES6 모듈)
│   └── helpers.js           # 공통 헬퍼 함수 (암호화, JWT, 응답 포맷)
└── 🗂️ prisma/              # 데이터베이스 설정
    ├── schema.prisma        # 데이터베이스 스키마 정의
    ├── seed.js              # 시드 데이터 (관리자 계정, 샘플 상품)
    └── migrations/          # 데이터베이스 마이그레이션 파일들
```

## 🛠 설치 및 실행

### 📋 사전 요구사항
- **Node.js**: v16 이상 (ES6 모듈 지원)
- **PostgreSQL**: 로컬 또는 원격 PostgreSQL 서버
- **npm**: Node.js와 함께 설치됨

### 1️⃣ 프로젝트 클론 및 의존성 설치
```bash
# 프로젝트 클론
git clone <repository-url>
cd project_router

# 의존성 설치
npm install
```

### 2️⃣ PostgreSQL 데이터베이스 설정
```bash
# PostgreSQL에 데이터베이스 생성
createdb codeit_route_test

# 또는 psql 명령어로
psql -U postgres
CREATE DATABASE codeit_route_test;
```

### 3️⃣ 환경 변수 설정
프로젝트 루트에 `.env` 파일을 생성하고 다음 내용을 추가하세요:

```env
# 서버 설정
PORT=3000
NODE_ENV=development

# JWT 토큰 비밀키 (프로덕션에서는 반드시 변경)
JWT_SECRET=your_jwt_secret_key_here_change_this_in_production

# PostgreSQL 데이터베이스 연결 정보
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/codeit_route_test?schema=public"
```

### 4️⃣ 데이터베이스 초기화
```bash
# Prisma 마이그레이션 실행 (테이블 생성)
npx prisma migrate dev --name init

# 시드 데이터 추가 (관리자 계정 + 샘플 상품)
npm run db:seed
```

### 5️⃣ 서버 실행
```bash
# 개발 모드 (nodemon 사용 - 파일 변경 시 자동 재시작)
npm run dev

# 프로덕션 모드
npm start
```

### 6️⃣ 서버 실행 확인
서버가 성공적으로 실행되면 다음과 같은 메시지가 출력됩니다:

```
🚀 Server is running on port 3000
📊 Health check: http://localhost:3000/health
📚 API Documentation: http://localhost:3000/api
🗄️  Database: PostgreSQL (codeit_route_test)
⚡ Environment: development
```

브라우저에서 `http://localhost:3000/health`로 접속하여 서버 상태를 확인할 수 있습니다.

## 🏗️ 기술 스택

### 백엔드 프레임워크
- **Express.js**: Node.js 웹 애플리케이션 프레임워크
- **ES6 Modules**: 최신 JavaScript 모듈 시스템 (`import`/`export`)

### 데이터베이스
- **PostgreSQL**: 관계형 데이터베이스
- **Prisma ORM**: 현대적인 데이터베이스 ORM
- **Database Schema**: 5개 테이블 (User, Product, Comment, Wishlist, CartItem)

### 인증 & 보안
- **JWT (JSON Web Token)**: 상태 없는 인증 시스템
- **bcryptjs**: 비밀번호 해싱
- **Helmet.js**: 보안 헤더 설정
- **CORS**: Cross-Origin Resource Sharing 정책

### 검증 & 로깅
- **express-validator**: 입력 데이터 유효성 검사
- **Morgan**: HTTP 요청 로깅
- **dotenv**: 환경변수 관리

## ✨ 주요 특징

### 🎓 교육용 설계
- **상세한 한글 주석**: `app.js`에 라이브러리별 기능 설명
- **모듈식 구조**: 기능별로 분리된 라우트와 미들웨어
- **모범 사례**: 실무에서 사용하는 패턴과 구조

### 🔧 개발자 친화적
- **Hot Reload**: nodemon을 통한 자동 재시작
- **에러 핸들링**: 글로벌 에러 처리 및 404 핸들러
- **환경별 설정**: 개발/프로덕션 환경 분리
- **API 테스트**: cURL 예제 제공

### 🛡️ 보안 강화
- **JWT 기반 인증**: 상태 없는 토큰 인증
- **권한 기반 접근**: 사용자/관리자 역할 구분
- **입력 검증**: 모든 API 입력 데이터 검증
- **보안 헤더**: XSS, CSRF 공격 방어

### 📊 확장 가능한 구조
- **페이지네이션**: 대용량 데이터 처리
- **검색 & 필터링**: 복합 조건 검색 지원
- **관계형 데이터**: 정규화된 데이터베이스 스키마
- **트랜잭션**: 데이터 일관성 보장

## 🧪 테스트 계정

시드 데이터로 생성되는 기본 관리자 계정:

```
이메일: admin@example.com
비밀번호: admin123
역할: 관리자
```

## 📚 API 문서

### 인증 API (`/api/auth`)

#### 회원가입
```http
POST /api/auth/signup
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "name": "사용자명"
}
```

#### 로그인
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

#### 프로필 조회
```http
GET /api/auth/profile
Authorization: Bearer <JWT_TOKEN>
```

#### 프로필 수정
```http
PUT /api/auth/profile
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "name": "새로운 사용자명"
}
```

### 상품 API (`/api/products`)

#### 상품 목록 조회
```http
GET /api/products?page=1&limit=10&search=아이폰&category=electronics&sortBy=price&sortOrder=asc
```

#### 상품 상세 조회
```http
GET /api/products/:id
```

#### 상품 등록
```http
POST /api/products
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "name": "상품명",
  "description": "상품 설명",
  "price": 100000,
  "category": "electronics",
  "stock": 50,
  "images": ["image1.jpg", "image2.jpg"]
}
```

#### 상품 수정
```http
PUT /api/products/:id
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "name": "수정된 상품명",
  "price": 120000
}
```

#### 상품 삭제
```http
DELETE /api/products/:id
Authorization: Bearer <JWT_TOKEN>
```

### 댓글 API (`/api/comments`)

#### 상품별 댓글 목록 조회
```http
GET /api/comments/product/:productId?page=1&limit=10&sortBy=createdAt&sortOrder=desc
```

#### 댓글 상세 조회
```http
GET /api/comments/:id
```

#### 댓글 작성
```http
POST /api/comments/product/:productId
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "content": "댓글 내용",
  "rating": 5,
  "parentId": null
}
```

#### 댓글 수정
```http
PUT /api/comments/:id
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "content": "수정된 댓글 내용",
  "rating": 4
}
```

#### 댓글 삭제
```http
DELETE /api/comments/:id
Authorization: Bearer <JWT_TOKEN>
```

#### 댓글 통계 조회
```http
GET /api/comments/stats/product/:productId
```

### 찜하기 API (`/api/wishlist`)

#### 찜하기 목록 조회
```http
GET /api/wishlist?page=1&limit=10&sortBy=createdAt&sortOrder=desc
Authorization: Bearer <JWT_TOKEN>
```

#### 찜하기 추가
```http
POST /api/wishlist/product/:productId
Authorization: Bearer <JWT_TOKEN>
```

#### 찜하기 제거
```http
DELETE /api/wishlist/product/:productId
Authorization: Bearer <JWT_TOKEN>
```

#### 찜하기 상태 확인
```http
GET /api/wishlist/check/:productId
Authorization: Bearer <JWT_TOKEN>
```

#### 일괄 찜하기 추가
```http
POST /api/wishlist/bulk
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "productIds": [1, 2, 3]
}
```

### 장바구니 API (`/api/cart`)

#### 장바구니 조회
```http
GET /api/cart
Authorization: Bearer <JWT_TOKEN>
```

#### 장바구니 추가
```http
POST /api/cart/product/:productId
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "quantity": 2
}
```

#### 수량 수정
```http
PUT /api/cart/:id
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "quantity": 3
}
```

#### 아이템 제거
```http
DELETE /api/cart/:id
Authorization: Bearer <JWT_TOKEN>
```

#### 장바구니 비우기
```http
DELETE /api/cart/clear
Authorization: Bearer <JWT_TOKEN>
```

#### 일괄 추가
```http
POST /api/cart/bulk
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "items": [
    { "productId": 1, "quantity": 2 },
    { "productId": 2, "quantity": 1 }
  ]
}
```

## 🎓 학습 가이드

### 🔰 초급 개발자를 위한 학습 순서

1. **프로젝트 구조 이해**
   - `app.js`의 주석을 읽으며 Express.js 구조 파악
   - 미들웨어 개념과 실행 순서 이해
   - 라우트 분리의 이유와 방법 학습

2. **ES6 모듈 시스템**
   - `import`/`export` 문법 습득
   - CommonJS(`require`)와의 차이점 이해
   - 모듈 경로 지정 방법 학습

3. **데이터베이스 연동**
   - Prisma 스키마 파일 분석
   - ORM의 개념과 장점 이해
   - 마이그레이션과 시드 데이터 개념

4. **API 설계 패턴**
   - RESTful API 설계 원칙
   - HTTP 상태 코드 활용
   - 일관된 응답 형식 설계

5. **보안 구현**
   - JWT 토큰 인증 메커니즘
   - 비밀번호 해싱의 중요성
   - 입력 데이터 검증 방법

### 🔧 핵심 기술 상세 설명

#### JWT 기반 인증 시스템
- **상태 없는(Stateless) 인증**: 서버에 세션 저장 불필요
- **토큰 구조**: Header.Payload.Signature
- **보안 고려사항**: 토큰 만료 시간, 비밀키 관리

#### Prisma ORM 활용
- **타입 안전성**: TypeScript와 완벽 호환
- **자동 쿼리 생성**: 복잡한 SQL 작성 불필요
- **마이그레이션**: 데이터베이스 스키마 버전 관리

#### 미들웨어 체인
- **실행 순서의 중요성**: `app.use()` 호출 순서
- **에러 핸들링**: 4개 매개변수를 가진 에러 미들웨어
- **조건부 실행**: `next()` 함수의 역할

## 📊 데이터베이스 스키마

### 테이블 관계도
```
User (사용자)
├── Product (상품) - 1:N 관계
├── Comment (댓글) - 1:N 관계
├── Wishlist (찜하기) - 1:N 관계
└── CartItem (장바구니) - 1:N 관계

Product (상품)
├── Comment (댓글) - 1:N 관계
├── Wishlist (찜하기) - 1:N 관계
└── CartItem (장바구니) - 1:N 관계

Comment (댓글)
└── Comment (대댓글) - Self 1:N 관계
```

### 주요 필드 설명
- **User**: 이메일(unique), 해시된 비밀번호, 역할(user/admin)
- **Product**: 상품명, 설명, 가격, 카테고리, 재고, 상태
- **Comment**: 내용, 평점(1-5), 부모댓글ID(대댓글용)
- **Wishlist**: 사용자-상품 매핑(복합 unique 제약)
- **CartItem**: 사용자-상품-수량 매핑

## 🛠️ 개발 도구 및 명령어

### 유용한 npm 스크립트
```bash
# 개발 서버 시작 (자동 재시작)
npm run dev

# 데이터베이스 초기화
npm run db:reset

# 시드 데이터만 추가
npm run db:seed

# Prisma Studio 실행 (데이터베이스 GUI)
npx prisma studio
```

### 디버깅 도구
- **Prisma Studio**: 데이터베이스 시각화 도구
- **Morgan 로깅**: HTTP 요청/응답 추적
- **개발자 도구**: Network 탭으로 API 응답 확인

## 🚀 확장 개발 아이디어

### 🔰 초급 과제
1. **새로운 카테고리 추가**: 의류, 도서 등 카테고리 확장
2. **상품 이미지 업로드**: Multer를 사용한 파일 업로드
3. **댓글 좋아요 기능**: Comment 테이블에 likes 필드 추가
4. **사용자 프로필 사진**: User 테이블 확장

### 🔥 중급 과제
1. **실시간 알림**: Socket.io로 댓글 알림 구현
2. **검색 최적화**: 전문 검색(Full-text search) 도입
3. **캐싱 시스템**: Redis로 자주 조회되는 데이터 캐싱
4. **API Rate Limiting**: express-rate-limit으로 API 호출 제한

### 🚀 고급 과제
1. **마이크로서비스 분리**: 인증, 상품, 결제 서비스 분리
2. **GraphQL API**: REST API를 GraphQL로 확장
3. **Docker 컨테이너화**: 개발환경 표준화
4. **CI/CD 파이프라인**: GitHub Actions로 자동 배포

## 🐛 문제 해결 가이드

### 자주 발생하는 오류

#### 1. 포트 이미 사용 중 오류
```bash
Error: listen EADDRINUSE: address already in use :::3000
```
**해결방법**:
```bash
# 포트 3000 사용 프로세스 종료
lsof -ti:3000 | xargs kill -9
```

#### 2. 데이터베이스 연결 오류
```bash
P1001: Can't reach database server
```
**해결방법**:
- PostgreSQL 서버 실행 상태 확인
- `.env` 파일의 `DATABASE_URL` 확인
- 데이터베이스 이름과 사용자 권한 확인

#### 3. ES6 모듈 import 오류
```bash
SyntaxError: Cannot use import statement outside a module
```
**해결방법**:
- `package.json`에 `"type": "module"` 추가 확인
- import 경로에 `.js` 확장자 포함 확인

### 개발 환경 체크리스트
- [ ] Node.js v16 이상 설치
- [ ] PostgreSQL 설치 및 실행
- [ ] 데이터베이스 `codeit_route_test` 생성
- [ ] `.env` 파일 설정
- [ ] `npm install` 실행
- [ ] `npx prisma migrate dev` 실행
- [ ] `npm run db:seed` 실행

## 📞 지원 및 문의

- **GitHub Issues**: 버그 리포트 및 기능 요청
- **교육 관련 문의**: 부트캠프 멘토에게 직접 문의
- **기술 문서**: [Express.js 공식 문서](https://expressjs.com/)
- **Prisma 문서**: [Prisma 공식 문서](https://www.prisma.io/docs/)
