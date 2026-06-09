import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CreateVehicleDto } from './create-vehicle.dto';

describe('CreateVehicleDto', () => {
  const valid = {
    license_plate: 'ABC-1234',
    chassis: 'CH001',
    renavam: 'RN001',
    year: 2022,
    model_id: 1,
  };

  it('deve aceitar payload válido', async () => {
    const dto = plainToInstance(CreateVehicleDto, valid);
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('deve rejeitar license_plate vazia', async () => {
    const dto = plainToInstance(CreateVehicleDto, {
      ...valid,
      license_plate: '',
    });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'license_plate')).toBe(true);
  });

  it('deve rejeitar year não numérico', async () => {
    const dto = plainToInstance(CreateVehicleDto, {
      ...valid,
      year: 'dois mil',
    });
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'year')).toBe(true);
  });

  it('deve rejeitar model_id ausente', async () => {
    const { model_id: _, ...noModelId } = valid;
    const dto = plainToInstance(CreateVehicleDto, noModelId);
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'model_id')).toBe(true);
  });

  it('deve rejeitar chassis ausente', async () => {
    const { chassis: _, ...noChassis } = valid;
    const dto = plainToInstance(CreateVehicleDto, noChassis);
    const errors = await validate(dto);
    expect(errors.some((e) => e.property === 'chassis')).toBe(true);
  });
});
