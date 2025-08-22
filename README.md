# Express API Project with Organized Routes

Express 기반의 API 프로젝트로, 라우트가 기능별로 체계적으로 분리되어 있습니다.

## 🚀 기능

- **인증 시스템**: 회원가입, 로그인, 프로필 관리
- **상품 관리**: 상품 CRUD, 검색, 필터링, 페이지네이션
- **댓글 시스템**: 댓글/대댓글 CRUD, 평점 시스템
- **찜하기**: 상품 찜하기 추가/제거, 일괄 처리
- **장바구니**: 장바구니 관리, 수량 조절, 일괄 처리

## 📁 프로젝트 구조

```
project_router/
├── app.js                 # 메인 애플리케이션 파일
├── package.json
├── README.md
├── middleware/            # 미들웨어
│   ├── auth.js           # 인증 관련 미들웨어
│   └── validation.js     # 유효성 검사 미들웨어
├── routes/               # 라우트 파일들
│   ├── auth.js          # 인증 관련 라우트
│   ├── products.js      # 상품 관련 라우트
│   ├── comments.js      # 댓글 관련 라우트
│   ├── wishlist.js      # 찜하기 관련 라우트
│   └── cart.js          # 장바구니 관련 라우트
└── utils/               # 유틸리티 함수
    └── helpers.js       # 공통 헬퍼 함수
```

## 🛠 설치 및 실행

### 1. 의존성 설치
```bash
npm install
```

### 2. 환경 변수 설정
프로젝트 루트에 `.env` 파일을 생성하고 다음 내용을 추가하세요:

```env
PORT=3000
JWT_SECRET=your_jwt_secret_key_here
NODE_ENV=development
```

### 3. 서버 실행
```bash
# 개발 모드 (nodemon 사용)
npm run dev

# 프로덕션 모드
npm start
```

서버가 성공적으로 실행되면 `http://localhost:3000`에서 접근할 수 있습니다.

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

## 🔧 주요 기능

### 인증 시스템
- JWT 기반 토큰 인증
- 비밀번호 해싱 (bcryptjs)
- 역할 기반 접근 제어 (사용자/관리자)

### 유효성 검사
- express-validator를 사용한 입력 데이터 검증
- 커스텀 에러 메시지

### 페이지네이션
- 목록 조회 시 페이지네이션 지원
- 메타데이터 포함 (총 페이지, 현재 페이지 등)

### 검색 및 필터링
- 상품명/설명 검색
- 카테고리별 필터링
- 가격 범위 필터링
- 다양한 정렬 옵션

### 에러 처리
- 통일된 에러 응답 형식
- 상세한 에러 메시지
- 개발/프로덕션 환경별 에러 정보 조절

## 🔐 보안

- Helmet.js를 사용한 보안 헤더 설정
- CORS 설정
- JWT 토큰 기반 인증
- 비밀번호 해싱
- 입력 데이터 유효성 검사

## 📝 참고사항

- 현재 데이터는 메모리에 저장되므로 서버 재시작 시 초기화됩니다
- 실제 프로덕션 환경에서는 데이터베이스 연동이 필요합니다
- 이미지 업로드 기능은 구현되지 않았습니다
- 실제 결제 시스템 연동이 필요합니다

## 🚀 추가 개발 고려사항

1. **데이터베이스 연동**: MongoDB, PostgreSQL 등
2. **파일 업로드**: Multer, AWS S3 등
3. **이메일 서비스**: Nodemailer, SendGrid 등
4. **로깅 시스템**: Winston, Morgan 등
5. **테스트**: Jest, Supertest 등
6. **API 문서화**: Swagger/OpenAPI
7. **캐싱**: Redis
8. **결제 시스템**: Stripe, PayPal 등

## 🐛 문제 해결

서버가 정상적으로 실행되지 않는 경우:

1. Node.js 버전 확인 (v14 이상 권장)
2. 의존성 재설치: `npm ci`
3. 환경 변수 설정 확인
4. 포트 충돌 확인

더 자세한 도움이 필요한 경우 GitHub Issues를 이용해주세요.
