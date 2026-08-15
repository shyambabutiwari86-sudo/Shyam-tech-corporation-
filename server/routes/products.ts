import { Router, Response } from 'express';
import { db, Product } from '../db.ts';
import { authenticate, AuthRequest } from '../auth.ts';

const router = Router();

// Get all products for tenant
router.get('/', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const search = (req.query.search as string || '').toLowerCase();
    const category = req.query.category as string;
    const lowStockOnly = req.query.lowStock === 'true';

    let products = db.getProducts(tenantId);

    if (search) {
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.sku.toLowerCase().includes(search) ||
          p.hsnCode.includes(search) ||
          p.category.toLowerCase().includes(search)
      );
    }

    if (category) {
      products = products.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }

    if (lowStockOnly) {
      products = products.filter((p) => p.stockQuantity <= p.lowStockThreshold);
    }

    // Enrich with status flag & margin
    const enriched = products.map((p) => {
      const marginAmount = p.sellingPrice - p.purchasePrice;
      const marginPercent = p.purchasePrice > 0 ? (marginAmount / p.purchasePrice) * 100 : 0;
      const isLowStock = p.stockQuantity <= p.lowStockThreshold;
      const isOutOfStock = p.stockQuantity <= 0;

      return {
        ...p,
        marginAmount,
        marginPercent: Math.round(marginPercent * 10) / 10,
        isLowStock,
        isOutOfStock,
        totalCostValue: p.purchasePrice * p.stockQuantity,
        totalSalesValue: p.sellingPrice * p.stockQuantity,
      };
    });

    return res.json(enriched);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch products: ' + err.message });
  }
});

// Get single product
router.get('/:id', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const { id } = req.params;

    const product = db.getProductById(tenantId, id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const transactions = db.getStockTransactions(tenantId, id);
    return res.json({ product, transactions });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch product: ' + err.message });
  }
});

// Create product
router.post('/', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const {
      name,
      sku,
      category,
      hsnCode,
      unit,
      purchasePrice,
      sellingPrice,
      taxRate,
      stockQuantity,
      lowStockThreshold,
      description,
    } = req.body;

    if (!name || purchasePrice === undefined || sellingPrice === undefined) {
      return res.status(400).json({ error: 'Product name, purchase price, and selling price are required' });
    }

    const generatedSku =
      sku ||
      category?.substring(0, 3).toUpperCase() +
        '-' +
        name.substring(0, 3).toUpperCase() +
        '-' +
        Math.floor(100 + Math.random() * 900);

    const newProduct: Product = {
      id: 'prod_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      tenantId,
      name,
      sku: generatedSku,
      category: category || 'General',
      hsnCode: hsnCode || '',
      unit: unit || 'Pcs',
      purchasePrice: Number(purchasePrice),
      sellingPrice: Number(sellingPrice),
      taxRate: Number(taxRate) || 18,
      stockQuantity: Number(stockQuantity) || 0,
      lowStockThreshold: Number(lowStockThreshold) || 5,
      description: description || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const saved = db.createProduct(newProduct);

    // If opening stock provided, record initial stock audit transaction
    if (newProduct.stockQuantity > 0) {
      db.adjustStock(
        tenantId,
        saved.id,
        newProduct.stockQuantity,
        'IN',
        'Initial opening stock registration',
        req.user!.id
      );
    }

    return res.status(201).json(saved);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to create product: ' + err.message });
  }
});

// Update product
router.put('/:id', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const { id } = req.params;

    const existing = db.getProductById(tenantId, id);
    if (!existing) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const updates: Partial<Product> = {};
    const fields = [
      'name',
      'sku',
      'category',
      'hsnCode',
      'unit',
      'purchasePrice',
      'sellingPrice',
      'taxRate',
      'lowStockThreshold',
      'description',
    ];

    fields.forEach((f) => {
      if (req.body[f] !== undefined) {
        if (['purchasePrice', 'sellingPrice', 'taxRate', 'lowStockThreshold'].includes(f)) {
          (updates as any)[f] = Number(req.body[f]);
        } else {
          (updates as any)[f] = req.body[f];
        }
      }
    });

    const updated = db.updateProduct(tenantId, id, updates);
    return res.json(updated);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to update product: ' + err.message });
  }
});

// Stock Adjustment
router.post('/:id/adjust-stock', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const { id } = req.params;
    const { quantityChange, type, notes } = req.body;

    if (quantityChange === undefined || !type) {
      return res.status(400).json({ error: 'Quantity change and adjustment type are required' });
    }

    const product = db.getProductById(tenantId, id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const change = Number(quantityChange);
    const result = db.adjustStock(
      tenantId,
      id,
      change,
      type,
      notes || 'Manual stock adjustment',
      req.user!.id
    );

    return res.json({
      message: 'Stock updated successfully',
      product: result.product,
      transaction: result.transaction,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to adjust stock: ' + err.message });
  }
});

// Delete product
router.delete('/:id', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const { id } = req.params;

    const invoices = db.getInvoices(tenantId);
    const usedInInvoices = invoices.some((i) => i.items.some((item) => item.productId === id));
    if (usedInInvoices) {
      return res.status(400).json({
        error: 'Cannot delete product referenced in past invoices. Deleting would invalidate billing history.',
      });
    }

    const deleted = db.deleteProduct(tenantId, id);
    if (!deleted) {
      return res.status(404).json({ error: 'Product not found' });
    }

    return res.json({ message: 'Product removed successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to delete product: ' + err.message });
  }
});

// Stock transactions list
router.get('/data/transactions', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const transactions = db.getStockTransactions(tenantId);
    return res.json(transactions);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch transactions: ' + err.message });
  }
});

export default router;
