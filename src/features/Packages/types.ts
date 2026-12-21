import type { ProductDto } from "@features/Products/types";

export interface PrintTemplate {
  id: number;
  name: string;
  isActive: boolean;
  description?: string | null;
  variants?: { id: number; type: string; language: string; driverCode: string; isActive: boolean }[];
}

export interface PackageComponent {
  childPackageId: number;
  childPackageName: string;
  childPackageGtin?: string | null;
  quantity: number;
  sortOrder: number;
}

export interface PackageDto {
  id: number;
  packageNumber: string;
  packageLevel: number;
  emissionMethod: number;
  barcodeTemplate: number;
  ean: string;
  name: string;
  gtin: string | null;
  article: string | null;
  manualEmissionPattern: string;
  manualBarcodePattern: string;
  productId: number;
  useBuffer: boolean;
  minBufferSize: number;
  currentBuffer?: number;
  currentBufferSize?: number;
  capacity?: number | null;
  scriptExternalId: string | null;
  printTemplate: PrintTemplate | null;
  childComponents?: PackageComponent[];
}

export interface PackageDtoAdvanced extends PackageDto {
  product: ProductDto;
}

export interface PackageTemplateDto {
  id: number;
  name: string;
  description: string;
  barcodePattern: string;
  emissionPattern: string;
}

export type PickerItem = {
  id: number;
  name: string;
  gtin?: string | null;
  productGroup?: number;
  isActive?: boolean;
};

export interface CreatePackageDto {
  packageLevel: number;
  emissionMethod: number;
  barcodeTemplate: number;
  ean: string;
  name: string;
  manualEmissionPattern: string;
  manualBarcodePattern: string;
  useBuffer: boolean;
  minBufferSize: number;
  productId: number;
}
