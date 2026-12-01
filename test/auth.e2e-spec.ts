import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { hash } from 'bcryptjs';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { User } from '../src/user/entities/user.entity.js';
import { roleEnum } from '../src/user/enums/roleEnum.js';

describe('Auth (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();

    await app
      .get(DataSource)
      .getRepository(User)
      .save({
        firstName: 'Smoke',
        lastName: 'Test',
        email: 'smoke@callbook.test',
        password: await hash('right-password', 10),
        role: roleEnum.OPERATOR,
        isActive: true,
      });
  });

  afterAll(async () => {
    await app?.close();
  });

  it('POST /auth/login with a wrong password returns 401', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'smoke@callbook.test', password: 'wrong-password' })
      .expect(401);
  });
});
