import { Test, TestingModule } from '@nestjs/testing';

jest.mock('@nestjs/mongoose', () => {
  const { Inject } = jest.requireActual('@nestjs/common');
  return {
    InjectModel: (name: string) => Inject(`${name}Model`),
    getModelToken: (name: string) => `${name}Model`,
    Prop: () => () => {},
    Schema: () => () => {},
    SchemaFactory: {
      createForClass: () => ({}),
    },
  };
});

import { getModelToken } from '@nestjs/mongoose';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { Visitor } from './common/schemas/visitor.schema';

describe('AppController', () => {
  let appController: AppController;
  let mockVisitorModel: {
    findOneAndUpdate: jest.Mock;
  };

  beforeEach(async () => {
    mockVisitorModel = {
      findOneAndUpdate: jest.fn(),
    };

    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        {
          provide: getModelToken(Visitor.name),
          useValue: mockVisitorModel,
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('getHealth', () => {
    it('should return health check without incrementing when source is omitted', async () => {
      const result = await appController.getHealth();
      expect(result).toEqual({
        status: 'ok',
        message: 'Health 100% running!',
        source: null,
        visitCount: null,
      });
      expect(mockVisitorModel.findOneAndUpdate).not.toHaveBeenCalled();
    });

    it('should increment visitCount for allowed source', async () => {
      mockVisitorModel.findOneAndUpdate.mockReturnValue({
        lean: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue({
            source: 'https://indian-public-school.devs.surf',
            visitCount: 5,
          }),
        }),
      });

      const result = await appController.getHealth(
        'https://indian-public-school.devs.surf/',
      );

      expect(mockVisitorModel.findOneAndUpdate).toHaveBeenCalledWith(
        { source: 'https://indian-public-school.devs.surf' },
        { $inc: { visitCount: 1 } },
        { upsert: true, returnDocument: 'after' },
      );
      expect(result).toEqual({
        status: 'ok',
        message: 'Health 100% running!',
        source: 'https://indian-public-school.devs.surf',
        visitCount: 5,
      });
    });

    it('should ignore disallowed source and not increment', async () => {
      const result = await appController.getHealth('http://localhost:3000');

      expect(mockVisitorModel.findOneAndUpdate).not.toHaveBeenCalled();
      expect(result).toEqual({
        status: 'ok',
        message: 'Health 100% running!',
        source: null,
        visitCount: null,
      });
    });
  });
});
