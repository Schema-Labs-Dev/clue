import { Test, TestingModule } from '@nestjs/testing';
import { ZeroGService } from './zerog.service';

// Mock the dynamic imports so tests don't need real 0G testnet connectivity
jest.mock('@0gfoundation/0g-ts-sdk', () => ({
  MemData: jest.fn().mockImplementation(() => ({
    merkleTree: jest.fn().mockResolvedValue([
      { rootHash: () => '0xabc123rootHashMock' },
      null,
    ]),
  })),
  Indexer: jest.fn().mockImplementation(() => ({
    upload: jest.fn().mockResolvedValue([{ txHash: '0xdeadbeef', rootHash: '0xabc123rootHashMock' }, null]),
  })),
}));

jest.mock('ethers', () => ({
  ethers: {
    JsonRpcProvider: jest.fn().mockImplementation(() => ({
      getBalance: jest.fn().mockResolvedValue(BigInt('100000000000000000')), // 0.1 ETH
      getFeeData: jest.fn().mockResolvedValue({ gasPrice: BigInt('4000000000') }),
    })),
    Wallet: jest.fn().mockImplementation(() => ({
      getAddress: jest.fn().mockResolvedValue('0x8b30185B324c6640cf172C0fAE92eb030dB4BeC2'),
    })),
    formatEther: jest.fn().mockReturnValue('0.1'),
    formatUnits: jest.fn().mockReturnValue('4.0'),
  },
}));

describe('ZeroGService', () => {
  let service: ZeroGService;

  beforeEach(async () => {
    // Set required env vars
    process.env.OG_CHAIN_RPC = 'https://evmrpc-testnet.0g.ai';
    process.env.OG_INDEXER_URL = 'https://indexer-storage-testnet-turbo.0g.ai';
    process.env.OG_PRIVATE_KEY = '0x950d81d7bb4e09e352eb4b567f8f60dd281c89e717ba39e9a755063c7d230e42';

    const module: TestingModule = await Test.createTestingModule({
      providers: [ZeroGService],
    }).compile();

    service = module.get<ZeroGService>(ZeroGService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('upload() returns rootHash and txHash', async () => {
    const buffer = Buffer.from('hello world document content');
    const result = await service.upload(buffer);

    expect(result.rootHash).toBe('0xabc123rootHashMock');
    expect(result.txHash).toBe('0xdeadbeef');
  });

  it('upload() throws when merkleTree fails', async () => {
    const { MemData } = await import('@0gfoundation/0g-ts-sdk');
    (MemData as unknown as jest.Mock).mockImplementationOnce(() => ({
      merkleTree: jest.fn().mockResolvedValue([null, new Error('tree error')]),
    }));

    const buffer = Buffer.from('bad content');
    await expect(service.upload(buffer)).rejects.toThrow('0G MerkleTree failed');
  });

  it('upload() throws when indexer.upload fails', async () => {
    const { Indexer } = await import('@0gfoundation/0g-ts-sdk');
    (Indexer as unknown as jest.Mock).mockImplementationOnce(() => ({
      upload: jest.fn().mockResolvedValue([null, new Error('network error')]),
    }));
    const { MemData } = await import('@0gfoundation/0g-ts-sdk');
    (MemData as unknown as jest.Mock).mockImplementationOnce(() => ({
      merkleTree: jest.fn().mockResolvedValue([{ rootHash: () => '0xhash' }, null]),
    }));

    const buffer = Buffer.from('some content');
    await expect(service.upload(buffer)).rejects.toThrow('0G upload failed');
  });
});
