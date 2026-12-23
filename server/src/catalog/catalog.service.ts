import { Inject, Injectable } from '@nestjs/common';
import type { Product } from '../../../shared/contract';
import { ApiException } from '../common/api.exception';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class CatalogService {
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {}

  list(): Product[] {
    return this.db.all<Product>('SELECT id, sku, name FROM products ORDER BY id');
  }

  requireExisting(id: number): number {
    if (!this.db.get('SELECT id FROM products WHERE id = @id', { id })) {
      throw new ApiException({ message: 'Такого товара нет', field: 'productId' });
    }
    return id;
  }

  create(name: string): number {
    const products = this.list();
    // Сравниваем в JS: lower() и NOCASE в SQLite не понимают кириллицу.
    const existing = products.find((product) => product.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      throw new ApiException({
        message: `«${existing.name}» уже есть в списке товаров, выберите его там`,
        field: 'newProductName',
      });
    }
    const sku = `SKU-${String((products.at(-1)?.id ?? 0) + 1).padStart(3, '0')}`;
    return this.db.insert('INSERT INTO products (sku, name) VALUES (@sku, @name)', { sku, name });
  }
}
