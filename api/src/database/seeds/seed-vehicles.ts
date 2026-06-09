import 'reflect-metadata';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';
import { AppDataSource } from '../data-source';
import { Brand } from '../../brands/entities/brand.entity';
import { Model } from '../../models/entities/model.entity';
import { Vehicle } from '../../vehicles/entities/vehicle.entity';

dotenv.config();

interface SeedBrand {
  name: string;
}
interface SeedModel {
  name: string;
  brand: string;
}
interface SeedVehicle {
  license_plate: string;
  chassis: string;
  renavam: string;
  year: number;
  model: string;
}
interface SeedData {
  brands: SeedBrand[];
  models: SeedModel[];
  vehicles: SeedVehicle[];
}

async function seed() {
  const jsonPath = path.join(__dirname, 'seed_vehicles.json');
  const data: SeedData = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));

  await AppDataSource.initialize();

  const brandRepo = AppDataSource.getRepository(Brand);
  const modelRepo = AppDataSource.getRepository(Model);
  const vehicleRepo = AppDataSource.getRepository(Vehicle);

  const brandMap = new Map<string, number>();
  for (const b of data.brands) {
    let brand = await brandRepo.findOne({ where: { name: b.name } });
    if (!brand) {
      brand = await brandRepo.save(
        brandRepo.create({ name: b.name, created_by: 'seed' }),
      );
      console.log(`Brand criada: ${brand.name}`);
    } else {
      console.log(`Brand já existe: ${brand.name}`);
    }
    brandMap.set(brand.name, brand.id);
  }

  const modelMap = new Map<string, number>();
  for (const m of data.models) {
    let model = await modelRepo.findOne({ where: { name: m.name } });
    if (!model) {
      const brand_id = brandMap.get(m.brand);
      model = await modelRepo.save(
        modelRepo.create({
          name: m.name,
          brand_id: brand_id ?? undefined,
          created_by: 'seed',
        }),
      );
      console.log(`Model criado: ${model.name} (brand: ${m.brand})`);
    } else {
      console.log(`Model já existe: ${model.name}`);
    }
    modelMap.set(model.name, model.id);
  }

  let created = 0;
  let skipped = 0;
  for (const v of data.vehicles) {
    const exists = await vehicleRepo.findOne({
      where: { license_plate: v.license_plate },
    });
    if (exists) {
      skipped++;
      continue;
    }
    const model_id = modelMap.get(v.model);
    if (!model_id) {
      console.warn(
        `Model "${v.model}" não encontrado para veículo ${v.license_plate} — ignorado`,
      );
      continue;
    }
    await vehicleRepo.save(
      vehicleRepo.create({
        license_plate: v.license_plate,
        chassis: v.chassis,
        renavam: v.renavam,
        year: v.year,
        model_id,
        created_by: 'seed',
      }),
    );
    created++;
  }

  console.log(`\nVeículos criados: ${created} | já existiam: ${skipped}`);
  await AppDataSource.destroy();
}

seed().catch((err) => {
  console.error('Erro no seed de veículos:', err);
  process.exit(1);
});
