import 'reflect-metadata';
import * as bcrypt from 'bcrypt';
import * as dotenv from 'dotenv';
import { AppDataSource } from '../data-source';
import { User } from '../../users/entities/user.entity';

dotenv.config();

async function seed() {
  await AppDataSource.initialize();

  const userRepo = AppDataSource.getRepository(User);

  const email = process.env.SEED_USER_EMAIL || 'aivacol@aivacol.com';
  const existing = await userRepo.findOne({ where: { email } });

  if (existing) {
    console.log(`Usuário ${email} já existe. Seed ignorado.`);
    await AppDataSource.destroy();
    return;
  }

  const plainPassword = process.env.SEED_USER_PASSWORD || 'Aivacol@123';
  const hashed = await bcrypt.hash(plainPassword, 10);

  const user = userRepo.create({
    nickname: process.env.SEED_USER_NICKNAME || 'aivacol',
    name: process.env.SEED_USER_NAME || 'Aivacol User',
    email,
    password: hashed,
  });

  await userRepo.save(user);
  console.log(`Usuário ${email} criado com sucesso.`);
  await AppDataSource.destroy();
}

seed().catch((err) => {
  console.error('Erro no seed:', err);
  process.exit(1);
});
