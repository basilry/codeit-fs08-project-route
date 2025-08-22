import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 시드 데이터 생성 시작...');

  // 관리자 계정 생성
  const hashedPassword = await bcrypt.hash('admin123', 10);
  
  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      password: hashedPassword,
      name: '관리자',
      role: 'admin'
    }
  });

  console.log('✅ 관리자 계정 생성:', admin.email);

  // 샘플 상품 생성
  const products = [
    {
      name: '아이폰 14',
      description: '최신 아이폰 14 모델입니다. 뛰어난 성능과 카메라 품질을 제공합니다.',
      price: 1200000,
      category: 'electronics',
      stock: 50,
      images: ['iphone14-1.jpg', 'iphone14-2.jpg'],
      sellerId: admin.id
    },
    {
      name: '맥북 프로',
      description: 'M2 칩이 탑재된 맥북 프로입니다. 개발자와 크리에이터를 위한 최고의 노트북입니다.',
      price: 2500000,
      category: 'electronics',
      stock: 30,
      images: ['macbook-1.jpg', 'macbook-2.jpg'],
      sellerId: admin.id
    },
    {
      name: '에어팟 프로',
      description: '노이즈 캔슬링 기능이 있는 무선 이어폰입니다.',
      price: 350000,
      category: 'electronics',
      stock: 100,
      images: ['airpods-1.jpg'],
      sellerId: admin.id
    }
  ];

  for (const productData of products) {
    // 기존 상품이 있는지 확인
    const existingProduct = await prisma.product.findFirst({
      where: { name: productData.name }
    });

    if (!existingProduct) {
      const product = await prisma.product.create({
        data: productData
      });
      console.log('✅ 상품 생성:', product.name);
    } else {
      console.log('⚠️ 상품이 이미 존재합니다:', productData.name);
    }
  }

  console.log('🎉 시드 데이터 생성 완료!');
}

main()
  .catch((e) => {
    console.error('❌ 시드 데이터 생성 실패:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
