import { Router, type Request, type Response, type NextFunction } from 'express';
import { patientRouter } from './patients.ts';
import { appointmentRouter } from './appointments.ts';
import { tenantRouter } from './tenant.ts';
import { clinicRouter } from './clinic.ts';
import { authRouter } from './auth.ts';
import { billingRouter } from './billing.ts';
import { dashboardRouter } from './dashboard.ts';
import { staffRouter } from './staff.ts';
import { whatsappRouter } from './whatsapp.ts';
import { treatmentRouter } from './treatments.ts';
import { invoiceRouter } from './invoices.ts';
import { adminRouter } from './admin.ts';
import { importRouter } from './import.ts';
import { inventoryRouter } from './inventory.ts';
import { campaignRouter } from './campaigns.ts';
import { integrationRouter } from './integrations.ts';
import { aiReceptionistRouter } from './aiReceptionist.ts';
import { requireActiveSubscription, requirePlanFeature } from '../middlewares/subscription.ts';
import { requireAuth } from '../middlewares/auth.ts';

export const apiRouter = Router();

// Clinical-record, prescription, consent and clinical-AI APIs are intentionally not mounted in the current MVP.

apiRouter.use('/auth', authRouter);
apiRouter.use('/billing', billingRouter);
apiRouter.use('/clinic', clinicRouter);

const enforceBilling = requireActiveSubscription;

apiRouter.use('/dashboard', requireAuth, enforceBilling, dashboardRouter);
apiRouter.use('/patients', requireAuth, enforceBilling, patientRouter);
apiRouter.use('/appointments', requireAuth, enforceBilling, appointmentRouter);
apiRouter.use('/staff', requireAuth, enforceBilling, staffRouter);
apiRouter.use('/tenant', requireAuth, enforceBilling, tenantRouter);
apiRouter.use('/treatments', requireAuth, enforceBilling, treatmentRouter);
apiRouter.use('/invoices', requireAuth, enforceBilling, invoiceRouter);
apiRouter.use('/admin', requireAuth, adminRouter);
apiRouter.use('/import', requireAuth, enforceBilling, importRouter);
apiRouter.use('/inventory', requireAuth, enforceBilling, requirePlanFeature('inventory'), inventoryRouter);
apiRouter.use('/campaigns', requireAuth, enforceBilling, requirePlanFeature('campaigns'), campaignRouter);
apiRouter.use('/integrations', requireAuth, integrationRouter);
apiRouter.use('/whatsapp', requireAuth, enforceBilling, requirePlanFeature('whatsapp'), whatsappRouter);
apiRouter.use('/ai-receptionist', requireAuth, enforceBilling, requirePlanFeature('ai_insights'), aiReceptionistRouter);
