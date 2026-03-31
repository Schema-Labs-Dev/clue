import { IsString, IsNumber, IsBoolean, IsOptional, Min, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class AssetDocumentDto {
  @IsString()
  name!: string;

  @IsString()
  type!: string;

  @IsString()
  url!: string;

  @IsString()
  mimeType!: string;

  @IsOptional()
  @IsString()
  rootHash?: string;
}

export class SaveAssetDto {
  @IsString()
  txHash!: string;

  @IsString()
  tokenId!: string;

  @IsString()
  name!: string;

  @IsString()
  assetType!: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNumber()
  @Type(() => Number)
  totalValuation!: number;

  @IsNumber()
  @Min(1)
  @Type(() => Number)
  totalShares!: number;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  sharesToSell!: number;

  @IsNumber()
  @Type(() => Number)
  pricePerShare!: number;

  @IsOptional()
  @IsBoolean()
  kycRequired?: boolean;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AssetDocumentDto)
  documents?: AssetDocumentDto[];
}
