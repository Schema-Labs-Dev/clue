// Mock the guard before any imports that pull in @privy-io/node (ESM)
jest.mock('../common/guards/app-auth.guard', () => ({
  AppAuthGuard: jest.fn().mockImplementation(() => ({ canActivate: () => true })),
}));

import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { AssetsController } from './assets.controller';
import { AssetsService } from './assets.service';
import { StorageService } from '../storage/storage.service';
import { SaveAssetDto } from './dto/save-asset.dto';

describe('AssetsController', () => {
  let controller: AssetsController;
  let storageService: jest.Mocked<StorageService>;
  let assetsService: jest.Mocked<AssetsService>;

  const mockUploadDocument = jest.fn();
  const mockUploadImage = jest.fn();
  const mockSave = jest.fn();
  const mockListByCreator = jest.fn();
  const mockGetById = jest.fn();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AssetsController],
      providers: [
        {
          provide: StorageService,
          useValue: {
            uploadDocument: mockUploadDocument,
            uploadImage: mockUploadImage,
          },
        },
        {
          provide: AssetsService,
          useValue: {
            save: mockSave,
            listByCreator: mockListByCreator,
            getById: mockGetById,
          },
        },
      ],
    }).compile();

    controller = module.get<AssetsController>(AssetsController);
  });

  afterEach(() => jest.clearAllMocks());

  describe('uploadDocument', () => {
    const fakeFile = {
      buffer: Buffer.from('pdf content'),
      originalname: 'title-deed.pdf',
      mimetype: 'application/pdf',
    };

    it('throws BadRequestException when no file provided', async () => {
      await expect(controller.uploadDocument(undefined)).rejects.toThrow(BadRequestException);
    });

    it('returns url, name, mimeType and rootHash on success', async () => {
      mockUploadDocument.mockResolvedValue({
        url: 'https://supabase.co/storage/v1/object/public/clue/documents/abc.pdf',
        rootHash: '0xdeadbeefrootHash',
      });

      const result = await controller.uploadDocument(fakeFile);

      expect(result).toEqual({
        url: 'https://supabase.co/storage/v1/object/public/clue/documents/abc.pdf',
        name: 'title-deed.pdf',
        mimeType: 'application/pdf',
        rootHash: '0xdeadbeefrootHash',
      });
      expect(mockUploadDocument).toHaveBeenCalledWith(fakeFile.buffer, fakeFile.originalname, fakeFile.mimetype);
    });

    it('returns empty rootHash when 0G upload fails gracefully', async () => {
      mockUploadDocument.mockResolvedValue({
        url: 'https://supabase.co/storage/v1/object/public/clue/documents/abc.pdf',
        rootHash: '',
      });

      const result = await controller.uploadDocument(fakeFile);
      expect(result.rootHash).toBe('');
      expect(result.url).toBeTruthy();
    });
  });

  describe('uploadImage', () => {
    it('throws BadRequestException for disallowed mime types', async () => {
      const file = { buffer: Buffer.from(''), originalname: 'doc.pdf', mimetype: 'application/pdf' };
      await expect(controller.uploadImage(file)).rejects.toThrow(BadRequestException);
    });

    it('returns url for allowed image type', async () => {
      mockUploadImage.mockResolvedValue('https://supabase.co/storage/v1/object/public/clue/assets/xyz.jpg');
      const file = { buffer: Buffer.from('imgdata'), originalname: 'photo.jpg', mimetype: 'image/jpeg' };
      const result = await controller.uploadImage(file);
      expect(result).toEqual({ url: 'https://supabase.co/storage/v1/object/public/clue/assets/xyz.jpg' });
    });
  });

  describe('save', () => {
    it('saves asset and returns success + asset', async () => {
      const fakeAsset = { id: 'cuid1', tokenId: '1', name: 'Berlin Apt', documents: [] };
      mockSave.mockResolvedValue(fakeAsset);

      const dto: SaveAssetDto = {
        txHash: '0xtx',
        tokenId: '1',
        name: 'Berlin Apt',
        assetType: 'property',
        totalValuation: 500000,
        totalShares: 1000,
        sharesToSell: 500,
        pricePerShare: 500,
        documents: [
          { name: 'title.pdf', type: 'Title Deed', url: 'https://s3.url', mimeType: 'application/pdf', rootHash: '0xrh' },
        ],
      };

      const req = { authSession: { user: { id: 'user1' } } } as any;
      const result = await controller.save(req, dto);

      expect(result).toEqual({ success: true, asset: fakeAsset });
      expect(mockSave).toHaveBeenCalledWith('user1', dto);
    });
  });

  describe('getOne', () => {
    it('fetches asset by tokenId', async () => {
      const fakeAsset = { id: 'x', tokenId: '42' };
      mockGetById.mockResolvedValue(fakeAsset);

      const result = await controller.getOne('42');
      expect(result).toEqual(fakeAsset);
      expect(mockGetById).toHaveBeenCalledWith('42');
    });
  });
});
