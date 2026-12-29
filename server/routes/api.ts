import { Router, type Request, type Response, type NextFunction } from 'express';
import { patientRouter } from './patients.ts';
import { appointmentRouter } from './appointments.ts';
import { tenantRouter } from './tenant.ts';
import { clinicRouter } from './clinic.ts';
import { authRouter } from './auth.ts';
import { billingRouter } from './billing.ts';
import { dashboardRouter } from './dashboard.ts';
import { staffRouter } from './staff.ts';
import { treatmentRouter } from './treatments.ts';
import { adminRouter } from './admin.ts';
import { importRouter } from './import.ts';
import { aiReceptionistRouter } from './aiReceptionist.ts';
import { requireActiveSubscription } from '../middlewares/subscription.ts';
import { requireAuth } from '../middlewares/auth.ts';

export const apiRouter = Router();

// Clinical records, billing documents, inventory, campaigns and third-party integrations are intentionally not exposed in this MVP. Subscription billing and the clearly labelled internal receptionist demo remain available.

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
apiRouter.use('/admin', requireAuth, adminRouter);
apiRouter.use('/import', requireAuth, enforceBilling, importRouter);
apiRouter.use('/ai-receptionist', requireAuth, enforceBilling, aiReceptionistRouter);
