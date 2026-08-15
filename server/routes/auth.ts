import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { db, User, Tenant } from '../db.ts';
import { generateToken, authenticate, AuthRequest } from '../auth.ts';

const router = Router();

// Register new business tenant and admin user
router.post('/register', (req, res) => {
  try {
    const {
      businessName,
      ownerName,
      email,
      password,
      phone,
      address,
      city,
      state,
      pincode,
      gstin,
    } = req.body;

    if (!businessName || !ownerName || !email || !password) {
      return res.status(400).json({ error: 'Business name, owner name, email, and password are required.' });
    }

    const existingUser = db.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: 'An account with this email address already exists.' });
    }

    const tenantId = 'tenant_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(password, salt);

    const newTenant: Tenant = {
      id: tenantId,
      name: businessName,
      ownerName: ownerName,
      phone: phone || '',
      email: email,
      address: address || '',
      city: city || 'Lucknow',
      state: state || 'Uttar Pradesh',
      pincode: pincode || '',
      gstin: gstin || '',
      currency: '₹',
      invoicePrefix: businessName.substring(0, 3).toUpperCase() + '-2026-',
      nextInvoiceNumber: 101,
      createdAt: new Date().toISOString(),
    };

    db.createTenant(newTenant);

    const newUser: User = {
      id: 'user_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      tenantId: tenantId,
      name: ownerName,
      email: email.toLowerCase(),
      passwordHash: passwordHash,
      role: 'admin',
      phone: phone || '',
      createdAt: new Date().toISOString(),
    };

    db.createUser(newUser);

    const token = generateToken(newUser);

    return res.status(201).json({
      token,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        phone: newUser.phone,
      },
      tenant: newTenant,
    });
  } catch (err: any) {
    console.error('Registration error:', err);
    return res.status(500).json({ error: 'Failed to create business account: ' + err.message });
  }
});

// Login
router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = db.getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = bcrypt.compareSync(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const tenant = db.getTenantById(user.tenantId);
    if (!tenant) {
      return res.status(404).json({ error: 'Business account not found.' });
    }

    const token = generateToken(user);

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
      },
      tenant,
    });
  } catch (err: any) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Login failed: ' + err.message });
  }
});

// Demo Login Quick Switch
router.get('/demo-tenants', (req, res) => {
  try {
    const tenants = db.getTenants();
    return res.json(tenants);
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to fetch tenants: ' + err.message });
  }
});

router.post('/demo-login', (req, res) => {
  try {
    const { demoKey } = req.body;
    let email = 'shyambabutiwari86@gmail.com';
    if (demoKey === 'tiwari_kirana') {
      email = 'ramesh.kirana@gmail.com';
    } else if (demoKey === 'manager') {
      email = 'manager@shyamelectronics.in';
    }

    const user = db.getUserByEmail(email);
    if (!user) {
      return res.status(404).json({ error: 'Demo user not found.' });
    }

    const tenant = db.getTenantById(user.tenantId);
    if (!tenant) {
      return res.status(404).json({ error: 'Business account not found.' });
    }

    const token = generateToken(user);

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
      },
      tenant,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Demo login error: ' + err.message });
  }
});

// Get Current User and Business Profile
router.get('/me', authenticate, (req: AuthRequest, res: Response) => {
  return res.json({
    user: {
      id: req.user!.id,
      name: req.user!.name,
      email: req.user!.email,
      role: req.user!.role,
      phone: req.user!.phone,
    },
    tenant: req.tenant,
  });
});

// Update Business Profile
router.put('/tenant', authenticate, (req: AuthRequest, res: Response) => {
  try {
    const tenantId = req.tenant!.id;
    const allowedUpdates = [
      'name',
      'ownerName',
      'phone',
      'email',
      'address',
      'city',
      'state',
      'pincode',
      'gstin',
      'invoicePrefix',
      'bankName',
      'bankAccountNo',
      'bankIfsc',
      'upiId',
      'terms',
    ];

    const updates: Partial<Tenant> = {};
    for (const key of allowedUpdates) {
      if (req.body[key] !== undefined) {
        (updates as any)[key] = req.body[key];
      }
    }

    const updated = db.updateTenant(tenantId, updates);
    return res.json({ message: 'Business profile updated successfully', tenant: updated });
  } catch (err: any) {
    return res.status(500).json({ error: 'Failed to update business profile: ' + err.message });
  }
});

// Forgot Password Flow
router.post('/forgot-password', (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  const user = db.getUserByEmail(email);
  if (!user) {
    return res.json({
      message: 'If an account exists with this email, password reset instructions have been dispatched.',
    });
  }

  return res.json({
    message: `Password reset link has been dispatched to ${email}. For demonstration, default password is "shyam123" or "demo123".`,
    demoHint: 'Default password is shyam123 (Admin) or demo123 (Manager/Kirana)',
  });
});

export default router;
