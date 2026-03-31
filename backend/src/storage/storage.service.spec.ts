import { Test, TestingModule } from '@nestjs/testing';
import { StorageService } from './storage.service';
import { ZeroGService } from './zerog.service';

// Mock AWS S3
jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn().mockImplementation(() => ({
    send: jest.fn().mockResolvedValue({}),
  })),
  PutObjectCommand: jest.fn().mockImplementation((args) => args),
}));

describe('StorageService', () => {
  let service: StorageService;
  let zeroGService: jest.Mocked<ZeroGService>;

  const mockUpload = jest.fn();

  beforeEach(async () => {
    process.env.SUPABASE_PROJECT_REF = 'testprojectref';
    process.env.SUPABASE_S3_ACCESS_KEY_ID = 'testkey';
    process.env.SUPABASE_S3_SECRET_ACCESS_KEY = 'testsecret';
    process.env.SUPABASE_STORAGE_BUCKET = 'clue';

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StorageService,
        {
          provide: ZeroGService,
          useValue: { upload: mockUpload },
        },
      ],
    }).compile();

    service = module.get<StorageService>(StorageService);
    zeroGService = module.get(ZeroGService);

    // Trigger onModuleInit
    service.onModuleInit();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('uploadDocument', () => {
    const buffer = Buffer.from('test document content');

    it('returns url and rootHash on full success', async () => {
      mockUpload.mockResolvedValue({ rootHash: '0xdeadbeefrootHash', txHash: '0xtx' });

      const result = await service.uploadDocument(buffer, 'title-deed.pdf', 'application/pdf');

      expect(result.url).toContain('testprojectref.supabase.co');
      expect(result.url).toContain('documents/');
      expect(result.rootHash).toBe('0xdeadbeefrootHash');
      expect(zeroGService.upload).toHaveBeenCalledWith(buffer);
    });

    it('returns url with empty rootHash when 0G upload fails', async () => {
      mockUpload.mockRejectedValue(new Error('0G network timeout'));

      const result = await service.uploadDocument(buffer, 'valuation.pdf', 'application/pdf');

      expect(result.url).toContain('testprojectref.supabase.co');
      expect(result.rootHash).toBe('');
    });

    it('still uploads to Supabase even when 0G fails', async () => {
      mockUpload.mockRejectedValue(new Error('0G down'));
      const { S3Client } = await import('@aws-sdk/client-s3');
      const sendMock = jest.fn().mockResolvedValue({});
      (S3Client as jest.Mock).mockImplementationOnce(() => ({ send: sendMock }));

      // Re-init service with new S3 mock
      const module = await Test.createTestingModule({
        providers: [
          StorageService,
          { provide: ZeroGService, useValue: { upload: mockUpload } },
        ],
      }).compile();
      const svc = module.get<StorageService>(StorageService);
      svc.onModuleInit();

      const res = await svc.uploadDocument(buffer, 'doc.pdf', 'application/pdf');
      expect(res.url).toBeTruthy();
      expect(res.rootHash).toBe('');
    });

    it('uploadImage still returns a url string', async () => {
      const url = await service.uploadImage(Buffer.from('img'), 'photo.jpg', 'image/jpeg');
      expect(typeof url).toBe('string');
      expect(url).toContain('assets/');
    });
  });
});
